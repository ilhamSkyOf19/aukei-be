import { z } from "zod";

import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";

import {
  RequestCreateStockOpnameDetailType,
  RequestUpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";

export class StockOpnameDetailValidation {
  // ============================================================
  // PARAMS ID AND STATUS
  // ============================================================

  static readonly PARAMS_ID_AND_STATUS = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),

      status: z.enum(["draft", "rejected"]),
    })
    .strict() satisfies z.ZodType<{
    id: number;
    status: Lowercase<Extract<STATUS_STOCK_OPNAME_TYPE, "DRAFT" | "REJECTED">>;
  }>;

  // ============================================================
  // CREATE STOCK OPNAME DETAILS
  // ============================================================

  static readonly CREATE = z
    .object({
      stockOpnameId: z.number().int().positive().max(2147483647),

      details: z
        .array(
          z
            .object({
              produkId: z.number().int().positive().max(2147483647),

              // Stok fisik boleh 0
              stokFisik: z.number().int().min(0).max(2147483647),

              jenisPenyesuaian: z
                .enum(JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE)
                .optional(),

              keteranganPenyesuaian: z
                .string()
                .trim()
                .min(1)
                .max(300)
                .optional(),
            })
            .strict(),
        )
        .min(1, "Minimal satu detail stock opname"),
    })
    .strict() satisfies z.ZodType<RequestCreateStockOpnameDetailType>;

  // ============================================================
  // UPDATE STOCK OPNAME DETAIL
  // ============================================================

  static readonly UPDATE = z
    .object({
      produkId: z.number().int().positive().max(2147483647).optional(),

      // Stok fisik boleh menjadi 0
      stokFisik: z.number().int().min(0).max(2147483647).optional(),

      keteranganPenyesuaian: z
        .string()
        .trim()
        .min(1)
        .max(300)
        .nullable()
        .optional(),

      jenisPenyesuaian: z.enum(JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE).optional(),
    })
    .strict()
    .refine(
      (data) =>
        data.produkId !== undefined ||
        data.stokFisik !== undefined ||
        data.keteranganPenyesuaian !== undefined ||
        data.jenisPenyesuaian !== undefined,
      {
        message: "Minimal satu data harus diubah",
      },
    ) satisfies z.ZodType<RequestUpdateStockOpnameDetailType>;
}
