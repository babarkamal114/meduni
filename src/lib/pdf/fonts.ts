import path from 'path';
import { Font } from '@react-pdf/renderer';

const ASSETS = path.join(process.cwd(), 'src/lib/certificate/assets');

export const PDF_FONT = 'Certificate Sans';

Font.register({
  family: PDF_FONT,
  fonts: [
    { src: path.join(ASSETS, 'sans-300.ttf'), fontWeight: 300 },
    { src: path.join(ASSETS, 'sans-500.ttf'), fontWeight: 500 },
  ],
});
// Names are never split across lines with a hyphen.
Font.registerHyphenationCallback((word) => [word]);
