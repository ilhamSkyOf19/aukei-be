import z from "zod";
import { CreateTempoPaymentType } from "../models/tempoPayment.model";

export class TempoPaymentValidations {
  // payment
  private static numberSchema() {
    return z.number().int().min(0).max(2147483647);
  }

  static readonly PAYMENT = z
    .object({
      nominal: this.numberSchema(),
      installmentId: z.number().int().positive().max(2147483647),
      keterangan: z.string().min(1).max(300).optional(),
    })
    .strict() satisfies z.ZodType<CreateTempoPaymentType>;
}
