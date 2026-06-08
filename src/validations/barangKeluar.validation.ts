import { z } from "zod";
import {
  CreateBarangKeluarForRequestType,
  UpdateBarangKeluarForRequestType,
} from "../models/barangKeluar.model";
import { CreateBarangKeluarDetailType } from "../models/barangKeluarDetail.model";

export class BarangKeluarValidation {
  static readonly CREATE = z
    .object({
      tanggalKeluar: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "start_date harus berupa tanggal valid",
        }),

      keterangan: z.string().trim().max(300).optional(),
      jenisKeluarId: z.number().int().positive().max(2147483647),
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
      jenisKeluarId: z.number().int().positive().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<UpdateBarangKeluarForRequestType>;
}
