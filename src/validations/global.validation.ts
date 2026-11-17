import z from "zod";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { DiskonType } from "../models/invoice.model";

export class GlobalValidation {
  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),
    })
    .strict() satisfies z.ZodType<PaginationType>;

  static readonly QUERY_NON_SEARCH = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      sort: z.enum(SORT_ORDER).optional(),
    })
    .strict() satisfies z.ZodType<
    Pick<PaginationType, "limit" | "page" | "sort">
  >;

  static readonly QUERY_SEARCH_AND_PAGE = z
    .object({
      page: z.coerce.number().optional(),

      search: z.string().trim().optional(),
    })
    .strict() satisfies z.ZodType<Pick<PaginationType, "limit" | "search">>;

  static readonly QUERY_WITH_RANGE_DATE = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      startDate?: string;
      endDate?: string;
    }
  >;

  static readonly QUERY_WITH_RANGE_DATE_KATEGORI = z
    .object({
      page: z.coerce.number().int().positive().max(2147483647).optional(),

      limit: z.coerce.number().int().positive().max(2147483647).optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      kategori: z.coerce.number().int().positive().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      kategori?: number;
      startDate?: string;
      endDate?: string;
    }
  >;

  // params id
  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number }>;

  static readonly PARAMS_KATEGORI_ID_AND_SHADOW_ID = z
    .object({
      kategoriId: z.coerce.number().int().positive().max(2147483647),
      shadowId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ kategoriId: number; shadowId: number }>;

  static readonly PARAMS_ID_AND_SHADOW_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
      shadowId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number; shadowId: number }>;

  // params transaction id & shadow id
  static readonly PARAMS_TRANSACTION_ID_AND_SHADOW_ID = z
    .object({
      transactionId: z.coerce.number().int().positive().max(2147483647),
      shadowId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ transactionId: number; shadowId: number }>;

  // params id
  static readonly PARAMS_ID_WITH_PELANGGAN_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
      pelangganId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number; pelangganId: number }>;

  // params pelanggan id
  static readonly PARAMS_PELANGGAN_ID = z
    .object({
      pelangganId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ pelangganId: number }>;

  static readonly PARAMS_PELANGGAN_ID_AND_SHADOW_ID = z
    .object({
      pelangganId: z.coerce.number().int().positive().max(2147483647),
      shadowId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ pelangganId: number; shadowId: number }>;

  // params keranjnag id
  static readonly PARAMS_KERANJANG_ID = z
    .object({
      keranjangId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ keranjangId: number }>;

  // params ids
  static readonly PARAMS_IDS = z
    .object({
      ids: z.array(z.coerce.number().int().positive().max(2147483647)).min(1),
    })
    .strict() satisfies z.ZodType<{ ids: number[] }>;

  static readonly QUERY_KATEGORI = z
    .object({
      kategori: z.coerce.number().int().positive().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<{ kategori?: number }>;

  static readonly QUERY_ONLY_RANGE_DATE = z
    .object({
      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),
    })
    .strict() satisfies z.ZodType<{
    startDate?: string;
    endDate?: string;
  }>;

  static readonly QUERY_DISKON_TYPE = z
    .object({
      diskonType: z.enum(["PERSEN", "RUPIAH"]).optional(),
    })
    .strict() satisfies z.ZodType<{ diskonType?: DiskonType }>;
}
