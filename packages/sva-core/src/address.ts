import { formatCode, normalizeCode, validateCode, SvaError } from './codec.js';

export interface ParsedAddress {
  regionCode?: string;
  districtCode?: string;
  /** Geographical code, normalized (no separators, uppercase). */
  code: string;
}

/**
 * Parse "RR-DDD-XXXX XXXX XX" or a bare geographical code.
 * A full address starts with a 2-letter region and 3-letter district token;
 * everything after them is the geographical code.
 */
export function parseAddress(input: string): ParsedAddress {
  const m = /^\s*([A-Za-z]{2})-([A-Za-z]{3})-(.+)$/.exec(input);
  const raw = m ? m[3]! : input;
  const err = validateCode(raw);
  if (err) throw new SvaError(err);
  return m
    ? { regionCode: m[1]!.toUpperCase(), districtCode: m[2]!.toUpperCase(), code: normalizeCode(raw) }
    : { code: normalizeCode(raw) };
}

/** Build the display form of a full address. Prefixes are optional (outside Somalia: code only). */
export function formatAddress(code: string, regionCode?: string, districtCode?: string): string {
  const geo = formatCode(code);
  return regionCode && districtCode ? `${regionCode.toUpperCase()}-${districtCode.toUpperCase()}-${geo}` : geo;
}
