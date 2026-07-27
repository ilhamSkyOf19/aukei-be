import { INSTALLMENT_STATUS_TYPE, MetaType } from "../types/constant.types";
import {
  ITempoPaymentType,
  ResponseTempoPaymentType,
} from "./tempoPayment.model";

export interface ITempoInstallmentType {
  id: number;
  tempoId: number;
  cicilanKe: number;
  jatuhTempo: Date;
  nominal: number;
  status: INSTALLMENT_STATUS_TYPE;
  tanggalLunas: Date | null;
  createdAt: Date;
  updatedAt: Date;
  payments: Omit<ITempoPaymentType, "installmentId" | "metodePembayaran">[];
}

export interface CreateInstallmentType extends Pick<
  ITempoInstallmentType,
  "cicilanKe" | "jatuhTempo" | "nominal" | "status"
> {}

// response
export interface ResponseInstallmentType extends Pick<
  ITempoInstallmentType,
  "id" | "jatuhTempo" | "nominal" | "tanggalLunas" | "cicilanKe" | "status"
> {
  diBayar: number;
}

// riwayat pembayaran
export interface ResponseHistoryPaymentWithMetaType {
  data: {
    cicilanKe: number;
    status: INSTALLMENT_STATUS_TYPE;
    payments: Pick<
      ResponseTempoPaymentType,
      | "id"
      | "nominal"
      | "tanggalBayar"
      | "keterangan"
      | "metodePembayaran"
      | "kasir"
    >[];
  };
  meta: MetaType;
}
