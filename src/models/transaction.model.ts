import {
  MetaType,
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { DataTempoType, ITempo } from "./tempo.model";
import { ITempoInstallmentType } from "./tempoInstallment.model";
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
  "metodePembayaran" | "pelangganId"
> {
  id?: number;
  diBayar: number;
  kasirId: number;
  details: DetailsForCreate[];
  tempo?: DataTempoType;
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
  | "tempo"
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

// response tempo
export interface ResponseFieldTempo extends Pick<
  ITempo,
  "id" | "jumlahCicilan" | "totalTagihan" | "uangMuka"
> {
  installments: Pick<
    ITempoInstallmentType,
    "id" | "cicilanKe" | "jatuhTempo" | "nominal"
  >[];
}

// response
export interface ResponseTransactionType extends Omit<
  ITransactionType,
  "tempo" | "pelangganId" | "kasirId"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "id" | "nama"> | null;
  tempo: ResponseFieldTempo | null;
}

// to response
export const toResponseTransaction = (
  transaction: ResponseTransactionType,
): ResponseTransactionType => transaction;

// response with meta
export interface ResponseTransactionWithMetaType {
  meta: MetaType;
  data: (Omit<ResponseTransactionType, "tempo"> & { tempo: number | null })[];
}

// to response
export const toResponseTransactionWithMeta = (
  transaction: ResponseTransactionWithMetaType,
): ResponseTransactionWithMetaType => transaction;
