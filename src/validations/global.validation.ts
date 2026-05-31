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
}
