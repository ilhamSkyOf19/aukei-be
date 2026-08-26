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

  // Kalau total item sudah muat dalam batas HALAMAN TERAKHIR,
  // baru boleh jadi 1 halaman saja.
  if (items.length <= lastPageMaxRows) {
    return [items];
  }

  const pages: T[][] = [];

  // Buat halaman normal terlebih dahulu
  for (let i = 0; i < items.length; i += maxRows) {
    pages.push(items.slice(i, i + maxRows));
  }

  const lastPage = pages.pop()!;

  // Jika halaman terakhir sudah sesuai kapasitas,
  // langsung masukkan kembali.
  if (lastPage.length <= lastPageMaxRows) {
    pages.push(lastPage);
    return pages;
  }

  const splitIndex = lastPage.length - lastPageMaxRows;

  const normalPage = lastPage.slice(0, splitIndex);
  const finalPage = lastPage.slice(splitIndex);

  pages.push(normalPage);
  pages.push(finalPage);

  return pages;
}

export function paginateKredit<T>(
  items: T[],
  firstPageMax: number,
  lastPageMax: number = 2,
): T[][] {
  if (items.length === 0) {
    return [[]];
  }

  if (items.length <= 3) {
    return [items];
  }

  const pages: T[][] = [];
  const totalItems = items.length;

  // Jika semua item masih muat di halaman pertama,
  // sisakan maksimal lastPageMax item untuk halaman terakhir.
  if (totalItems <= firstPageMax) {
    const firstPageCount = totalItems - lastPageMax;

    if (firstPageCount <= 0) {
      return [items];
    }

    pages.push(items.slice(0, firstPageCount));
    pages.push(items.slice(firstPageCount));

    return pages;
  }

  let remaining = [...items];

  while (remaining.length > firstPageMax + lastPageMax) {
    pages.push(remaining.splice(0, firstPageMax));
  }

  // Sisa data sekarang <= firstPageMax + lastPageMax.
  // Kalau sisa > lastPageMax, redistribusikan supaya halaman terakhir
  // hanya berisi maksimal lastPageMax item.
  if (remaining.length > lastPageMax) {
    const lastPage = remaining.splice(remaining.length - lastPageMax);

    pages.push(remaining);
    pages.push(lastPage);
  } else {
    pages.push(remaining);
  }

  return pages;
}
