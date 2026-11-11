import { PAYMENT_METHOD_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

// TEMPO PAYMENT

export interface ITempoPaymentType {
  id: number;
  installmentId: number;
  metodePembayaran: Exclude<PAYMENT_METHOD_TYPE, "TEMPO">;
  kasir: Pick<IPenggunaInternalType, "id" | "nama">;
  nominal: number;
  tanggalBayar: Date;
  keterangan: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// REQUEST

export type RequestCreateTempoPaymentType = Pick<
  ITempoPaymentType,
  "nominal" | "installmentId" | "metodePembayaran"
> & {
  keterangan?: string;
};

// RESPONSE

export type ResponseTempoPaymentType = ITempoPaymentType;
