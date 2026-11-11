import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export type DiskonType = "RUPIAH" | "PERSEN";

export interface IInvoiceItemType {
  no: number;
  namaBarang: string;
  qty: number;
  harga: number;
  diskon: number;
  jumlah: number;
}

export interface IInvoiceMetaType {
  noTransaksi: string;
  tglPenjualan: string;
  jenisTransaksi: TRANSACTION_STATUS_TYPE;
}

export interface IInvoicePaymentType {
  method: PAYMENT_METHOD_TYPE;
  lunas?: boolean;
  dibayar?: number;
}

export interface ICompanyInfoType {
  name: string;
  address: string;
  phone: string;
}

export interface IInvoiceSummaryType {
  totalQty: number;
  grandTotal: number;
  terbilangText: string;
  pembayaran: number;
  kembalian?: number;
  sisaTagihan?: number;
  ongkir: number;
}

export interface IInvoiceDataType {
  diskonType: DiskonType;
  company: ICompanyInfoType;
  meta: IInvoiceMetaType;
  customer: Pick<IPelangganType, "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "nama">;
  items: IInvoiceItemType[];
  payment: IInvoicePaymentType;
  summary: IInvoiceSummaryType;
}

export interface IInvoiceMetaKreditType extends Pick<
  IInvoiceMetaType,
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

export interface ITempoScheduleItemType {
  no: number;
  cicilanKe: number;
  jatuhTempo: string;
  nominal: number;
  status: "LUNAS" | "BELUM_LUNAS";
  tanggalLunas?: string;
}

export interface IInvoiceKreditDataType {
  company: ICompanyInfoType;
  meta: IInvoiceMetaKreditType;
  customer: Pick<IPelangganType, "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "nama">;
  items: ITempoScheduleItemType[];
}

export interface IPaymentDataType {
  no: number;
  dibayar: number;
  metodePembayaran: PAYMENT_METHOD_TYPE;
  tanggal: string;
}

export interface IInvoiceTempoPaymentDataType {
  company: ICompanyInfoType;
  meta: Pick<IInvoiceMetaType, "noTransaksi" | "tglPenjualan">;
  customer: Pick<IPelangganType, "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "nama">;
  installment: {
    status: "LUNAS" | "BELUM_LUNAS";
    cicilanKe: number;
    tagihan: number;
    jatuhTempo: string;
  };
  payments: IPaymentDataType[];
  summary: {
    totalPembayaran: number;
    sisaTagihan: number;
  };
}

export interface IInvoiceKirimItemType {
  no: number;
  namaBarang: string;
  qty: number;
}

export interface IInvoiceKirimDataType {
  company: Pick<ICompanyInfoType, "name" | "address">;
  meta: {
    tglKirim: string;
    ongkir: number;
  };
  customer: Pick<IPelangganType, "nama" | "noWa">;
  items: IInvoiceKirimItemType[];
  summary: {
    totalQty: number;
  };
}
