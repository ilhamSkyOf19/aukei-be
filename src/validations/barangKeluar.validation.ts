import { z } from "zod";
import {
  CreateBarangKeluarForRequestType,
  UpdateBarangKeluarForRequestType,
} from "../models/barangKeluar.model";
import { CreateBarangKeluarDetailType } from "../models/barangKeluarDetail.model";

export class BarangKeluarValidation {
  // schema produk
  private static readonly produkSchema = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
      jumlahStok: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number; jumlahStok: number }>;

  static readonly CREATE = z
    .object({
      tanggalKeluar: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "start_date harus berupa tanggal valid",
        }),

      keterangan: z.string().trim().max(300).optional(),
      jenisKeluarId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<CreateBarangKeluarForRequestType>;

  // update
  static readonly UPDATE = z
    .object({
      tanggalKeluar: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "start_date harus berupa tanggal valid",
        })
        .optional(),

      keterangan: z.string().trim().max(300).optional(),
      jenisKeluarId: z.coerce
        .number()
        .int()
        .positive()
        .max(2147483647)
        .optional(),
    })
    .strict() satisfies z.ZodType<UpdateBarangKeluarForRequestType>;

  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive(),
    })
    .strict() as z.ZodType<{ id: number }>;

  // create barang Keluar detail
  static readonly CREATE_BARANG_KELUAR_DETAIL = z
    .object({
      barangKeluarId: z.coerce.number().int().positive().max(2147483647),
      produks: z.array(this.produkSchema),
    })
    .strict() satisfies z.ZodType<CreateBarangKeluarDetailType>;
}
