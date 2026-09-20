import z from "zod";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

export class StatistikValidations {
  static readonly QUERY_STATISTIK_TOP_PRODUK = z
    .object({
      page: z.coerce.number().int().positive().max(2147483647).optional(),

      limit: z.coerce.number().int().positive().max(2147483647).optional(),

      search: z.string().trim().optional(),

      sortQty: z.enum(SORT_ORDER).optional(),

      sortOmzet: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      kategori: z.coerce.number().int().positive().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<
    Pick<PaginationType, "page" | "limit" | "search"> & {
      sortQty?: "desc" | "asc";
      sortOmzet?: "desc" | "asc";
      kategori?: number;
      startDate?: string;
      endDate?: string;
    }
  >;

  static readonly QUERY_STATISTIK_PENJUALAN_PRODUK = z
    .object({
      sortQty: z.enum(SORT_ORDER).optional(),

      sortOmzet: z.enum(SORT_ORDER).optional(),

      sortLaba: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),
    })
    .strict() satisfies z.ZodType<{
    sortQty?: "desc" | "asc";
    sortOmzet?: "desc" | "asc";
    sortLaba?: "desc" | "asc";
    startDate?: string;
    endDate?: string;
  }>;

  static readonly QUERY_STATISTIK_TOP_PELANGGAN = z
    .object({
      page: z.coerce.number().int().positive().max(2147483647).optional(),

      limit: z.coerce.number().int().positive().max(2147483647).optional(),

      search: z.string().trim().optional(),

      sortTotalTransaksi: z.enum(SORT_ORDER).optional(),

      sortTotalNilaiTransaksi: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),
    })
    .strict() satisfies z.ZodType<
    Pick<PaginationType, "page" | "limit" | "search"> & {
      sortTotalTransaksi?: "desc" | "asc";
      sortTotalNilaiTransaksi?: "desc" | "asc";
      kategori?: number;
      startDate?: string;
      endDate?: string;
    }
  >;

  static readonly QUERY_STATISTIK_STOK_MODAL_KATEGORI = z
    .object({
      kategori: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{
    kategori: number;
  }>;
}
