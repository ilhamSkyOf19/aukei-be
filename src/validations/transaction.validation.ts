import z from "zod";
import {
  CreateTransactionForKeranjangType,
  CreateTransactionForRequestType,
  DetailsForCreate,
  UpdateTransactionForRequestType,
} from "../models/transaction.model";
import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { ITransactionDetailType } from "../models/transactionDetail.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";

export class TransactionValidation {
  private static readonly detailsSchema = z
    .object({
      produkId: z.number().int().positive().max(2147483647),
      diskon: z.number().int().max(2147483647),
      hargaJual: z.number().int().max(2147483647),
      quantity: z.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<DetailsForCreate>;

  private static readonly detailsSchemaWithId = z
    .object({
      id: z.number().int().max(2147483647).optional(),
      produkId: z.number().int().positive().max(2147483647),
      diskon: z.number().int().max(2147483647),
      hargaJual: z.number().int().max(2147483647),
      quantity: z.number().int().max(2147483647),
    })
    .strict() satisfies z.ZodType<
    Pick<ITransactionDetailType, "diskon" | "hargaJual" | "quantity"> & {
      id?: number;
      produkId: number;
    }
  >;

  // create
  static readonly CREATE = z
    .object({
      pelangganId: z.number().int().positive().max(2147483647),
      kasirId: z.number().int().positive().max(2147483647),
      metodePembayaran: z.enum(PAYMENT_METHOD_TYPE),
      diBayar: z.number().int().max(2147483647),
      details: z.array(this.detailsSchema).min(1),
    })
    .superRefine((data, ctx) => {
      // check details produk id
      const produkIds = data.details.map((detail) => detail.produkId);
      if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
          code: "custom",
          message: "produk id tidak boleh sama",
          path: ["details"],
        });
      }
    })
    .strict() satisfies z.ZodType<CreateTransactionForRequestType>;

  // create transaction
  static readonly CREATE_FOR_KERANJANG = z
    .object({
      pelangganId: z.number().int().positive().max(2147483647),
      details: z.array(this.detailsSchema).min(1),
    })
    .superRefine((data, ctx) => {
      // check details produk id
      const produkIds = data.details.map((detail) => detail.produkId);
      if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
          code: "custom",
          message: "produk id tidak boleh sama",
          path: ["details"],
        });
      }
    })
    .strict() satisfies z.ZodType<CreateTransactionForKeranjangType>;

  // update
  static readonly UPDATE = z
    .object({
      pelangganId: z.number().int().positive().max(2147483647).optional(),
      metodePembayaran: z.enum(PAYMENT_METHOD_TYPE).optional(),
      details: z.array(this.detailsSchemaWithId).optional(),
    })
    .superRefine((data, ctx) => {
      // check details produk id
      if (data.details && data.details.length > 0) {
        const produkIds = data.details.map((detail) => detail.produkId);
        if (produkIds.length !== new Set(produkIds).size) {
          ctx.addIssue({
            code: "custom",
            message: "produk id tidak boleh sama",
            path: ["details"],
          });
        }
      }
    })
    .strict() satisfies z.ZodType<UpdateTransactionForRequestType>;

  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      status: z.enum(TRANSACTION_STATUS_TYPE).optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: TRANSACTION_STATUS_TYPE;
    }
  >;
}
