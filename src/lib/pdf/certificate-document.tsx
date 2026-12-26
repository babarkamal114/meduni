import { readFileSync } from 'fs';
import path from 'path';
import { Document, Font, G, Image, Page, Path, Rect, Svg, Text } from '@react-pdf/renderer';
import { designCertificate, HEART, INK, LOGO, PAGE } from '@/lib/certificate/design';
import type { CertificateData } from '@/lib/data/learning';

const ASSETS = path.join(process.cwd(), 'src/lib/certificate/assets');
const PUBLIC = path.join(process.cwd(), 'public/images');

Font.register({
  family: 'Certificate Sans',
  fonts: [
    { src: path.join(ASSETS, 'sans-300.ttf'), fontWeight: 300 },
    { src: path.join(ASSETS, 'sans-500.ttf'), fontWeight: 500 },
  ],
});
// Names are never split across lines with a hyphen.
Font.registerHyphenationCallback((word) => [word]);

let heart: string[] | undefined;
const heartSlices = (): string[] => (heart ??= [...readFileSync(path.join(PUBLIC, 'plates/heart-dark.svg'), 'utf8').matchAll(/ d="([^"]+)"/g)].map((match) => match[1]));

interface CertificateDocumentProps {
  data: CertificateData;
  shareUrl?: string;
}

/** The certificate as an A4 page, drawn from the same plan as the one on screen. */
export function CertificateDocument({ data, shareUrl }: CertificateDocumentProps): React.ReactElement {
  const { lines, trace, traceOnPanel, qr } = designCertificate(data, shareUrl);
  return (
    <Document title={`${data.moduleTitle}, certificate for ${data.userName}`} author="MedUni" subject={`Certificate number ${data.number}`} language="en-GB">
      <Page size={[PAGE.width, PAGE.height]}>
        <Svg viewBox={`0 0 ${PAGE.width} ${PAGE.height}`} width={PAGE.width} height={PAGE.height}>
          <Rect x={PAGE.panel} y={0} width={PAGE.width - PAGE.panel} height={PAGE.height} fill={INK.deep} />
          <G transform={`translate(${HEART.x} ${HEART.y}) scale(${HEART.scale})`}>
            {heartSlices().map((d, index) => (
              <Path key={index} d={d} fill={INK.deep} fillRule="evenodd" stroke={INK.mint} strokeWidth={1} strokeLinejoin="round" />
            ))}
          </G>
          <Path d={trace} fill="none" stroke={INK.teal} strokeWidth={1.4} strokeLinejoin="round" />
          <Path d={traceOnPanel} fill="none" stroke={INK.mint} strokeWidth={1.4} />
          {lines.map((line, index) => (
            <Text key={index} x={line.x} y={line.y} fill={line.colour} style={{ fontFamily: 'Certificate Sans', fontWeight: line.weight, fontSize: line.size }}>
              {line.text}
            </Text>
          ))}
          {qr ? (
            <G transform={`translate(${qr.x} ${qr.y})`}>
              <Rect x={-8} y={-8} width={qr.size + 16} height={qr.size + 16} fill={INK.white} />
              <Path d={qr.path} fill={INK.ink} />
            </G>
          ) : null}
        </Svg>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={path.join(PUBLIC, 'certificate-logo.png')} style={{ position: 'absolute', left: LOGO.x, top: LOGO.y, width: LOGO.width, height: LOGO.height }} />
      </Page>
    </Document>
  );
}
