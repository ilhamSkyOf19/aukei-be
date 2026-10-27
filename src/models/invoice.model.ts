import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";

// Satu baris barang di dalam struk.
export interface InvoiceItem {
  no: number;
  namaBarang: string;
  qty: number;
  harga: number;
  diskon: number;
  jumlah: number;
}

// Informasi identitas transaksi (bagian kiri header invoice).
interface InvoiceMeta {
  noTransaksi: string;
  tglPenjualan: string;
  jenisTransaksi: TRANSACTION_STATUS_TYPE;
}

interface PaymentInfo {
  method: PAYMENT_METHOD_TYPE;
  lunas?: boolean;
  dibayar?: number;
}

// Identitas perusahaan/brand yang tampil di header setiap halaman.
interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
}

interface InvoiceSummary {
  totalQty: number;
  grandTotal: number;
  terbilangText: string;
  pembayaran: number;
  kembalian?: number;
  sisaTagihan?: number;
  ongkir: number;
}

export type DiskonType = "RUPIAH" | "PERSEN";
// Struktur lengkap satu invoice/struk.
export interface InvoiceDataType {
  diskonType: DiskonType;
  company: CompanyInfo;
  meta: InvoiceMeta;
  customer: Pick<IPelangganType, "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "nama">;
  items: InvoiceItem[];
  payment: PaymentInfo;
  summary: InvoiceSummary;
}

// invoice meta kredit
interface InvoiceMetaKredit extends Pick<
  InvoiceMeta,
  "noTransaksi" | "tglPenjualan"
> {
  totalTagihan: number;
  uangMuka: number;
  sisaTagihan: number;
  periodeWeeks: number;
  periodeDays: number;
  jumlahCicilan: number;
  tenorWeeks: number;
  tenorDays: number;
}

// invoice tempo
export interface TempoScheduleItem {
  no: number;
  cicilanKe: number;
  jatuhTempo: string;
  nominal: number;
  status: "LUNAS" | "BELUM_LUNAS";
  tanggalLunas?: string;
}

export interface InvoiceKreditDataType {
  company: CompanyInfo;
  meta: InvoiceMetaKredit;
  customer: Pick<IPelangganType, "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "nama">;
  items: TempoScheduleItem[];
}

export interface PaymentDataType {
  no: number;
  dibayar: number;
  metodePembayaran: PAYMENT_METHOD_TYPE;
  tanggal: string;
}

export interface InvoiceTempoPaymentDataType {
  company: CompanyInfo;

  meta: {
    noTransaksi: string;
    tglPenjualan: string;
  };

  customer: Pick<IPelangganType, "nama" | "noWa">;

  kasir: Pick<IPenggunaInternalType, "nama">;

  installment: {
    status: "LUNAS" | "BELUM_LUNAS";
    cicilanKe: number;
    tagihan: number;
    jatuhTempo: string;
  };

  payments: PaymentDataType[];

  summary: {
    totalPembayaran: number;
    sisaTagihan: number;
  };
}

export interface InvoiceKirimItem {
  no: number;
  namaBarang: string;
  qty: number;
}

export interface InvoiceKirimDataType {
  company: {
    name: string;
    address: string;
  };
  meta: {
    tglKirim: string;
    ongkir: number;
  };
  customer: {
    nama: string;
    noWa: string;
  };
  items: InvoiceKirimItem[];
  summary: {
    totalQty: number;
  };
}
