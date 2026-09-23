// role internal
export enum ROLE_INTERNAL_TYPE {
  OWNER = "OWNER",
  KASIR = "KASIR",
}

// jenis notifikasi produk
export enum JENIS_NOTIFIKASI_PRODUK_TYPE {
  STOK_MINUS = "STOK_MINUS",
  STOK_EMPTY = "STOK_EMPTY",
  STOK_MINIMUM = "STOK_MINIMUM",
}

// payment method
export enum PAYMENT_METHOD_TYPE {
  CASH = "CASH",
  QRIS = "QRIS",
  TRANSFER = "TRANSFER",
  TEMPO = "TEMPO",
}

// transaction payment status
export enum TRANSACTION_PAYMENT_STATUS_TYPE {
  TEMPO_DP = "TEMPO_DP",
  BOOKING_DP = "BOOKING_DP",
  PELUNASAN = "PELUNASAN",
  REFUND = "REFUND",
}

// tempo status
export enum TEMPO_STATUS_TYPE {
  UNPAID = "UNPAID",
  PARTIAL = "PARTIAL",
  PAID = "PAID",
  OVERDUE = "OVERDUE",
}

// installment status
export enum INSTALLMENT_STATUS_TYPE {
  UNPAID = "UNPAID",
  PAID = "PAID",
  OVERDUE = "OVERDUE",
  PARTIAL = "PARTIAL",
}

// status transaction
export enum TRANSACTION_STATUS_TYPE {
  CART = "CART",
  BOOKING = "BOOKING",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
  DRAFT = "DRAFT",
}

// booking mode
export enum BOOKING_MODE {
  FULL = "FULL", // booking semua
  PARTIAL = "PARTIAL", // kirim stok yang ada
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
  TRANSAKSI: "TS",
  RETURN: "RT",
  STOCK_OPNAME: "OP",
};

// status barang masuk
export enum STATUS_INVENTORI_TYPE {
  DRAFT = "DRAFT",
  PENDING = "PENDING",
  REJECTED = "REJECTED",
  CANCELLED = "CANCELLED",
  POSTED = "POSTED",
}

export enum ALLOWED_COMMANDS {
  INVOICE = "INVOICE",
  STRUK = "STRUK",
}

// constants/whatsapp-message.ts

export enum HPP_STATUS {
  ESTIMATED = "ESTIMATED",
  FINAL = "FINAL",
}

export enum RETURN_STATUS {
  DRAFT = "DRAFT",
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  CANCELLED = "CANCELLED",
}

export const COMPANY_INFO = {
  name: "AUKEI",
  address:
    "Jl. Ethanol, Tunggal Warga, Kec. Banjar Agung, Kab. Tulang Bawang, Lampung 34684",
  phone: "0821-8409-0302",
};

// ==================================================
// STATUS STOCK OPNAME
// ==================================================

export enum STATUS_STOCK_OPNAME_TYPE {
  DRAFT = "DRAFT",

  PENDING = "PENDING",

  APPROVED = "APPROVED",

  REJECTED = "REJECTED",
}

// ==================================================
// SHADOW VALUE TYPE
// ==================================================
export enum SHADOW_VALUE_TYPE {
  PERCENTAGE = "PERCENTAGE",
  FIXED = "FIXED",
}

// ==================================================
// STATUS DETAIL STOCK OPNAME
// ==================================================

export enum STATUS_DETAIL_STOCK_OPNAME_TYPE {
  BELUM_DI_HITUNG = "BELUM_DI_HITUNG",

  SESUAI = "SESUAI",

  SELISIH = "SELISIH",

  SUDAH_DISESUAIKAN = "SUDAH_DISESUAIKAN",
}

// ==================================================
// JENIS PENYESUAIAN STOCK OPNAME
// ==================================================

export enum JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE {
  MASUK_KERUGIAN = "MASUK_KERUGIAN",

  TIDAK_MASUK_KERUGIAN = "TIDAK_MASUK_KERUGIAN",
}
