interface SliceMeterProps {
  done: number;
  total: number;
  size?: number;
}

/** Progress as a stack of slices, one per lesson, filling from the base up. */
export function SliceMeter({ done, total, size = 72 }: SliceMeterProps): React.ReactElement {
  const count = Math.min(Math.max(total, 4), 14);
  const filled = total ? Math.round((done / total) * count) : 0;
  const rows = Array.from({ length: count }, (_, index) => {
    const t = count === 1 ? 0.5 : index / (count - 1); // 0 is the base
    const rx = 9 + 20 * Math.sin(Math.PI * (0.18 + 0.72 * Math.pow(t, 0.85)));
    return { rx, ry: rx * 0.26, cx: 36 + 5 * Math.sin(t * 2.6 + 0.4), cy: 62 - t * 50, solid: index < filled };
  });
  return (
    <svg className="app-slices" viewBox="0 0 72 72" width={size} height={size} role="img" aria-label={`${done} of ${total} done`}>
      {rows.map((row, index) => (
        <ellipse
          key={index}
          cx={row.cx.toFixed(1)}
          cy={row.cy.toFixed(1)}
          rx={row.rx.toFixed(1)}
          ry={row.ry.toFixed(1)}
          className={row.solid ? 'is-solid' : ''}
          style={{ animationDelay: `${index * 45}ms` }}
        />
      ))}
    </svg>
  );
}
