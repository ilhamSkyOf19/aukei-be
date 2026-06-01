// role internal
export enum ROLE_INTERNAL_TYPE {
  OWNER = "OWNER",
  KASIR = "KASIR",
}

// role eksternal
export enum ROLE_EKSTERNAL_TYPE {
  PELANGGAN = "pelanggan",
}

// cookie max age
export const COOKIE_MAX_AGE = 24 * 60 * 60 * 1000;

// pagination
export interface MetaType {
  totalData: number;
  currentPage: number;
  totalPage: number;
  limit: number;
}

// kode referensi prefix
export const KODE_REFERENSI_PREFIX = {
  BRAND: "AU",
  BARANG_MASUK: "BM",
  BARANG_KELUAR: "BK",
  PENJUALAN: "PJ",
};

// status barang masuk
export enum STATUS_BARANG_MASUK_TYPE {
  DRAFT = "DRAFT",
  POSTED = "POSTED",
}
