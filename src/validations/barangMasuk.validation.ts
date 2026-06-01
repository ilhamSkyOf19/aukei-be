import { number, z } from "zod";
import {
  CreateBarangMasukForRequestType,
  // PostedType,
  UpdateBarangMasukForRequestType,
} from "../models/barangMasuk.model";
import { CreateBarangMasukDetailType } from "../models/barangMasukDetail.model";
import { STATUS_BARANG_MASUK_TYPE } from "../types/constant.types";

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

  // posted
  // static readonly POSTED = z
  //   .object({
  //     barangMasukId: z.coerce.number().int().positive(),
  //     barangMasukDetailIds: z.array(number().int().positive().max(2147483647)),
  //   })
  //   .strict() satisfies z.ZodType<PostedType>;
}
