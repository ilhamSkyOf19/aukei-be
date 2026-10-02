import z from "zod";
import {
  CreatePeriodeShadowRequestType,
  UpdatePeriodeShadowRequestType,
} from "../models/periodeShadow.model";

export class PeriodeShadowValidation {
  static readonly CREATE = z
    .object({
      tahun: z.coerce.number().int().min(2000).max(2100),

      nilai: z.coerce.number().int().nonnegative(),
    })
    .strict() satisfies z.ZodType<CreatePeriodeShadowRequestType>;

  static readonly UPDATE = z
    .object({
      tahun: z.coerce.number().int().min(2000).max(2100).optional(),

      nilai: z.coerce.number().int().nonnegative().optional(),
    })
    .strict() satisfies z.ZodType<UpdatePeriodeShadowRequestType>;
}
