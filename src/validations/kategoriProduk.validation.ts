import z from "zod";
import {
  RequestCreateKategoriProdukType,
  RequestUpdateKategoriProdukType,
} from "../models/kategoriProduk.model";

export class KategoriProdukValidations {
  static readonly CREATE = z
    .object({
      nama: z.string().trim().min(1).max(100),
      keterangan: z.string().trim().min(1).max(100).optional(),
    })
    .strict() satisfies z.ZodType<RequestCreateKategoriProdukType>;

  static readonly UPDATE = z
    .object({
      nama: z.string().trim().min(1).max(100).optional(),
      keterangan: z.string().trim().min(1).max(100).optional(),
    })
    .strict() satisfies z.ZodType<RequestUpdateKategoriProdukType>;
}
