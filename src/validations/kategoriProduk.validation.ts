import z from "zod";
import {
  CreateKategoriProdukType,
  UpdateKategoriProdukType,
} from "../models/kategoriProduk.model";

export class KategoriProdukValidations {
  // only char schema
  private static onlyCharSchema(min: number = 1, max: number = 100) {
    return z
      .string()
      .trim()
      .min(min)
      .max(max)
      .regex(/^[A-Za-z0-9\s.,&()-]+$/);
  }

  // string schema
  private static stringSchema(min: number = 1, max: number = 100) {
    return z.string().trim().min(min).max(max);
  }

  // create
  static readonly CREATE = z
    .object({
      nama: this.onlyCharSchema(3, 100),
      keterangan: this.stringSchema(1, 100).optional(),
    })
    .strict() satisfies z.ZodType<CreateKategoriProdukType>;

  // update
  static readonly UPDATE = z
    .object({
      nama: this.onlyCharSchema(3, 100).optional(),
      keterangan: this.stringSchema(1, 100).optional(),
    })
    .strict() satisfies z.ZodType<UpdateKategoriProdukType>;

  // params id
  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() as z.ZodType<{ id: number }>;
}
