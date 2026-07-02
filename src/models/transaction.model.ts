import {
  MetaType,
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { ITempo } from "./tempo.model";
import {
  CreateTransactionDetailForServiceType,
  ITransactionDetailType,
} from "./transactionDetail.model";

export interface ITransactionType {
  id: number;
  nomorTransaksi: string | null;
  pelangganId: number;
  kasirId: number | null;
  totalItem: number;
  totalDiskon: number;
  totalBayar: number;
  diBayar: number | null;
  metodePembayaran: PAYMENT_METHOD_TYPE | null;
  details: Omit<ITransactionDetailType, "createdAt" | "updatedAt">[];
  tempo?: number;
  status: TRANSACTION_STATUS_TYPE;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DetailsForCreate extends Pick<
  ITransactionDetailType,
  "diskon" | "hargaJual" | "quantity"
> {
  produkId: number;
}

// created transaction
export interface CreateTransactionForRequestType extends Pick<
  ITransactionType,
  "metodePembayaran" | "pelangganId" | "tempo"
> {
  id?: number;
  diBayar: number;
  kasirId: number;
  details: DetailsForCreate[];
}

// update transaction for request
export interface UpdateTransactionForRequestType extends Partial<
  Omit<CreateTransactionForRequestType, "details">
> {
  details?: (Pick<
    ITransactionDetailType,
    "diskon" | "hargaJual" | "quantity"
  > & {
    id?: number;
    produkId: number;
  })[];
}

// created transaction for service
export interface CreateTransactionForServiceType extends Omit<
  ITransactionType,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "details"
  | "status"
  | "completedAt"
  | "diBayar"
> {
  id?: number;
  diBayar: number;
  details: CreateTransactionDetailForServiceType[];
}

// create transaction to keranjang

// update transaction for service
export interface UpdateTransactionForServiceType extends Partial<
  Omit<CreateTransactionForServiceType, "details" | "nomorTransaksi">
> {
  details?: (CreateTransactionDetailForServiceType & { id?: number })[];
}

// response
export interface ResponseTransactionType extends Omit<
  ITransactionType,
  "tempo" | "pelangganId" | "kasirId"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "id" | "nama"> | null;
  tempo: Pick<ITempo, "id" | "jumlahCicilan" | "totalTagihan"> | null;
}

// to response
export const toResponseTransaction = (
  transaction: ResponseTransactionType,
): ResponseTransactionType => transaction;

// response with meta
export interface ResponseTransactionWithMetaType {
  meta: MetaType;
  data: ResponseTransactionType[];
}

// to response
export const toResponseTransactionWithMeta = (
  transaction: ResponseTransactionWithMetaType,
): ResponseTransactionWithMetaType => transaction;
