import type * as Apps from '../components/apps';
type Kit = typeof Apps;
let ready: Kit | null = null, going: Promise<Kit> | null = null;
/** Isi aplikasi bila sudah diambil. Jendela hanya dibuka sesudah isinya ada, jadi Genie tidak pernah menarik jendela kosong. */
export const kit = () => ready;
export const loadKit = () => (going ??= import('../components/apps').then((m) => (ready = m), (e: unknown) => { going = null; throw e; }));
