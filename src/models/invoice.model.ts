import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";

// Satu baris barang di dalam struk.
export interface InvoiceItem {
  no: number;
  kodeBarang: string;
  namaBarang: string;
  qty: number;
  harga: number;
  diskon: number;
  jumlah: number;
}

// Informasi identitas transaksi (bagian kiri header invoice).
export interface InvoiceMeta {
  noTransaksi: string;
  tglPenjualan: string;
  jenisTransaksi: TRANSACTION_STATUS_TYPE;
}

export interface PaymentInfo {
  method: PAYMENT_METHOD_TYPE;
  lunas?: boolean;
  dibayar?: number;
}

// Identitas perusahaan/brand yang tampil di header setiap halaman.
export interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
}

export interface InvoiceSummary {
  totalQty: number;
  grandTotal: number;
  terbilangText: string;
  pembayaran: number;
  kembalian?: number;
}

// Struktur lengkap satu invoice/struk.
export interface InvoiceDataType {
  company: CompanyInfo;
  meta: InvoiceMeta;
  customer: Pick<IPelangganType, "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "nama">;
  items: InvoiceItem[];
  payment: PaymentInfo;
  summary: InvoiceSummary;
}
