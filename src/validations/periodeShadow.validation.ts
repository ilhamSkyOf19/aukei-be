import z from "zod";
import {
  RequestCreatePeriodeShadowType,
  RequestUpdatePeriodeShadowType,
} from "../models/periodeShadow.model";

export class PeriodeShadowValidation {
  static readonly CREATE = z
    .object({
      tahun: z.coerce.number().int().min(2000).max(2100),

      nilai: z.coerce.number().int().nonnegative(),
    })
    .strict() satisfies z.ZodType<RequestCreatePeriodeShadowType>;

  static readonly UPDATE = z
    .object({
      tahun: z.coerce.number().int().min(2000).max(2100).optional(),

      nilai: z.coerce.number().int().nonnegative().optional(),
    })
    .strict() satisfies z.ZodType<RequestUpdatePeriodeShadowType>;
}
