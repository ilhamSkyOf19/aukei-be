import { IProduk } from "./produk.model";

// TRANSACTION DETAIL

export interface ITransactionDetailType {
  id: number;
  produk: Pick<
    IProduk,
    "id" | "nama" | "kode" | "img" | "hargaModalRataRata" | "hargaPpn"
  >;
  quantity: number;
  totalHarga: number;
  hargaJual: number;
  diskon: number;
  subtotal: number;
  hpp: number | null;
  laba: number | null;
  totalRetur: number;
  createdAt: Date;
  updatedAt: Date;
}

// REQUEST

export type RequestUpdateTransactionDetailType = Partial<
  Pick<ITransactionDetailType, "quantity" | "hargaJual" | "diskon"> & {
    produkId: number;
  }
>;

export interface RequestUpdateTransactionDetailOldType {
  transactionId: number;
}

// SERVICE

export type ServiceCreateTransactionDetailType = Omit<
  ITransactionDetailType,
  "id" | "createdAt" | "updatedAt" | "produk" | "totalHarga"
> & {
  produkId: number;
  namaProduk: string;
  kodeProduk?: string | null;
  totalHarga: number;
};

export interface ServiceUpdateTransactionDetailType {
  transactionDetailId: number;
  hargaJual?: number;
  quantity?: number;
  subtotal?: number;
  diskon?: number;
  laba: number;
  totalHarga: number;
  produkId?: number;
  hpp?: number;
}

// RESPONSE

export type ResponseTransactionDetailType = Omit<
  ITransactionDetailType,
  "createdAt" | "updatedAt"
>;
