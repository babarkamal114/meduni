import { readFile } from 'fs/promises';
import path from 'path';
import { ImageResponse } from 'next/og';

export const shareSize = { width: 1200, height: 630 };

/** The picture that shows when a page is shared, with the page's own title on it. */
export async function shareImage(title: string, line: string): Promise<ImageResponse> {
  const file = (name: string): Promise<Buffer> => readFile(path.join(process.cwd(), name));
  const [light, medium, logo, heart] = await Promise.all([
    file('src/lib/certificate/assets/sans-300.ttf'),
    file('src/lib/certificate/assets/sans-500.ttf'),
    file('public/images/logo-light.png'),
    file('public/images/plates/heart-dark.svg'),
  ]);
  const size = title.length > 90 ? 46 : title.length > 55 ? 56 : 70;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#0b4f4b', color: '#fff', fontFamily: 'MedUni', padding: '64px 56px 60px 70px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 700 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={`data:image/png;base64,${logo.toString('base64')}`} width={222} height={68} />
          <div style={{ display: 'flex', fontSize: size, fontWeight: 300, lineHeight: 1.08, letterSpacing: '-0.03em' }}>{title}</div>
          <div style={{ display: 'flex', fontSize: 27, color: '#cfe3e0', fontWeight: 500 }}>{line}</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/svg+xml;base64,${heart.toString('base64')}`} width={373} height={480} style={{ marginLeft: 'auto' }} />
      </div>
    ),
    {
      ...shareSize,
      fonts: [
        { name: 'MedUni', data: light, weight: 300 },
        { name: 'MedUni', data: medium, weight: 500 },
      ],
    }
  );
}
