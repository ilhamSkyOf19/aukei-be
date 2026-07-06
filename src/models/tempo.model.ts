import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import {
  CreateInstallmentType,
  ITempoInstallmentType,
} from "./tempoInstallment.model";
import { ITempoPaymentType } from "./tempoPayment.model";

export interface ITempo {
  id: number;
  transactionId: number;
  totalTagihan: number;
  jumlahCicilan: number;
  tenor: number;
  uangMuka?: number | null;
  status: TEMPO_STATUS_TYPE;
  installments: Omit<ITempoInstallmentType, "tempoId">[];
  payments: Omit<ITempoPaymentType, "tempoId">[];
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreateTempoType extends Pick<
  ITempo,
  "uangMuka" | "jumlahCicilan" | "tenor"
> {}

export interface DataTempoType extends CreateTempoType {
  installments: CreateInstallmentType[];
}

// // create for service
export interface CreateTempoForServiceType extends Pick<
  ITempo,
  "jumlahCicilan" | "totalTagihan" | "transactionId" | "uangMuka" | "tenor"
> {
  installments: CreateInstallmentType[];
}

// response tempo
export interface ResponseTempoType extends ITempo {}

// to response
export const toResponseTempo = (tempo: ResponseTempoType): ResponseTempoType =>
  tempo;
