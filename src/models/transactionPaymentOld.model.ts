import { PAYMENT_METHOD_TYPE } from "../types/constant.types";

export interface ITransactionPaymentOldType {
  id: number;
  transactionId: number;
  ongkir: number | null;
  totalDiskon: number;
  totalBayar: number;
  totalDiBayar: number;
  metodePembayaran: PAYMENT_METHOD_TYPE | null;
}

export type ResponseTransactionPaymentOldType = ITransactionPaymentOldType;
