import {
  MetaType,
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { ITempo } from "./tempo.model";
import {
  CreateTransactionDetailForServiceType,
  ITransactionDetailType,
} from "./transactionDetail.model";

export interface ITransactionType {
  id: number;
  nomorTransaksi: string;
  pelangganId: number;
  totalItem: number;
  totalDiskon: number;
  totalBayar: number;
  metodePembayaran: PAYMENT_METHOD_TYPE;
  details: Omit<ITransactionDetailType, "createdAt" | "updatedAt">[];
  tempo?: number;
  status: TRANSACTION_STATUS_TYPE;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// created transaction
export interface CreateTransactionForRequestType extends Pick<
  ITransactionType,
  "metodePembayaran" | "pelangganId" | "tempo"
> {
  details: (Pick<
    ITransactionDetailType,
    "diskon" | "hargaJual" | "quantity"
  > & {
    produkId: number;
  })[];
}

// update transaction for request
export interface UpdateTransactionForRequestType extends Partial<
  Omit<CreateTransactionForRequestType, "details" | "nomorTransaksi">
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
  "id" | "createdAt" | "updatedAt" | "details" | "status" | "completedAt"
> {
  details: CreateTransactionDetailForServiceType[];
}

// update transaction for service
export interface UpdateTransactionForServiceType extends Partial<
  Omit<CreateTransactionForServiceType, "details" | "nomorTransaksi">
> {
  details?: (CreateTransactionDetailForServiceType & { id?: number })[];
}

// response
export interface ResponseTransactionType extends Omit<
  ITransactionType,
  "tempo" | "pelangganId"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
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
