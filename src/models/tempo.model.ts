import { TEMPO_STATUS_TYPE } from "../types/constant.types";
import { ITempoInstallmentType } from "./tempoInstallment.model";
import { ITempoPaymentType } from "./tempoPayment.model";

export interface ITempo {
  id: number;
  transactionId: number;
  totalTagihan: number;
  jumlahCicilan: number;
  status: TEMPO_STATUS_TYPE;
  installments: Omit<ITempoInstallmentType, "tempoId">[];
  payments: Omit<ITempoPaymentType, "tempoId">[];
  createdAt: Date;
  updatedAt: Date;
}
