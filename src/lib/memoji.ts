/** idle → playing → finished; leave membatalkan ke idle; masuk lagi memutar ulang dari awal. */
export type MemojiState = 'idle' | 'playing' | 'finished';
export type MemojiEvent = 'enter' | 'leave' | 'ended' | 'tap' | 'fail';
export function nextMemoji(s: MemojiState, e: MemojiEvent): MemojiState {
  switch (e) {
    case 'enter': return s === 'idle' ? 'playing' : s;
    case 'tap': return s === 'playing' ? s : 'playing';
    case 'ended': return s === 'playing' ? 'finished' : s;
    default: return 'idle';
  }
}
