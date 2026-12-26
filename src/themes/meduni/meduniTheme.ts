import { defineTheme } from '@astryxdesign/core/theme';

/**
 * Astryx theme for the public MedUni pages. After changing this file run
 * `npm run theme:build` to regenerate meduni.css and meduni.js.
 */
export const meduniTheme = defineTheme({
  name: 'meduni',
  typography: {
    scale: { base: 16, ratio: 1.2 },
    body: { family: 'Mona Sans Variable', fallbacks: 'system-ui, sans-serif' },
    heading: { family: 'Mona Sans Variable', fallbacks: 'system-ui, sans-serif', weight: '400' },
  },
  radius: { base: 2, multiplier: 1 },
  color: { accent: ['#0b7a71', '#0b7a71'], neutralStyle: 'cool' },
  tokens: {
    '--color-background-surface': ['#ffffff', '#ffffff'],
    '--color-background-popover': ['#ffffff', '#ffffff'],
    '--color-text-primary': ['#0c2b2c', '#0c2b2c'],
    '--color-text-secondary': ['#48605f', '#48605f'],
    '--color-border': ['#b9cbc9', '#b9cbc9'],
    '--color-border-emphasized': ['#6f8b88', '#6f8b88'],
  },
  components: {
    button: {
      base: { borderRadius: '999px', fontWeight: '500' },
      'size:lg': { paddingInline: '26px', height: '50px' },
      'size:md': { paddingInline: '18px', height: '40px' },
      'variant:secondary': {
        backgroundColor: 'transparent',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: '#6f8b88',
      },
    },
  },
});
export const colorModes = ['light'];
