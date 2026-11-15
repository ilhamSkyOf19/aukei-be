import z from "zod";
import {
  RequestCreateTransactionType,
  RequestCreateTransactionDetailType,
  RequestUpdateTransactionDetailType,
  RequestUpdateUangMukaBookingType,
} from "../models/transaction.model";
import {
  INSTALLMENT_STATUS_TYPE,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { RequestCreateTempoInstallmentType } from "../models/tempoInstallment.model";

export class TransactionValidation {
  private static readonly detailsSchema = z
    .object({
      produkId: z.number().int().positive().max(2147483647),
      diskon: z.number().int().max(2147483647),
      hargaJual: z.number().int().max(2147483647),
      quantity: z.number().int().max(2147483647),
      quantityDelivered: z.number().int().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<RequestCreateTransactionDetailType>;

  // schema installments
  static readonly installmentsSchema = z
    .object({
      cicilanKe: z.number().int().max(2147483647),
      jatuhTempo: z
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
          message: "jatuh tempo harus berupa tanggal valid",
        }),
      nominal: z.number().int().max(2147483647),
      status: z.enum(INSTALLMENT_STATUS_TYPE),
    })
    .strict() satisfies z.ZodType<RequestCreateTempoInstallmentType>;

  // create
  static readonly CREATE = z
    .object({
      id: z.number().int().max(2147483647).optional(),
      pelangganId: z.number().int().positive().max(2147483647),
      kasirId: z.number().int().positive().max(2147483647),
      metodePembayaran: z.enum(PAYMENT_METHOD_TYPE),
      status: z
        .enum([
          TRANSACTION_STATUS_TYPE.BOOKING,
          TRANSACTION_STATUS_TYPE.COMPLETED,
        ])
        .optional(),
      diBayar: z.number().int().max(2147483647),
      kembalian: z.number().int().max(2147483647),
      details: z.array(this.detailsSchema).min(1),
      metodePembayaranUangDp: z
        .enum([
          PAYMENT_METHOD_TYPE.CASH,
          PAYMENT_METHOD_TYPE.TRANSFER,
          PAYMENT_METHOD_TYPE.QRIS,
        ])
        .optional(),
    })
    .superRefine((data, ctx) => {
      const { details, metodePembayaran, status } = data;

      const isBooking = status === TRANSACTION_STATUS_TYPE.BOOKING;
      const isTempo = metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO;

      // ==========================
      // Detail Produk
      // ==========================

      const produkIds = details.map((item) => item.produkId);

      if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
          code: "custom",
          message: "Produk tidak boleh duplikat",
          path: ["details"],
        });
      }

      // ==========================
      // Booking
      // ==========================

      if (!isBooking) {
        const hasQuantityDelivered = details.some(
          (item) => (item.quantityDelivered ?? 0) > 0,
        );

        if (hasQuantityDelivered) {
          ctx.addIssue({
            code: "custom",
            message: "Quantity delivered tidak boleh diisi",
            path: ["details"],
          });
        }
      }
    })
    .strict() satisfies z.ZodType<RequestCreateTransactionType>;

  static readonly QUERY = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "tempo", "qris"])
        .refine((val) => val === val.toLowerCase(), {
          message: "metodePembayaran harus lowercase",
        })
        .optional(),

      statusTempo: z
        .enum(["unpaid", "paid", "overdue", "partial"])
        .refine((val) => val === val.toLowerCase(), {
          message: "statusTempo harus lowercase",
        })
        .optional(),

      statusTransaction: z
        .enum(["booking", "completed"])
        .refine((val) => val === val.toLowerCase(), {
          message: "statusTempo harus lowercase",
        })
        .optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
      statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
      statusTransaction?: Lowercase<Exclude<TRANSACTION_STATUS_TYPE, "CART">>;
    }
  >;

  static readonly QUERY_COMPLETED = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "qris", "tempo"])
        .refine((val) => val === val.toLowerCase(), {
          message: "metodePembayaran harus lowercase",
        })
        .optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    }
  >;

  static readonly QUERY_WITH_STATUS_TRANSACTION = z
    .object({
      page: z.coerce.number().optional(),

      limit: z.coerce.number().optional(),

      search: z.string().trim().optional(),

      sort: z.enum(SORT_ORDER).optional(),

      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "tempo", "qris"])
        .refine((val) => val === val.toLowerCase(), {
          message: "metodePembayaran harus lowercase",
        })
        .optional(),

      status: z
        .enum(["cart", "booking", "completed", "cancelled"])
        .refine((val) => val === val.toLowerCase(), {
          message: "status harus lowercase",
        })
        .optional(),
    })
    .strict() satisfies z.ZodType<
    PaginationType & {
      startDate?: string;
      endDate?: string;
      metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
      status?: Lowercase<TRANSACTION_STATUS_TYPE>;
    }
  >;

  // query ringkasan
  static readonly QUERY_RINGKASAN = z
    .object({
      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),

      metodePembayaran: z
        .enum(["cash", "transfer", "tempo", "qris"])
        .optional(),

      statusTempo: z.enum(["unpaid", "paid", "overdue", "partial"]).optional(),
    })
    .strict() satisfies z.ZodType<{
    startDate?: string;
    endDate?: string;
    metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
    statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
  }>;

  static readonly QUERY_STATISTIK = z
    .object({
      startDate: z.iso.date().optional(),

      endDate: z.iso.date().optional(),
    })
    .strict() satisfies z.ZodType<{
    startDate?: string;
    endDate?: string;
  }>;

  // query transaction id
  static readonly QUERY_TRANSACTION_ID = z
    .object({
      transactionId: z.coerce
        .number()
        .int()
        .positive()
        .max(2147483647)
        .optional(),
    })
    .strict() satisfies z.ZodType<{
    transactionId?: number;
  }>;

  static readonly PILIH_PELANGGAN = z
    .object({
      pelangganId: z.number().int().positive().max(2147483647),
      transactionId: z.number().int().max(2147483647).optional(),
    })
    .strict() satisfies z.ZodType<{
    pelangganId: number;
    transactionId?: number;
  }>;

  static readonly CREATE_FAST_PELANGGAN = z
    .object({
      pelangganId: z.number().int().max(2147483647),
      transactionId: z.number().int().max(2147483647),
      nama: z.string().trim(),
    })
    .strict() satisfies z.ZodType<{
    pelangganId: number;
    transactionId: number;
    nama: string;
  }>;

  // update pilih pelanggan
  static readonly UPDATE_PILIH_PELANGGAN = z
    .object({
      pelangganId: z.number().int().positive().max(2147483647),
    })
    .strict();

  static readonly UPDATE_PEMBAYARAN = z
    .object({
      nominal: z.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ nominal: number }>;

  // tambah produk detail
  static readonly TAMBAH_PRODUK_DETAIL = z
    .object({
      detail: this.detailsSchema.omit({
        quantityDelivered: true,
      }),
      fromUpdateBooking: z.boolean().optional(),
    })
    .strict() satisfies z.ZodType<{
    detail: RequestCreateTransactionDetailType;
    fromUpdateBooking?: boolean;
  }>;

  // update produk detail
  static readonly UPDATE_PRODUK_DETAIL = z
    .object({
      hargaJual: z.number().int().min(0).max(2147483647).optional(),

      diskon: z.number().int().min(0).max(2147483647).optional(),

      qty: z.number().int().positive().max(2147483647).optional(),
    })
    .strict()
    .refine(
      (data) =>
        data.hargaJual !== undefined ||
        data.diskon !== undefined ||
        data.qty !== undefined,
      {
        message: "Minimal satu data harus diisi",
      },
    ) satisfies z.ZodType<RequestUpdateTransactionDetailType>;

  // params detail id
  static readonly PARAMS_DETAIL_ID = z
    .object({
      detailId: z.coerce.number().int().positive().max(2147483647),
    })
    .strict() satisfies z.ZodType<{ detailId: number }>;

  // metode pembayaran
  static readonly UPDATE_METODE_PEMBAYARAN = z
    .object({
      metodePembayaran: z.enum(PAYMENT_METHOD_TYPE),
    })
    .strict() satisfies z.ZodType<{ metodePembayaran: PAYMENT_METHOD_TYPE }>;

  static readonly UPDATE_ONGKIR = z
    .object({
      ongkir: z.number().nonnegative(),
    })
    .strict() satisfies z.ZodType<{ ongkir: number }>;

  static readonly UPDATE_UANG_MUKA_BOOKING = z
    .object({
      uangMuka: z.number().nonnegative(),
      metodePembayaran: z.enum([
        PAYMENT_METHOD_TYPE.TRANSFER,
        PAYMENT_METHOD_TYPE.CASH,
        PAYMENT_METHOD_TYPE.QRIS,
      ]),
    })
    .strict() satisfies z.ZodType<RequestUpdateUangMukaBookingType>;
}
