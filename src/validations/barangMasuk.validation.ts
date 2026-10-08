import { z } from "zod";
import {
  CreateBarangMasukForRequestType,
  UpdateBarangMasukForRequestType,
} from "../models/barangMasuk.model";

export class BarangMasukValidation {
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
}
