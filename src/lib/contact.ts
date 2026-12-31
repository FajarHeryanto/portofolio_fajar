import profile from '../content/profile.json';
/** Kontak yang boleh tampil diatur di content.config.json. Yang tidak terdaftar sudah dibuang dari profile.json sebelum masuk bundel, jadi tidak ada di berkas hasil build. */
export type Reach = 'linkedin' | 'github' | 'instagram' | 'email';
const all = profile.contact as Partial<Record<Reach, string>>, NAME: Record<Reach, string> = { linkedin: 'LinkedIn', github: 'GitHub', instagram: 'Instagram', email: 'Email' };
export const reach = (k: Reach) => (k === 'email' ? `mailto:${all.email ?? ''}` : all[k] ?? '');
const handle = (k: Reach) => (k === 'email' ? all.email! : all[k]!.replace(/^https:\/\/(www\.)?[^/]+\//, '').replace(/^in\/|\/$/g, '').replace(/-\d{6,}$/, ''));
export const REACHES = (['email', 'linkedin', 'github', 'instagram'] as const).filter((k) => all[k]).map((id) => ({ id: id as Reach, name: NAME[id], url: all[id]!, handle: handle(id) }));
