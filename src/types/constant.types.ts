// role internal
export enum ROLE_INTERNAL_TYPE {
  OWNER = "OWNER",
  KASIR = "KASIR",
}

// role eksternal
export enum ROLE_EKSTERNAL_TYPE {
  PELANGGAN = "pelanggan",
}

// jenis notifikasi produk
export enum JENIS_NOTIFIKASI_PRODUK_TYPE {
  STOK_MINUS = "STOK_MINUS",
  STOK_EMPTY = "STOK_EMPTY",
  STOK_MINIMUM = "STOK_MINIMUM",
}

// notifikasi global
export enum JENIS_NOTIFIKASI_GLOBAL_TYPE {
  STOK_MINIMUM = "STOK_MINIMUM",
  STOK_EMPTY = "STOK_EMPTY",
  STOK_MINUS = "STOK_MINUS",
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

export const HELP_MESSAGE = `
👋 Selamat datang di layanan WhatsApp AUKEI.

Silakan kirim salah satu kata kunci berikut:

📄 invoice
   Untuk melihat invoice transaksi.

🧾 struk
   Untuk mendapatkan struk transaksi.

Contoh:
invoice
`;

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
    "Jl. Contoh Alamat No. 123, Kel. Dummy, Kec. Contoh, Kota Dummy 12345",
  phone: "0812-0000-0000",
};
