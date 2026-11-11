import z from "zod";

import {
  RequestCreateShadowCutTransactionType,
  RequestCreateShadowTransactionType,
} from "../models/shadowTransaction.model";

export class ShadowTransactionValidation {
  private static numberSchema() {
    return z.number().int().positive().max(2147483647);
  }

  private static dateSchema() {
    return z.coerce.date();
  }

  // =========================================================
  // CREATE SHADOW TRANSACTION BY PERIOD
  // =========================================================

  static readonly CREATE = z
    .object({
      shadowFeatureId: this.numberSchema(),

      startDate: this.dateSchema(),

      endDate: this.dateSchema(),
    })
    .strict()
    .refine((data) => data.startDate <= data.endDate, {
      message: "startDate tidak boleh lebih besar dari endDate",
      path: ["startDate"],
    }) satisfies z.ZodType<RequestCreateShadowTransactionType>;

  static readonly CUT_ALL = z
    .object({
      shadowFeatureId: this.numberSchema(),

      periode: this.numberSchema(),

      customOmzet: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    })
    .strict() satisfies z.ZodType<RequestCreateShadowCutTransactionType>;
}
