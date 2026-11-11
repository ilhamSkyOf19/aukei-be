import z from "zod";
import {
  RequestCreateProdukType,
  RequestUpdateProdukType,
  RequestUpdateStatusProdukType,
} from "../models/produk.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

export class ProdukValidation {
  private static stringSchema(min: number = 1, max: number = 100) {
    return z.string().trim().min(min).max(max);
  }

  private static numberSchema() {
    return z.coerce.number().int().min(0).max(2147483647);
  }

  static readonly CREATE = z
    .object({
      kategoriId: z.coerce.number().int().positive().max(2147483647),

      nama: this.stringSchema(1, 150),

      kode: this.stringSchema(1, 50).optional(),

      hargaBeli: this.numberSchema(),

      hargaJual: this.numberSchema(),

      isiPerBox: z.coerce.number().int().positive(),

      stokMinimum: this.numberSchema(),
    })
    .strict() satisfies z.ZodType<RequestCreateProdukType>;

  static readonly UPDATE = z
    .object({
      kategoriId: z.coerce.number().int().positive().optional(),

      nama: this.stringSchema(1, 150).optional(),

      kode: this.stringSchema(0, 50).optional(),

      hargaBeli: this.numberSchema().optional(),

      hargaJual: this.numberSchema().optional(),

      hargaModalRataRata: this.numberSchema().optional(),

      isiPerBox: z.coerce.number().int().positive().optional(),

      stokMinimum: this.numberSchema().optional(),
    })
    .strict() satisfies z.ZodType<RequestUpdateProdukType>;

  static readonly QUERY_WITH_KATEGORI = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      kategori: z.coerce.number().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<PaginationType & { kategori?: number }>;

  // query kategori id
  static readonly QUERY_KATEGORI_ID = z
    .object({
      kategori: z.coerce.number().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<{ kategori?: number }>;

  // update sttaus
  static readonly UPDATE_STATUS = z
    .object({
      status: z.boolean(),
    })
    .strict() satisfies z.ZodType<RequestUpdateStatusProdukType>;

  // query search
  static readonly QUERY_SEARCH_AND_KATEGORI = z
    .object({
      search: z.string(),
      kategori: z.coerce.number().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<{ search: string; kategori?: number }>;

  // query for kasir
  static readonly QUERY_FOR_KASIR = z
    .object({
      pelangganId: z.coerce.number().int().optional(),

      page: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      kategori: z.coerce.number().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<{
    pelangganId?: number;
    page?: number;
    search?: string;
    kategori?: number;
  }>;

  // update harga jual
  static readonly UPDATE_HARGA_JUAL = z
    .object({
      hargaJual: this.numberSchema(),
    })
    .strict() satisfies z.ZodType<{ hargaJual: number }>;
}
