export interface DataPanel { karya: number; v: number; gambar?: number; kaca?: boolean }
export interface Keadaan { dari: number; ke: number; t: number; u: number; f: number; grup: number; masuk: number }
export interface Adegan {
  ukur(lebar: number, tinggi: number, dpr?: number): void;
  gambar(waktu: number, dt: number, s: Keadaan): void;
  hangatkan(): void;
  turunkanMutu(): void;
  labelKeahlian(): { x: number; y: number; o: number }[];
  arahkan(x: number, y: number, boleh: boolean): DataPanel | null;
  lepas(): void;
  dorong(v: number): void;
  geserkan(v: number): void;
}
export function buatAdegan(kanvas: HTMLCanvasElement, opsi: { ponsel: boolean }): Adegan;
