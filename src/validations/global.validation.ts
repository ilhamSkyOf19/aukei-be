import z from "zod";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

export class GlobalValidation {
  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),
    })
    .strict() satisfies z.ZodType<PaginationType>;

  // params id
  static readonly PARAMS_ID = z
    .object({
      id: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ id: number }>;

  // params ids
  static readonly PARAMS_IDS = z
    .object({
      ids: z.array(z.coerce.number().int().positive().max(2147483647)).min(1),
    })
    .strict() satisfies z.ZodType<{ ids: number[] }>;
}
