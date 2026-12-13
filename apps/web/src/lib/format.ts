/** Metres as "1.33 m" or "25.6 km". */
export const fmtM = (m: number) =>
  m >= 1000 ? `${(m / 1000).toLocaleString('en', { maximumFractionDigits: m >= 1e5 ? 0 : 1 })} km` : `${m.toLocaleString('en', { maximumFractionDigits: m < 10 ? 2 : 1 })} m`;

/** Copies text to the clipboard; resolves false when the browser blocks it. */
export function useCopy() {
  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };
}
