import { z } from "zod";

import {
  CreateStockOpnameForRequestType,
  UpdateStockOpnameForRequestType,
} from "../models/stockOpname.model";

export class StockOpnameValidation {
  // ==================================================
  // CREATE
  // ==================================================

  static readonly CREATE = z
    .object({
      tanggalOpname: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "tanggalOpname harus berupa tanggal valid",
        }),

      keterangan: z.string().trim().max(300).optional(),
    })
    .strict() satisfies z.ZodType<CreateStockOpnameForRequestType>;

  // ==================================================
  // UPDATE
  // ==================================================

  static readonly UPDATE = z
    .object({
      tanggalOpname: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "tanggalOpname harus berupa tanggal valid",
        })
        .optional(),

      keterangan: z.string().trim().max(300).optional(),
    })
    .strict() satisfies z.ZodType<UpdateStockOpnameForRequestType>;
}
