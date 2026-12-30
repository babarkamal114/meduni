import {
  BufferGeometry,
  Color,
  DoubleSide,
  FrontSide,
  Group,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SPECIMENS, type SpecimenId, type SpecimenLabel } from './specimens';

/**
 * Draws one anatomical model in two states at once. Below the slice level the
 * model is solid and lit; above it only its contour lines are drawn, 1px wide.
 */
export interface SpecimenEngine {
  /** 0 = all contour lines, 1 = fully solid. */
  setSlice: (value: number, immediate?: boolean) => void;
  setPlaying: (playing: boolean) => void;
  rotateBy: (radians: number) => void;
  /** Draw once, for example after overlay elements have mounted. */
  redraw: () => void;
  dispose: () => void;
}

export interface EngineOptions {
  id: SpecimenId;
  slice: number;
  playing: boolean;
  /** The page still makes sense without the model. */
  decorative?: boolean;
  /** Called after each drawn frame with label positions in CSS pixels. */
  onFrame?: (points: Array<{ label: SpecimenLabel; x: number; y: number; solid: boolean }>, sliceY: number, extent: { top: number; bottom: number }) => void;
  onReady?: () => void;
  onError?: () => void;
}

const VERTEX = /* glsl */ `
  attribute vec4 color;
  uniform float uBeat;
  uniform float uAtria;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vView;
  varying vec4 vColor;
  void main() {
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    // Ventricles squeeze towards their long axis, atria just before them.
    vec3 local = position * 2.0;
    float vent = smoothstep(0.35, -0.25, local.y) * uBeat;
    float atri = smoothstep(0.1, 0.3, local.y) * smoothstep(0.75, 0.5, local.y) * uAtria;
    vec3 axis = vec3(mix(0.05, 0.46, smoothstep(0.2, -0.9, local.y)), local.y, 0.05);
    vec3 squeezed = mix(local, axis, vent * 0.075 + atri * 0.035);
    squeezed.y += vent * 0.035 * smoothstep(0.1, -0.9, local.y);
    vec4 world = modelMatrix * vec4(squeezed / 2.0, 1.0);
    vLocal = squeezed;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vView = cameraPosition - world.xyz;
    vColor = color;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const SOLID = /* glsl */ `
  uniform float uSlice;
  uniform vec3 uCap;
  uniform vec3 uLine;
  uniform float uGlass;
  varying vec3 vLocal;
  varying vec3 vNormalW;
  varying vec3 vView;
  varying vec4 vColor;
  void main() {
    if (vLocal.y > uSlice) discard;
    float edge = 1.0 - smoothstep(1.0, 2.0, (uSlice - vLocal.y) / max(fwidth(vLocal.y), 1e-5));
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(vView);
    if (uGlass < 1.0) {
      // Clear parts: a faint tint, brighter towards the edge, with a highlight. Colour is premultiplied.
      vec3 up = normalize(vec3(-0.45, 0.75, 0.65) + v);
      float shine = gl_FrontFacing ? pow(max(dot(n, up), 0.0), 90.0) * 0.75 : 0.0;
      float a = mix(uGlass, 0.7, pow(1.0 - abs(dot(n, v)), 2.5));
      a = max(a, edge * 0.9);
      vec3 tint = mix(gl_FrontFacing ? vColor.rgb : uCap, uLine, edge * 0.9);
      gl_FragColor = vec4(tint * a + shine, min(a + shine, 1.0));
      return;
    }
    if (!gl_FrontFacing) {
      gl_FragColor = vec4(uCap, 1.0);
      return;
    }
    bool inside = vColor.a < 0.27;
    float ao = inside ? vColor.a * 4.0 : 0.28 + (vColor.a - 0.3) * 1.03;
    vec3 key = normalize(vec3(-0.45, 0.75, 0.65));
    vec3 fill = normalize(vec3(0.8, 0.1, 0.35));
    float kd = max(dot(n, key) * 0.62 + 0.38, 0.0);
    float fd = max(dot(n, fill), 0.0);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 h = normalize(key + v);
    float spec = pow(max(dot(n, h), 0.0), 70.0) * 0.38 + pow(max(dot(n, h), 0.0), 14.0) * 0.10;
    vec3 shadow = vec3(0.50, 0.44, 0.50);
    vec3 light = mix(shadow, vec3(1.22, 1.18, 1.14), kd * kd) + fd * vec3(0.10, 0.17, 0.20);
    vec3 c = vColor.rgb * light * mix(vec3(0.42, 0.34, 0.38), vec3(1.0), ao);
    c += spec * ao + rim * vec3(0.20, 0.27, 0.28) * ao;
    if (inside) c *= 0.86;
    c = mix(c, uLine, edge * 0.85);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const HAIRLINE = /* glsl */ `
  uniform float uSlice;
  uniform float uDensity;
  uniform float uPixel;
  uniform vec3 uLine;
  varying vec3 vLocal;
  varying vec4 vColor;
  void main() {
    if (vLocal.y < uSlice || vColor.a < 0.27) discard;
    float t = vLocal.y * uDensity;
    float w = fwidth(t);
    float d = abs(fract(t - 0.5) - 0.5);
    float line = 1.0 - smoothstep(w * 0.3 * uPixel, w * (0.3 * uPixel + 0.75), d);
    // Where contours would run closer than about 3px, thin them out.
    line *= 1.0 - smoothstep(0.28, 0.62, w);
    float alpha = line * (gl_FrontFacing ? 0.9 : 0.16);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uLine * alpha, alpha);
  }
`;

/** Ventricular squeeze and atrial kick over one cardiac cycle (0 to 1). */
function cardiacCycle(phase: number): { ventricles: number; atria: number } {
  const bump = (centre: number, rise: number, fall: number): number => {
    const d = phase - centre;
    return Math.exp(-((d / (d < 0 ? rise : fall)) ** 2));
  };
  return { ventricles: bump(0.42, 0.075, 0.15), atria: bump(0.22, 0.06, 0.07) };
}

/** Shared so the ECG trace and the model stay on the same beat. */
export const BEAT_SECONDS = 1.1;

function drawsInSoftware(renderer: WebGLRenderer): boolean {
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|software|basic render/i.test(name);
}

export function createSpecimenEngine(canvas: HTMLCanvasElement, options: EngineOptions): SpecimenEngine {
  const spec = SPECIMENS[options.id];
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  // Without a graphics chip every frame is slow. The drawing stands in for a decorative model,
  // and a model that is the point of the page only moves when someone moves it.
  const isSlow = drawsInSoftware(renderer);
  if (isSlow && options.decorative) {
    renderer.dispose();
    throw new Error('No graphics chip');
  }

  const scene = new Scene();
  const pivot = new Group();
  scene.add(pivot);
  const camera = new PerspectiveCamera(24, 1, 0.1, 40);

  const line = new Color(spec.line);
  line.convertLinearToSRGB();
  const uniforms = {
    uSlice: { value: 0 },
    uDensity: { value: spec.density },
    uPixel: { value: 1 },
    uLine: { value: line },
    uBeat: { value: 0 },
    uAtria: { value: 0 },
  };
  const materials: ShaderMaterial[] = [];
  const geometries: BufferGeometry[] = [];

  let slice = options.slice;
  let sliceTarget = options.slice;
  let yaw = spec.yaw;
  let yawTarget = spec.yaw;
  let playing = options.playing && !isSlow;
  let visible = true;
  let disposed = false;
  let loaded = false;
  let frame = 0;
  let last = 0;

  const sliceToY = (value: number): number => spec.bottom + (spec.top - spec.bottom) * value;

  const resize = (): void => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const ratio = isSlow ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    uniforms.uPixel.value = ratio;
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(spec.height / 2 / half, spec.width / 2 / half / camera.aspect);
    const elevation = spec.elevation;
    const middle = spec.focus;
    camera.position.set(0, middle + Math.sin(elevation) * distance, Math.cos(elevation) * distance);
    camera.lookAt(0, middle, 0);
    camera.updateProjectionMatrix();
    // Resizing clears the canvas, so repaint in the same frame.
    if (loaded) draw(performance.now());
  };

  const point = new Vector3();
  const report = (): void => {
    if (!options.onFrame) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const project = (x: number, y: number, z: number): { x: number; y: number } => {
      point.set(x - spec.centre[0], y, z - spec.centre[1]).applyMatrix4(pivot.matrixWorld).project(camera);
      return { x: ((point.x + 1) / 2) * w, y: ((1 - point.y) / 2) * h };
    };
    const level = sliceToY(slice);
    options.onFrame(
      spec.labels.map((label) => ({ label, solid: label.at[1] <= level, ...project(...label.at) })),
      project(spec.centre[0], level, spec.centre[1]).y,
      {
        top: project(spec.centre[0], spec.top, spec.centre[1]).y,
        bottom: project(spec.centre[0], spec.bottom, spec.centre[1]).y,
      }
    );
  };

  function draw(now: number): void {
    cancelAnimationFrame(frame);
    frame = 0;
    if (disposed || !loaded) return;
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
    last = now;
    if (isSlow) {
      slice = sliceTarget;
      yaw = yawTarget;
    }
    slice += (sliceTarget - slice) * (1 - Math.exp(-dt * 7));
    if (Math.abs(sliceTarget - slice) < 0.0005) slice = sliceTarget;
    yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 10));
    if (Math.abs(yawTarget - yaw) < 0.0005) yaw = yawTarget;

    if (spec.beats) {
      const cycle = playing ? cardiacCycle((now / 1000 / BEAT_SECONDS) % 1) : { ventricles: 0, atria: 0 };
      uniforms.uBeat.value = cycle.ventricles;
      uniforms.uAtria.value = cycle.atria;
    }
    const sway = playing ? Math.sin(now / 5200) * 0.14 : 0;
    pivot.rotation.y = yaw + sway;
    pivot.updateMatrixWorld();
    uniforms.uSlice.value = sliceToY(slice);
    renderer.render(scene, camera);
    report();
    if (playing || slice !== sliceTarget || yaw !== yawTarget) schedule();
  }

  function schedule(): void {
    if (!frame && visible && !disposed) frame = requestAnimationFrame(draw);
  }

  new GLTFLoader().load(
    spec.src,
    (gltf) => {
      if (disposed) return;
      gltf.scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const geometry = object.geometry as BufferGeometry;
        geometries.push(geometry);
        const part = spec.parts[object.name];
        const own = { ...uniforms, uCap: { value: new Color(part.cap).convertLinearToSRGB() }, uGlass: { value: part.glass ?? 1 } };
        if (part.alwaysSolid) own.uSlice = { value: 99 };
        const isGlass = part.glass !== undefined;
        const solid = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: SOLID, uniforms: own, side: part.oneSided ? FrontSide : DoubleSide, transparent: isGlass, premultipliedAlpha: true, depthWrite: !isGlass });
        materials.push(solid);
        const layers: ShaderMaterial[] = [solid];
        if (!part.alwaysSolid) {
          const hairline = new ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: HAIRLINE,
            uniforms: own,
            side: DoubleSide,
            transparent: true,
            premultipliedAlpha: true,
            depthWrite: false,
          });
          materials.push(hairline);
          layers.push(hairline);
        }
        layers.forEach((material, order) => {
          const mesh = new Mesh(geometry, material);
          mesh.scale.copy(object.scale);
          mesh.position.set(-spec.centre[0], 0, -spec.centre[1]);
          // Clear parts are drawn over the solid ones, and contour lines over everything.
          mesh.renderOrder = order * 2 + (isGlass ? 1 : 0);
          mesh.frustumCulled = false;
          pivot.add(mesh);
        });
      });
      loaded = true;
      last = performance.now();
      resize();
      options.onReady?.();
      schedule();
    },
    undefined,
    () => options.onError?.()
  );

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = performance.now();
    schedule();
  });
  viewObserver.observe(canvas);

  return {
    setSlice(value, immediate) {
      sliceTarget = Math.min(1, Math.max(0, value));
      if (immediate) slice = sliceTarget;
      schedule();
    },
    setPlaying(next) {
      playing = next && !isSlow;
      schedule();
    },
    rotateBy(radians) {
      yawTarget += radians;
      schedule();
    },
    redraw: schedule,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      materials.forEach((material) => material.dispose());
      geometries.forEach((geometry) => geometry.dispose());
      renderer.dispose();
    },
  };
}
