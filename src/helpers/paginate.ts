/**
 * Membagi array item menjadi beberapa "halaman" (array of array) berdasarkan
 * jumlah baris maksimum per halaman. Dipakai supaya saat item barang banyak,
 * struk otomatis lanjut ke halaman berikutnya (dengan header brand yang tetap
 * dicetak ulang di tiap halaman).
 */
export function paginate<T>(
  items: T[],
  maxRows: number,
  lastPageMaxRows: number,
): T[][] {
  if (maxRows <= 0 || lastPageMaxRows <= 0) {
    throw new Error("Jumlah baris harus lebih dari 0");
  }

  if (items.length === 0) {
    return [[]];
  }

  const pages: T[][] = [];

  // isi semua halaman dengan maxRows
  for (let i = 0; i < items.length; i += maxRows) {
    pages.push(items.slice(i, i + maxRows));
  }

  // cek halaman terakhir
  const last = pages[pages.length - 1];

  if (last.length > lastPageMaxRows) {
    pages[pages.length - 1] = last.slice(0, lastPageMaxRows);
    pages.push(last.slice(lastPageMaxRows));
  }

  return pages;
}
