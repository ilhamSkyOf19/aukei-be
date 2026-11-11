import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import {
  RequestCreateTransactionDetailType,
  ITransactionType,
} from "./transaction.model";
import {
  ServiceCreateTransactionDetailType,
  ITransactionDetailType,
} from "./transactionDetail.model";

export interface RequestCreateKeranjangType {
  transactionId: number;
}

export interface RequestUpdateKeranjangType {
  details: RequestCreateTransactionDetailType[];
}

export type ResponseKeranjangType = Pick<
  ITransactionType,
  "id" | "status" | "totalBayar" | "totalDiskon" | "totalItem"
> & {
  details: Omit<
    ITransactionDetailType,
    "createdAt" | "updatedAt" | "hpp" | "laba"
  >[];
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username">;
};

export type ServiceCreateKeranjangType = Pick<
  ITransactionType,
  | "pelangganId"
  | "status"
  | "totalBayar"
  | "totalDiskon"
  | "totalItem"
  | "kasirId"
> & {
  details: ServiceCreateTransactionDetailType[];
};

export type ServiceUpdateKeranjangType = Omit<
  ServiceCreateKeranjangType,
  "pelangganId"
>;
