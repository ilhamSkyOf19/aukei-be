const parseNamaProduk = (
  nama: string,
): {
  kode: string | null;
  angka: number | null;
} => {
  const normalized = nama.trim().toUpperCase();

  /**
   * Ambil:
   * - kode huruf di awal
   * - angka pertama yang ditemukan setelah kode
   */
  const match = normalized.match(/^([A-Z]+).*?(\d+)/);

  if (!match) {
    return {
      kode: null,
      angka: null,
    };
  }

  return {
    kode: match[1],
    angka: Number(match[2]),
  };
};

/**
 * Natural sort untuk nama produk.
 *
 * Prioritas:
 * 1. Produk yang memiliki kode dan angka
 * 2. Urut berdasarkan kode
 * 3. Jika kode sama, urut berdasarkan angka
 * 4. Produk tanpa kode/angka diletakkan paling belakang
 * 5. Jika sama-sama tidak memiliki kode/angka,
 *    diurutkan berdasarkan nama
 */
export const sortNamaProduk = <T extends { nama: string }>(
  data: T[],
  sort: "asc" | "desc" = "asc",
): T[] => {
  return [...data].sort((a, b) => {
    const parsedA = parseNamaProduk(a.nama);
    const parsedB = parseNamaProduk(b.nama);

    const hasCodeA = parsedA.kode !== null && parsedA.angka !== null;
    const hasCodeB = parsedB.kode !== null && parsedB.angka !== null;

    // Produk tanpa kode/angka selalu berada di belakang
    if (!hasCodeA && !hasCodeB) {
      return a.nama.localeCompare(b.nama, undefined, {
        sensitivity: "base",
      });
    }

    if (!hasCodeA) {
      return 1;
    }

    if (!hasCodeB) {
      return -1;
    }

    // Urut berdasarkan kode
    const kodeCompare = parsedA.kode!.localeCompare(parsedB.kode!);

    if (kodeCompare !== 0) {
      return sort === "asc" ? kodeCompare : -kodeCompare;
    }

    // Kode sama, urut berdasarkan angka
    const angkaCompare = parsedA.angka! - parsedB.angka!;

    if (angkaCompare !== 0) {
      return sort === "asc" ? angkaCompare : -angkaCompare;
    }

    // Jika kode dan angka sama, gunakan nama sebagai tie breaker
    return a.nama.localeCompare(b.nama, undefined, {
      sensitivity: "base",
    });
  });
};
