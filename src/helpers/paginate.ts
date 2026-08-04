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

export function paginateKredit<T>(items: T[], firstPageMax: number): T[][] {
  if (items.length <= 3) {
    return [items];
  }

  // Jika semua data masih muat di halaman pertama,
  // sisakan 1 item untuk halaman terakhir.
  if (items.length <= firstPageMax) {
    return [items.slice(0, items.length - 1), items.slice(items.length - 1)];
  }

  const pages: T[][] = [];

  let remaining = [...items];

  while (remaining.length > firstPageMax) {
    pages.push(remaining.splice(0, firstPageMax));
  }

  pages.push(remaining);

  return pages;
}
