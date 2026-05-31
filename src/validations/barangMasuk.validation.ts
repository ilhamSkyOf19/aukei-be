import { z } from "zod";
import {
  CreateBarangMasukForRequestType,
  UpdateBarangMasukForRequestType,
} from "../models/barangMasuk.model";
import { CreateBarangMasukDetailType } from "../models/barangMasukDetail.model";

export class BarangMasukValidation {
  // schema produk
  private static readonly produkSchema = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
      jumlahBox: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number; jumlahBox: number }>;

  static readonly CREATE = z
    .object({
      tanggalMasuk: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "start_date harus berupa tanggal valid",
        }),

      keterangan: z.string().trim().max(300).optional(),
    })
    .strict() satisfies z.ZodType<CreateBarangMasukForRequestType>;

  // update
  static readonly UPDATE = z
    .object({
      tanggalMasuk: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "start_date harus berupa tanggal valid",
        })
        .optional(),

      keterangan: z.string().trim().max(300).optional(),
    })
    .strict() satisfies z.ZodType<UpdateBarangMasukForRequestType>;

  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive(),
    })
    .strict() as z.ZodType<{ id: number }>;

  // create barang masuk detail
  static readonly CREATE_BARANG_MASUK_DETAIL = z
    .object({
      barangMasukId: z.coerce.number().int().positive().max(2147483647),
      produks: z.array(this.produkSchema),
    })
    .strict() satisfies z.ZodType<CreateBarangMasukDetailType>;
}
