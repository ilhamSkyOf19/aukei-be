import { z } from "zod";
import {
  CreateBarangKeluarDetailType,
  UpdateBarangKeluarDetailType,
} from "../models/barangKeluarDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangKeluarDetailValidation {
  static readonly PARAMS_ID_AND_STATUS = z
    .object({
      id: z.coerce.number().int().positive(),
      status: z.enum(STATUS_INVENTORI_TYPE),
    })
    .strict() as z.ZodType<{ id: number; status: STATUS_INVENTORI_TYPE }>;

  // create barang Keluar detail
  static readonly CREATE = z
    .object({
      barangKeluarId: z.number().int().positive().max(2147483647),
      produkId: z.number().int().positive().max(2147483647),
      jumlahStok: z.number().int().positive().max(2147483647),
      hargaModalSatuan: z.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<CreateBarangKeluarDetailType>;

  // update barang Keluar detail
  static readonly UPDATE = z
    .object({
      produkId: z.number().int().positive().max(2147483647).optional(),
      jumlahStok: z.number().int().positive().max(2147483647).optional(),
      hargaModalSatuan: z.number().int().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<UpdateBarangKeluarDetailType>;
}
