import { INSTALLMENT_STATUS_TYPE, MetaType } from "../types/constant.types";
import {
  ITempoPaymentType,
  ResponseTempoPaymentType,
} from "./tempoPayment.model";

// TEMPO INSTALLMENT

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

// REQUEST

export type RequestCreateTempoInstallmentType = Pick<
  ITempoInstallmentType,
  "cicilanKe" | "jatuhTempo" | "nominal" | "status"
>;

// RESPONSE

export type ResponseTempoInstallmentType = Pick<
  ITempoInstallmentType,
  "id" | "jatuhTempo" | "nominal" | "tanggalLunas" | "cicilanKe" | "status"
> & {
  diBayar: number;
};

// PAYMENT HISTORY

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
