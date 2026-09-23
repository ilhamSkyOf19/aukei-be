import z from "zod";

import { CreateShadowTransactionType } from "../models/shadowTransaction.model";

export class ShadowTransactionValidation {
  private static idSchema() {
    return z.number().int().positive();
  }

  private static dateSchema() {
    return z.coerce.date();
  }

  // =========================================================
  // CREATE SHADOW TRANSACTION BY PERIOD
  // =========================================================

  static readonly CREATE = z
    .object({
      shadowFeatureId: this.idSchema(),

      startDate: this.dateSchema(),

      endDate: this.dateSchema(),
    })
    .strict()
    .refine((data) => data.startDate <= data.endDate, {
      message: "startDate tidak boleh lebih besar dari endDate",
      path: ["startDate"],
    }) satisfies z.ZodType<CreateShadowTransactionType>;
}
