import z from "zod";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { TEMPO_STATUS_TYPE } from "../types/constant.types";

export class TempoValidations {
  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      status: z.enum(["unpaid", "paid", "overdue", "partial"]).optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & { status?: Lowercase<TEMPO_STATUS_TYPE> }
  >;

  static readonly QUERY_SHORT = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      status: z.enum(["unpaid", "paid"]).optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      status?: Lowercase<Exclude<TEMPO_STATUS_TYPE, "PARTIAL" | "OVERDUE">>;
    }
  >;
}
