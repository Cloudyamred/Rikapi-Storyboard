export const isMac = (): boolean =>
  typeof navigator !== 'undefined' &&
  (navigator.platform.toUpperCase().includes('MAC') ||
   /Mac|iPhone|iPod|iPad/.test(navigator.userAgent));

export function formatShortcut(keys: {
  mac: string;
  win: string;
}): string {
  return isMac() ? keys.mac : keys.win;
}
