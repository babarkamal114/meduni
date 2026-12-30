/** Hairline interface icons on a 24-unit grid, matching the larger set on the public pages. */
const PATHS = {
  overview: 'M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-6h4v6',
  learning: 'M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20',
  webinars: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.5 10v1a6.5 6.5 0 0 0 13 0v-1M12 17.5V21M8.5 21h7',
  tickets: 'M3 7.5h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM15 7.5v2M15 11.5v2M15 15.5v2',
  certificates: 'M8.5 16H3V4.5h18V16h-1M7 8.5h9M7 11.5h5M16 12a2.75 2.75 0 1 0 .01 0zM14 17l-1.2 4 3.2-1.5 3.2 1.5L18 17',
  activity: 'M2.5 12.5H7l2-6.5 4 13 2.5-8.5 1.5 2h4.5',
  settings: 'M4 7h9M17 7h3M15 5a2 2 0 1 0 .01 0zM4 17h3M11 17h9M9 15a2 2 0 1 0 .01 0z',
  admin: 'M12 3.5 19.5 6v6c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V6zM9 12l2.2 2.2L15.5 10',
  site: 'M12 3.5a8.5 8.5 0 1 0 .01 0zM3.5 12h17M12 3.5c-5 5-5 12 0 17 5-5 5-12 0-17z',
  signout: 'M10 4.5H4.5v15H10M15 8l4 4-4 4M19 12H9.5',
  search: 'M10.5 4a6.5 6.5 0 1 0 .01 0zM15.5 15.5 20.5 20.5',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  quiz: 'M4 4.5h16v15H4zM7.5 9l1.2 1.2L11 8M7.5 15l1.2 1.2L11 14M13.5 9.5h3.5M13.5 15.5h3.5',
  pdf: 'M6 3.5h8.5l4 4v13H6zM14.5 3.5v4h4M9 12h6.5M9 15.5h6.5',
  video: 'M3.5 6h17v12h-17zM10 9.5v5l4.5-2.5z',
  case: 'M9 3.5h6v3H9zM9 5H5.5v15.5h13V5H15M8 14h2l1.5-3.5 2 6L15 14h1.5',
  next: 'M9.5 5.5 16 12l-6.5 6.5',
  back: 'M14.5 5.5 8 12l6.5 6.5',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8',
  volume: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.5 4.5 0 0 1 0 6',
  mute: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 10l4.5 4.5M20.5 10 16 14.5',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  download: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4.5 19.5h15',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2',
  unlock: 'M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 6.7-1.4M12 14.5v2',
  people: 'M9 5a3.25 3.25 0 1 0 .01 0zM2.5 19.5c0-4 2.8-6 6.5-6s6.5 2 6.5 6M16 5.5a3 3 0 0 1 0 5.8M18 14c2.3.7 3.5 2.6 3.5 5.5',
  plus: 'M12 5v14M5 12h14',
  more: 'M5.5 12h.01M12 12h.01M18.5 12h.01',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  up: 'M5.5 14.5 12 8l6.5 6.5',
  down: 'M5.5 9.5 12 16l6.5-6.5',
  bin: 'M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 10.5v6M13.5 10.5v6',
  upload: 'M12 15.5v-11M7.5 9 12 4.5 16.5 9M4.5 19.5h15',
  warning: 'M12 4 21 19.5H3zM12 10v4.5M12 17h.01',
  picture: 'M3.5 5h17v14h-17zM3.5 16l5-5 4 4 3-3 5 4.5M15.5 8.5h.01',
  table: 'M4 5.5h16v13H4zM4 10h16M4 14.25h16M12 5.5v13',
  list: 'M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  mail: 'M3.5 6h17v12.5h-17zM3.5 7l8.5 6.5L20.5 7',
  clock: 'M12 4a8 8 0 1 0 .01 0zM12 7.5V12l3 2',
} as const;

export type AppIconName = keyof typeof PATHS;

export function AppIcon({ name, size = 22 }: { name: AppIconName; size?: number }): React.ReactElement {
  return (
    <svg className="app-icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
