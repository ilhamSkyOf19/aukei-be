import { HPP_STATUS } from "../types/constant.types";
import { IProduk } from "./produk.model";

export interface ITransactionDetailType {
  id: number;
  produk: Pick<IProduk, "id" | "nama" | "kode" | "img">;
  quantity: number;
  totalHarga: number;
  hargaJual: number;
  diskon: number;
  subtotal: number;
  hpp: number | null;
  laba: number | null;
  quantityDelivered: number;
  createdAt: Date;
  updatedAt: Date;
}

// request detail for service
export interface CreateTransactionDetailForServiceType extends Omit<
  ITransactionDetailType,
  "id" | "createdAt" | "updatedAt" | "produk" | "totalHarga"
> {
  produkId: number;
  namaProduk: string;
  kodeProduk: string;
  quantity: number;
  quantityBooking: number;
  totalHargaOrder: number;
}

// response detail for service
export interface ResponseTransactionDetailType extends Omit<
  ITransactionDetailType,
  "createdAt" | "updatedAt"
> {}

export const toResponseTransactionDetail = (
  transactionDetail: ResponseTransactionDetailType,
): ResponseTransactionDetailType => transactionDetail;
