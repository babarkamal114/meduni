import type { CertificateData } from '@/lib/data/learning';
import { designCertificate, formatCertificateDate, HEART, INK, LOGO, PAGE } from '@/lib/certificate/design';

interface CertificateFrameProps {
  data: CertificateData;
  /** Public link, drawn as a code to scan. */
  shareUrl?: string;
  /** Small copies on the certificates page are only a picture of the real one. */
  isThumbnail?: boolean;
}

/** The certificate on screen. It is drawn from the same plan as the PDF. */
export function CertificateFrame({ data, shareUrl, isThumbnail = false }: CertificateFrameProps): React.ReactElement {
  const { lines, trace, traceOnPanel, qr } = designCertificate(data, shareUrl);
  const label = `Certificate of completion. ${data.userName} finished ${data.moduleTitle} on ${formatCertificateDate(data.certifiedAt)}. Certificate number ${data.number}.`;
  return (
    <svg
      className={`certificate ${isThumbnail ? 'is-thumbnail' : ''}`}
      viewBox={`0 0 ${PAGE.width} ${PAGE.height}`}
      {...(isThumbnail ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    >
      <rect width={PAGE.width} height={PAGE.height} fill={INK.white} />
      <rect x={PAGE.panel} width={PAGE.width - PAGE.panel} height={PAGE.height} fill={INK.deep} />
      <image href="/images/certificate-logo.png" x={LOGO.x} y={LOGO.y} width={LOGO.width} height={LOGO.height} />
      <image href="/images/plates/heart-dark.svg" x={HEART.x} y={HEART.y} width={373 * HEART.scale} height={480 * HEART.scale} />
      <g className="certificate-trace" fill="none" strokeWidth={1.4} strokeLinejoin="round">
        <path d={trace} stroke={INK.teal} pathLength={1} />
        <path d={traceOnPanel} stroke={INK.mint} pathLength={1} />
      </g>
      {lines.map((line, index) => (
        <text key={index} x={line.x} y={line.y} fontSize={line.size} fontWeight={line.weight} fill={line.colour}>
          {line.text}
        </text>
      ))}
      {qr ? (
        <g transform={`translate(${qr.x} ${qr.y})`}>
          <rect x={-8} y={-8} width={qr.size + 16} height={qr.size + 16} fill={INK.white} />
          <path d={qr.path} fill={INK.ink} shapeRendering="crispEdges" />
        </g>
      ) : null}
    </svg>
  );
}
