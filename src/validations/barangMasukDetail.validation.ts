import { z } from "zod";
import {
  CreateBarangMasukDetailType,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangMasukDetailValidation {
  static readonly PARAMS_ID_AND_STATUS = z
    .object({
      id: z.coerce.number().int().positive(),
      status: z.enum(["draft", "posted", "rejected"]),
    })
    .strict() as z.ZodType<{
    id: number;
    status: Lowercase<STATUS_INVENTORI_TYPE>;
  }>;

  // create barang masuk detail
  static readonly CREATE = z
    .object({
      barangMasukId: z.number().int().positive().max(2147483647),
      jumlahBox: z.number().int().positive().max(2147483647),
      hargaBeli: z.number().int().positive().max(2147483647).optional(),
      produkId: z.array(z.number().int().positive().max(2147483647)).min(1),
    })
    .strict() satisfies z.ZodType<CreateBarangMasukDetailType>;

  // update barang masuk detail
  static readonly UPDATE = z
    .object({
      produkId: z.number().int().positive().max(2147483647).optional(),
      hargaBeli: z.number().int().positive().max(2147483647).optional(),
      jumlahBox: z.number().int().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<UpdateBarangMasukDetailType>;
}
