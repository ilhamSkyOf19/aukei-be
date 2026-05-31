import z from "zod";
import { CreateProdukType, UpdateProdukType } from "../models/produk.model";

export class ProdukValidation {
  private static stringSchema(min: number = 1, max: number = 100) {
    return z.string().trim().min(min).max(max);
  }

  private static numberSchema() {
    return z.coerce.number().int().min(0);
  }

  static readonly CREATE = z
    .object({
      kategoriId: z.coerce.number().int().positive().max(2147483647),

      nama: this.stringSchema(3, 150),

      kode: this.stringSchema(3, 50),

      hargaBeli: this.numberSchema(),

      hargaJual: this.numberSchema(),

      stok: this.numberSchema(),

      isiPerBox: z.coerce.number().int().positive(),

      stokMinimum: this.numberSchema(),
    })
    .strict() satisfies z.ZodType<CreateProdukType>;

  static readonly UPDATE = z
    .object({
      kategoriId: z.coerce.number().int().positive().optional(),

      nama: this.stringSchema(3, 150).optional(),

      kode: this.stringSchema(3, 50).optional(),

      hargaBeli: this.numberSchema().optional(),

      hargaJual: this.numberSchema().optional(),

      stok: this.numberSchema().optional(),

      isiPerBox: z.coerce.number().int().positive().optional(),

      stokMinimum: this.numberSchema().optional(),
    })
    .strict() satisfies z.ZodType<UpdateProdukType>;

  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive(),
    })
    .strict() as z.ZodType<{ id: number }>;
}
