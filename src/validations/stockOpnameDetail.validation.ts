import { z } from "zod";

import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import {
  CreateStockOpnameDetailType,
  UpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";

export class StockOpnameDetailValidation {
  // ============================================================
  // PARAMS ID AND STATUS
  // ============================================================

  static readonly PARAMS_ID_AND_STATUS = z
    .object({
      id: z.coerce.number().int().positive(),

      status: z.enum(["draft", "pending", "rejected", "approved"]),
    })
    .strict() as z.ZodType<{
    id: number;
    status: Lowercase<STATUS_STOCK_OPNAME_TYPE>;
  }>;

  // ============================================================
  // CREATE STOCK OPNAME DETAIL
  // ============================================================

  static readonly CREATE = z
    .object({
      stockOpnameId: z.number().int().positive().max(2147483647),

      produkId: z.number().int().positive().max(2147483647),

      // Stok fisik boleh 0.
      stokFisik: z.number().int().min(0).max(2147483647),
    })
    .strict() satisfies z.ZodType<CreateStockOpnameDetailType>;

  // ============================================================
  // UPDATE STOCK OPNAME DETAIL
  // ============================================================

  static readonly UPDATE = z
    .object({
      produkId: z.number().int().positive().max(2147483647).optional(),

      // Stok fisik boleh menjadi 0.
      stokFisik: z.number().int().min(0).max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<UpdateStockOpnameDetailType>;
}
