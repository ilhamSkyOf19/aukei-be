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
      status: z.enum(STATUS_INVENTORI_TYPE),
    })
    .strict() as z.ZodType<{ id: number; status: STATUS_INVENTORI_TYPE }>;

  // create barang masuk detail
  static readonly CREATE = z
    .object({
      barangMasukId: z.coerce.number().int().positive().max(2147483647),
      produkId: z.coerce.number().int().positive().max(2147483647),
      jumlahBox: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<CreateBarangMasukDetailType>;

  // update barang masuk detail
  static readonly UPDATE = z
    .object({
      produkId: z.coerce.number().int().positive().max(2147483647).optional(),
      jumlahBox: z.coerce.number().int().positive().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<UpdateBarangMasukDetailType>;
}
