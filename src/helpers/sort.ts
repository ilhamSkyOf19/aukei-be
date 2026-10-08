const parseNamaProduk = (
  nama: string,
): {
  kode: string | null;
  angka: number | null;
} => {
  const normalized = nama.trim().toUpperCase();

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

export const sortNamaProduk = <T extends { nama: string }>(
  data: T[],
  sort: "asc" | "desc" = "asc",
): T[] => {
  return [...data].sort((a, b) => {
    const parsedA = parseNamaProduk(a.nama);
    const parsedB = parseNamaProduk(b.nama);

    const hasCodeA = parsedA.kode !== null && parsedA.angka !== null;
    const hasCodeB = parsedB.kode !== null && parsedB.angka !== null;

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

    const kodeCompare = parsedA.kode!.localeCompare(parsedB.kode!);

    if (kodeCompare !== 0) {
      return sort === "asc" ? kodeCompare : -kodeCompare;
    }

    const angkaCompare = parsedA.angka! - parsedB.angka!;

    if (angkaCompare !== 0) {
      return sort === "asc" ? angkaCompare : -angkaCompare;
    }

    return a.nama.localeCompare(b.nama, undefined, {
      sensitivity: "base",
    });
  });
};
