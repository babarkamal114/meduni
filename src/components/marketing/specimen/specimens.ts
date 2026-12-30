export type SpecimenId = 'heart' | 'ear' | 'lungs' | 'eye';

export interface SpecimenLabel {
  id: string;
  name: string;
  note: string;
  /** Position on the model, in model units. */
  at: [number, number, number];
}

interface SpecimenPart {
  /** Colour of the cut face. */
  cap: string;
  alwaysSolid?: boolean;
  /** Clear, so the parts behind show through. 0 is invisible, 1 is opaque. */
  glass?: number;
  /** Only seen from the front, such as the dark of the pupil. */
  oneSided?: boolean;
}

export interface Specimen {
  name: string;
  src: string;
  parts: Record<string, SpecimenPart>;
  line: string;
  /** Contour lines per model unit. */
  density: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  /** Height the camera looks at. */
  focus: number;
  centre: [number, number];
  yaw: number;
  elevation: number;
  beats?: boolean;
  /** Slice level to open at in the viewer. Three quarters when not set. */
  opening?: number;
  labels: SpecimenLabel[];
}

const LINE = '#0b5f5a';

export const SPECIMENS: Record<SpecimenId, Specimen> = {
  heart: {
    name: 'Heart',
    src: '/models/heart.glb',
    parts: { heart: { cap: '#d9827a' } },
    line: LINE,
    density: 26,
    top: 1.66,
    bottom: -1.02,
    width: 2.5,
    height: 2.9,
    focus: 0.31,
    centre: [0, -0.05],
    yaw: 0.12,
    elevation: 0.36,
    beats: true,
    labels: [
      { id: 'aorta', name: 'Aorta', note: "Carries oxygenated blood from the left ventricle to the body. The three branches off its arch supply the head and arms.", at: [-0.13, 0.95, 0.27] },
      { id: 'svc', name: 'Superior vena cava', note: "Returns blood from the head, neck and arms to the right atrium.", at: [-0.47, 1.05, 0.13] },
      { id: 'pulmonary-trunk', name: 'Pulmonary trunk', note: "Carries deoxygenated blood from the right ventricle to the lungs, which is why it is drawn in blue.", at: [0.17, 0.72, 0.42] },
      { id: 'right-atrium', name: 'Right atrium', note: "Receives blood from both venae cavae and the coronary sinus.", at: [-0.8, 0.16, 0.12] },
      { id: 'right-ventricle', name: 'Right ventricle', note: "Forms most of the front of the heart. Slice through it and compare its thin wall with the left.", at: [-0.08, -0.25, 0.58] },
      { id: 'left-ventricle', name: 'Left ventricle', note: "Pumps blood into the aorta. Its wall is much thicker because it works against systemic pressure.", at: [0.66, -0.3, 0.1] },
      { id: 'lad', name: 'Left anterior descending artery', note: "Runs down the front of the heart between the ventricles. It supplies the anterior wall and most of the septum.", at: [0.27, -0.1, 0.52] },
      { id: 'rca', name: 'Right coronary artery', note: "Runs between the right atrium and right ventricle. In most people it also supplies the inferior wall.", at: [-0.41, -0.12, 0.48] },
    ],
  },
  ear: {
    name: 'Inner ear',
    src: '/models/inner-ear.glb',
    parts: { 'inner-ear': { cap: '#e9d3b4' } },
    line: LINE,
    density: 30,
    top: 1.12,
    bottom: -0.86,
    width: 2.9,
    height: 2.4,
    focus: 0.13,
    centre: [0, 0],
    yaw: 0,
    elevation: 0.42,
    labels: [
      { id: 'anterior-canal', name: 'Anterior canal', note: "One of two vertical canals. It senses rotation in its own plane, such as nodding.", at: [-0.98, 0.5, 0.64] },
      { id: 'posterior-canal', name: 'Posterior canal', note: "The canal most often involved in benign paroxysmal positional vertigo (BPPV).", at: [-0.63, 1.03, -0.4] },
      { id: 'lateral-canal', name: 'Lateral canal', note: "Senses turning the head from side to side. The head impulse test usually examines this one.", at: [-1.14, 0.15, 0.04] },
      { id: 'vestibule', name: 'Vestibule', note: "Holds the utricle and saccule, which sense head tilt and straight-line movement.", at: [-0.05, 0.1, 0.22] },
      { id: 'cochlea', name: 'Cochlea', note: "The organ of hearing. Hearing loss alongside vertigo suggests this part is affected too.", at: [0.6, 0.2, 0.2] },
    ],
  },
  lungs: {
    name: 'Lungs',
    src: '/models/lungs.glb',
    parts: { lungs: { cap: '#e8b6ae' }, airway: { cap: '#f1e4d2', alwaysSolid: true } },
    line: LINE,
    density: 24,
    top: 1.05,
    bottom: -1.0,
    width: 2.5,
    height: 3.0,
    focus: 0.24,
    centre: [0, 0],
    yaw: 0,
    elevation: 0.3,
    opening: 0.2,
    labels: [
      { id: 'trachea', name: 'Trachea', note: "Held open by C-shaped rings of cartilage, with muscle closing the gap at the back.", at: [0, 1.05, 0.12] },
      { id: 'carina', name: 'Carina', note: "The point where the trachea divides, at roughly the level of T4 to T5.", at: [0, 0.58, 0.06] },
      { id: 'right-bronchus', name: 'Right main bronchus', note: "Wider, shorter and more vertical than the left, so inhaled objects lodge here more often.", at: [-0.2, 0.4, 0.04] },
      { id: 'left-bronchus', name: 'Left main bronchus', note: "Longer and more horizontal, because it passes under the arch of the aorta.", at: [0.24, 0.42, 0.03] },
      { id: 'right-lung', name: 'Right lung', note: "Three lobes, separated by the oblique and horizontal fissures.", at: [-0.82, -0.25, 0.4] },
      { id: 'left-lung', name: 'Left lung', note: "Two lobes, separated by the oblique fissure.", at: [0.85, -0.1, 0.4] },
      { id: 'cardiac-notch', name: 'Cardiac notch', note: "The left lung curves inwards here to make room for the heart.", at: [0.42, -0.45, 0.42] },
    ],
  },
  eye: {
    name: 'Eye',
    src: '/models/eye.glb',
    parts: {
      sclera: { cap: '#efe6d6' },
      muscles: { cap: '#cf7468' },
      uvea: { cap: '#8a463c' },
      retina: { cap: '#f0b98f' },
      vessels: { cap: '#9c2a22' },
      lens: { cap: '#dfe6d2', glass: 0.34 },
      pupil: { cap: '#0c0b0c', oneSided: true },
      cornea: { cap: '#a9d3d6', glass: 0.14 },
    },
    line: LINE,
    density: 22,
    top: 0.96,
    bottom: -1.08,
    width: 2.75,
    height: 2.5,
    focus: -0.06,
    centre: [0.1, -0.42],
    yaw: -0.85,
    elevation: 0.62,
    opening: 0.54,
    labels: [
      { id: 'cornea', name: 'Cornea', note: "The clear window at the front. It does about two thirds of the eye's focusing and has no blood vessels of its own.", at: [0, -0.05, 0.87] },
      { id: 'iris', name: 'Iris', note: "The coloured ring around the pupil. The nerve fibres that make it constrict travel with the third cranial nerve.", at: [0.22, -0.2, 0.64] },
      { id: 'lens', name: 'Lens', note: "Changes shape to focus on near objects. When it turns cloudy it is called a cataract, which dulls the red reflex.", at: [0.05, 0.05, 0.4] },
      { id: 'retina', name: 'Retina', note: "The light-sensitive lining. A detachment can cause flashes, floaters and a shadow across the vision.", at: [-0.2, -0.52, -0.25] },
      { id: 'macula', name: 'Macula', note: "The area for sharp central vision, on the temporal side of the optic disc. Damage here blurs the centre and spares the edges.", at: [-0.09, -0.08, -0.66] },
      { id: 'optic-disc', name: 'Optic disc', note: "Where the nerve fibres leave the eye. It has no light receptors, so it makes the blind spot. Swelling here can be a sign of raised intracranial pressure.", at: [0.19, 0, -0.66] },
      { id: 'optic-nerve', name: 'Optic nerve', note: "Carries vision to the brain. Damage on one side can show up as a relative afferent pupillary defect on the swinging light test.", at: [0.36, 0, -1.3] },
      { id: 'sclera', name: 'Sclera', note: "The tough white coat that protects the eye and gives the muscles something to attach to.", at: [0.62, -0.38, 0.33] },
      { id: 'lateral-rectus', name: 'Lateral rectus', note: "Turns the eye outwards. The sixth cranial nerve supplies it, so a palsy leaves the eye turned in.", at: [-0.74, -0.02, -0.75] },
      { id: 'superior-oblique', name: 'Superior oblique', note: "Runs through a small pulley called the trochlea. The fourth cranial nerve supplies it, and a palsy often causes double vision on going downstairs.", at: [0.78, 0.74, -0.45] },
    ],
  },
};
