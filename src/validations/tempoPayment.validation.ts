import z from "zod";
import { RequestCreateTempoPaymentType } from "../models/tempoPayment.model";
import { PAYMENT_METHOD_TYPE } from "../types/constant.types";

export class TempoPaymentValidations {
  // payment
  private static numberSchema() {
    return z.number().int().min(0).max(2147483647);
  }

  static readonly PAYMENT = z
    .object({
      nominal: this.numberSchema(),
      installmentId: z.number().int().positive().max(2147483647),
      metodePembayaran: z.enum([
        PAYMENT_METHOD_TYPE.CASH,
        PAYMENT_METHOD_TYPE.QRIS,
        PAYMENT_METHOD_TYPE.TRANSFER,
      ]),
      keterangan: z.string().max(300).optional(),
    })
    .strict() satisfies z.ZodType<RequestCreateTempoPaymentType>;
}
