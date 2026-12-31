import { file } from '../lib/asset';
import type { SVGProps } from 'react';
import type { AppId } from '../lib/wm';
/** Seluruh simbol dan ikon di berkas ini digambar sendiri untuk proyek ini. */
const G = ({ d, children, ...p }: SVGProps<SVGSVGElement> & { d?: string }) => <svg viewBox="0 0 20 20" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{d && <path d={d} />}{children}</svg>;
export const Arrow = () => <G d="M4 10h12M11.500 5.500 16 10l-4.500 4.500" />;
export const Eye = () => <G><path d="M2.500 10S5.300 5 10 5s7.500 5 7.500 5-2.800 5-7.500 5-7.500-5-7.500-5z" /><circle cx="10" cy="10" r="2.300" /></G>;
export const Person = () => <G><circle cx="10" cy="6.500" r="3" /><path d="M4.500 16.500c0-3.300 2.400-4.800 5.500-4.800s5.500 1.500 5.500 4.800z" /></G>;
export const FolderO = () => <G d="M3 6.200C3 5 3.700 4.300 4.900 4.300h2.600l1.700 1.800h5.900c1.200 0 1.900.7 1.900 1.900v5.800c0 1.200-.7 1.900-1.900 1.900H4.900C3.700 15.700 3 15 3 13.800zM3 8.600h14" />;
export const Bubble = () => <G d="M10 3.700c4.200 0 7.300 2.600 7.300 6s-3.100 6-7.300 6c-.8 0-1.600-.1-2.300-.3-1 .8-2.300 1.200-3.700 1.200.8-.8 1.200-1.600 1.300-2.600-1.600-1.100-2.600-2.600-2.600-4.300 0-3.400 3.100-6 7.300-6z" />;
export const Find = () => <G><circle cx="8.800" cy="8.800" r="4.800" /><path d="m12.500 12.500 4 4" /></G>;
export const X = () => <G d="m5.500 5.500 9 9M14.500 5.500l-9 9" />;
export const Play = () => <G fill="currentColor" d="M6.500 4.300v11.400L15.800 10z" />;
export const Pause = () => <G strokeWidth="3" d="M7 5v10M13 5v10" />;
export const Next = () => <G fill="currentColor"><path d="M4.500 4.800v10.400L12 10z" /><path d="M14.800 4.800v10.400" strokeWidth="2.200" /></G>;
export const Prev = () => <G fill="currentColor"><path d="M15.500 4.800v10.400L8 10z" /><path d="M5.200 4.800v10.400" strokeWidth="2.200" /></G>;
export const Shuffle = () => <G d="M3 6h2.600c1.400 0 2.300.6 3 1.700l2.800 4.600c.7 1.100 1.600 1.700 3 1.700H17M3 14h2.600c1.400 0 2.300-.6 3-1.700M11.200 7.900c.7-1.200 1.700-1.900 3.200-1.900H17M15 4l2 2-2 2M15 12l2 2-2 2" />;
export const Expand = () => <G><path d="M11.800 4.500h3.700v3.700M15.200 4.800l-4.400 4.400M8.200 15.500H4.500v-3.700M4.800 15.200l4.400-4.400" /></G>;
export const Loop = ({ one }: { one?: boolean }) => <G><path d="M4 9.500V8.300c0-1.700 1-2.700 2.700-2.700h8.800M13.500 3.600l2.200 2-2.200 2M16 10.500v1.200c0 1.700-1 2.700-2.700 2.700H4.500M6.500 16.400l-2.200-2 2.200-2" />{one && <path d="m9.200 8.900 1.200-.7v3.700" />}</G>;
export const Sound = ({ off }: { off?: boolean }) => <G><path d="M3.500 8v4h2.600L10 15.200V4.800L6.100 8z" fill="currentColor" />{off ? <path d="m12.800 8 4 4M16.800 8l-4 4" /> : <path d="M12.700 7.600a3.600 3.600 0 0 1 0 4.800M14.700 5.500a6.500 6.500 0 0 1 0 9" />}</G>;
export const ChevL = () => <G d="M12 4.500 6.500 10l5.500 5.500" />; export const ChevR = () => <G d="M8 4.500 13.500 10 8 15.500" />;
export const Plus = () => <G d="M10 4.500v11M4.500 10h11" />; export const Minus = () => <G d="M4.500 10h11" />;
export const Down = () => <G d="M10 3.500v9M6.300 9 10 12.700 13.700 9M4 16.200h12" />; export const Bin = () => <G d="M4 6h12M8 6V4.400h4V6M5.500 6l.7 10h7.600l.7-10M8.500 8.800v4.600M11.500 8.800v4.600" />;
export const Mail = () => <G><rect x="3" y="4.800" width="14" height="10.400" rx="2.200" /><path d="m3.600 6 6.400 5 6.400-5" /></G>; export const Code = () => <G d="m7 6-4 4 4 4M13 6l4 4-4 4" />; export const Case2 = () => <G><rect x="3" y="6.500" width="14" height="9.500" rx="2" /><path d="M7.500 6.500V5c0-.8.4-1.200 1.200-1.200h2.600c.8 0 1.200.4 1.200 1.200v1.500M3 10.500h14" /></G>; export const Cam = () => <G><rect x="3.200" y="3.200" width="13.600" height="13.600" rx="4" /><circle cx="10" cy="10" r="3.200" /><path d="M13.600 6.400h.01" strokeWidth="2" /></G>;
export const Pin2 = () => <G><path d="M10 17.500s5.200-4.700 5.200-8.900A5.100 5.100 0 0 0 10 3.300a5.100 5.100 0 0 0-5.200 5.300c0 4.200 5.200 8.900 5.200 8.900Z" /><circle cx="10" cy="8.600" r="1.900" /></G>;
export const PlayRing = () => <G><circle cx="10" cy="10" r="7" /><path d="M8.300 7v6l4.900-3z" fill="currentColor" strokeWidth=".8" /></G>;
export const Sliders = () => <G><rect x="3" y="3.800" width="14" height="5.200" rx="2.600" /><rect x="3" y="11" width="14" height="5.200" rx="2.600" /><circle cx="5.700" cy="6.400" r="1.400" fill="currentColor" /><circle cx="14.300" cy="13.600" r="1.400" fill="currentColor" /></G>;
export const Wifi = () => <G strokeWidth="1.800"><path d="M2.700 8a10.500 10.500 0 0 1 14.600 0M5.300 11a6.800 6.800 0 0 1 9.400 0" /><circle cx="10" cy="14.300" r="1.200" fill="currentColor" stroke="none" /></G>;
export const Battery = () => <svg viewBox="0 0 28 14" width="25" height="13" aria-hidden="true"><rect x=".6" y=".6" width="23.800" height="12.800" rx="4" fill="none" stroke="currentColor" opacity=".5" /><rect x="2.300" y="2.300" width="13" height="9.400" rx="2.400" fill="currentColor" /><path d="M26 4.700v4.600c1-.3 1.600-1.200 1.600-2.300S27 5 26 4.700z" fill="currentColor" opacity=".5" /></svg>;
/** Tanda netral sementara di posisi menu sistem. */
export const Mark = () => <G strokeWidth="1.600" strokeDasharray="2.600 2.400"><circle cx="10" cy="10" r="6.800" /></G>;
export const CAT: Record<string, () => React.JSX.Element> = {
  All: () => <G><rect x="3.500" y="3.500" width="5" height="5" rx="1.300" /><rect x="11.500" y="3.500" width="5" height="5" rx="1.300" /><rect x="3.500" y="11.500" width="5" height="5" rx="1.300" /><rect x="11.500" y="11.500" width="5" height="5" rx="1.300" /></G>,
  Mobile: () => <G><rect x="6" y="2.700" width="8" height="14.600" rx="2" /><path d="M9.300 4.900h1.400" /></G>, Web: () => <G><rect x="2.700" y="4" width="14.600" height="12" rx="2" /><path d="M2.700 7.500h14.600" /></G>,
  Dev: () => <G d="m6 6.500-3.500 3.500L6 13.500M14 6.500l3.500 3.500-3.500 3.500M11.300 5 8.700 15" />, Graphic: () => <G d="m11.800 4.200 4 4-7.300 7.300-4.700.7.700-4.700zM9.800 6.200l4 4" />, Video: () => <G><rect x="2.500" y="5" width="10.500" height="10" rx="2.200" /><path d="m13 9 4.500-2.500v7L13 11" /></G>,
};
/** Lima ikon ini memakai gambar kiriman Fajar apa adanya (assets-source/dock), tanpa ubin, bingkai, atau kilau tambahan. */
const Pic = ({ n }: { n: string }) => <img className="dpic" data-icon={n} src={file(`dock/${n}.webp`)} width="192" height="192" alt="" draggable={false} decoding="async" fetchPriority="low" />;
export const APP: Record<string, () => React.JSX.Element> = {
  work: () => <svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="fa" x2="0" y2="1"><stop stopColor="#8fd6fb" /><stop offset="1" stopColor="#58b4ee" /></linearGradient></defs><path d="M4 24c0-6 3-9 9-9h22c4 0 6 2 8 5l2 3h42c6 0 9 3 9 9v14H4z" fill="#3f9bd8" /><rect x="4" y="29" width="92" height="58" rx="9" fill="url(#fa)" /><path d="M8 31h84" stroke="#fff" strokeOpacity=".65" strokeWidth="1.800" strokeLinecap="round" /></svg>,
  chat: () => <Pic n="messages" />,
  notes: () => <Pic n="notes" />,
  music: () => <Pic n="music" />,
  terminal: () => <Pic n="terminal" />,
  photos: () => <Pic n="photos" />,
  cv: () => <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M26 8h34l20 20v58a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" fill="#fff" stroke="#d5d8de" /><path d="M60 8v14a6 6 0 0 0 6 6h14z" fill="#dfe3e9" /><path d="M30 36h26M30 45h38" stroke="#c3c8d1" strokeWidth="3.500" strokeLinecap="round" /><text x="50" y="76" textAnchor="middle" fontSize="23" fontWeight="800" fill="#1d1d1f" fontFamily="Inter,system-ui,sans-serif">CV</text></svg>,
};
export const DOCK: AppId[] = ['work', 'chat', 'notes', 'music', 'terminal', 'photos', 'cv'];
