import { PAYMENT_METHOD_TYPE } from "../types/constant.types";
import { IPenggunaInternalType } from "./penggunaInternal.model";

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

// create
export interface CreateTempoPaymentType extends Pick<
  ITempoPaymentType,
  "nominal" | "installmentId" | "metodePembayaran"
> {
  keterangan?: string;
}

// response
export interface ResponseTempoPaymentType extends ITempoPaymentType {}

export const toResponseTempoPaymentType = (
  payment: ResponseTempoPaymentType,
): ResponseTempoPaymentType => payment;
