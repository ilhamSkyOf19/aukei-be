import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
} from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface ITransactionPaymentType {
  id: number;
  transactionId: number;
  kasir: Pick<IPenggunaInternalType, "id" | "nama">;
  metodePembayaran: PAYMENT_METHOD_TYPE;
  jenis: TRANSACTION_PAYMENT_STATUS_TYPE;
  diBayar: number;
  kembalian: number;
  nominal: number;
  keterangan?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ResponseTransactionPaymentType = ITransactionPaymentType;
