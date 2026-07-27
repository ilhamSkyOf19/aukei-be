import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_PAYMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

export interface CreateTransactionPaymentRequestType {
  transactionId: number;
  kasirId: number;
  metodePembayaran: PAYMENT_METHOD_TYPE;
  nominal: number;
  jenis: TRANSACTION_PAYMENT_STATUS_TYPE;
  keterangan?: string;
  diBayar: number;
  kembalian: number;
}

export interface ResponseTransactionPaymentType {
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
