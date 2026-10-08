import z from "zod";
import {
  CreateKategoriProdukType,
  UpdateKategoriProdukType,
} from "../models/kategoriProduk.model";

export class KategoriProdukValidations {
  static readonly CREATE = z
    .object({
      nama: z.string().trim().min(1).max(100),
      keterangan: z.string().trim().min(1).max(100).optional(),
    })
    .strict() satisfies z.ZodType<CreateKategoriProdukType>;

  static readonly UPDATE = z
    .object({
      nama: z.string().trim().min(1).max(100).optional(),
      keterangan: z.string().trim().min(1).max(100).optional(),
    })
    .strict() satisfies z.ZodType<UpdateKategoriProdukType>;
}
