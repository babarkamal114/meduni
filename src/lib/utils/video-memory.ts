/** Set in the browser when someone asks us not to remember their place in videos. */
export const FORGET = 'meduni:forget';

export function forgetVideos(): void {
  Object.keys(window.localStorage)
    .filter((key) => key.startsWith('meduni:'))
    .forEach((key) => window.localStorage.removeItem(key));
  window.localStorage.setItem(FORGET, '1');
}
