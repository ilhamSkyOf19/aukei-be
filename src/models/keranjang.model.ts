import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { DetailsForCreate, ITransactionType } from "./transaction.model";
import {
  CreateTransactionDetailForServiceType,
  ITransactionDetailType,
} from "./transactionDetail.model";

// create keranjang
export interface CreateKeranjangType extends Pick<
  ITransactionType,
  "pelangganId"
> {
  details: DetailsForCreate[];
}

// update keranjang
export interface UpdateKeranjangType extends Omit<
  CreateKeranjangType,
  "pelangganId"
> {}

// response keranjang
export interface ResponseKeranjangType extends Pick<
  ITransactionType,
  "id" | "status" | "totalBayar" | "totalDiskon" | "totalItem"
> {
  details: Omit<
    ITransactionDetailType,
    "createdAt" | "updatedAt" | "hpp" | "laba"
  >[];
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username">;
}

// create
export interface CreateKeranjangForServiceType extends Pick<
  ITransactionType,
  | "pelangganId"
  | "status"
  | "totalBayar"
  | "totalDiskon"
  | "totalItem"
  | "kasirId"
> {
  details: CreateTransactionDetailForServiceType[];
}

// update
export interface UpdateKeranjangForServiceType extends Omit<
  CreateKeranjangForServiceType,
  "pelangganId"
> {}

// to response
export const toResponseKeranjang = (
  transaction: ResponseKeranjangType,
): ResponseKeranjangType => transaction;
