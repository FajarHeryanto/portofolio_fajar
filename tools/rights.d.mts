export interface Right { file: string; sha256: string; approved: boolean; evidence: string | null; owner_decision?: string; group: 'icons' | 'music'; id?: string; kind?: 'audio' | 'cover'; duration?: number }
export const FOLDER: string;
export function entries(root?: string): Right[];
export function allowed(root?: string): Set<string>;
export function group(name: 'icons' | 'covers' | 'music', root?: string): { ok: boolean; wait: string[]; files: Right[] };
