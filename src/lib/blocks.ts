/** VIT Vellore hostel block definitions — single source of truth */

export interface BlockDef {
  code: string;
  name: string;
}

export const MEN_BLOCKS: BlockDef[] = [
  { code: "A",  name: "Albert Einstein" },
  { code: "B",  name: "Block B" },
  { code: "BX", name: "BX Block" },
  { code: "C",  name: "Rabindranath Tagore" },
  { code: "D",  name: "Nelson Mandela" },
  { code: "DX", name: "Nelson Mandela (DX)" },
  { code: "E",  name: "Sir CV Raman" },
  { code: "F",  name: "Ramanujam" },
  { code: "G",  name: "Socrates" },
  { code: "H",  name: "John Kennedy" },
  { code: "J",  name: "John Kennedy (J)" },
  { code: "K",  name: "Dr S Radhakrishnan" },
  { code: "L",  name: "Netaji SC Bose" },
  { code: "M",  name: "Quaid-E-Millat" },
  { code: "R",  name: "M Karunanidhi" },
  { code: "T",  name: "Jagdish Chandra Bose" },
];

export const LADIES_BLOCKS: BlockDef[] = [
  { code: "A", name: "Block A" },
  { code: "B", name: "Block B" },
  { code: "C", name: "Block C" },
  { code: "D", name: "Block D" },
  { code: "E", name: "Block E" },
  { code: "F", name: "Block F" },
  { code: "H", name: "Block H" },
  { code: "J", name: "Block J" },
  { code: "S", name: "Block S" },
];

export const ALL_CODES = [
  ...new Set([...MEN_BLOCKS, ...LADIES_BLOCKS].map((b) => b.code)),
];

/**
 * Parse block codes from a location description string.
 * Matches "T Block", "Block T", "BX Block", etc.
 */
export function parseBlockCodes(
  locationDescription: string | null | undefined
): string[] {
  if (!locationDescription) return [];
  const pattern = /\b([A-Z]{1,2})\s+[Bb]lock\b|\b[Bb]lock\s+([A-Z]{1,2})\b/g;
  const results: string[] = [];
  let m;
  while ((m = pattern.exec(locationDescription)) !== null) {
    const code = (m[1] || m[2]).toUpperCase();
    if (ALL_CODES.includes(code) && !results.includes(code)) results.push(code);
  }
  return results;
}
