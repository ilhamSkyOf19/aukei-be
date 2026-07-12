import z from "zod";
import {
  CreatePelangganType,
  UpdatePelangganType,
} from "../models/pelanggan.model";

export class PelangganValidation {
  private static onlyCharSchema(min: number = 1, max: number = 100) {
    return z
      .string()
      .trim()
      .min(min)
      .max(max)
      .regex(/^[A-Za-z\s.,]+$/);
  }

  private static noWaSchema() {
    return z
      .string()
      .trim()
      .regex(/^[0-9]+$/)
      .min(10)
      .max(15);
  }

  static readonly CREATE = z
    .object({
      nama: this.onlyCharSchema(3, 100),
      noWa: this.noWaSchema(),
    })
    .strict() satisfies z.ZodType<CreatePelangganType>;

  static readonly UPDATE = z
    .object({
      nama: this.onlyCharSchema(3, 100).optional(),
      noWa: this.noWaSchema().optional(),
    })
    .strict() satisfies z.ZodType<UpdatePelangganType>;

  static readonly UPDATE_IS_ACTIVE = z
    .object({
      status: z.boolean(),
    })
    .strict() satisfies z.ZodType<{
    status: boolean;
  }>;

  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() as z.ZodType<{ id: number }>;
}
