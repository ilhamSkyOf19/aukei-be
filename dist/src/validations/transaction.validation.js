"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionValidation = void 0;
const zod_1 = __importDefault(require("zod"));
const constant_types_1 = require("../types/constant.types");
const pagination_model_1 = require("../models/pagination.model");
class TransactionValidation {
}
exports.TransactionValidation = TransactionValidation;
_a = TransactionValidation;
TransactionValidation.detailsSchema = zod_1.default
    .object({
    produkId: zod_1.default.number().int().positive().max(2147483647),
    diskon: zod_1.default.number().int().max(2147483647),
    hargaJual: zod_1.default.number().int().max(2147483647),
    quantity: zod_1.default.number().int().max(2147483647),
    quantityDelivered: zod_1.default.number().int().max(2147483647).optional(),
})
    .strict();
// schema installments
TransactionValidation.installmentsSchema = zod_1.default
    .object({
    cicilanKe: zod_1.default.number().int().max(2147483647),
    jatuhTempo: zod_1.default
        .string()
        .transform((val) => new Date(val))
        .refine((date) => !isNaN(date.getTime()), {
        message: "jatuh tempo harus berupa tanggal valid",
    }),
    nominal: zod_1.default.number().int().max(2147483647),
    status: zod_1.default.enum(constant_types_1.INSTALLMENT_STATUS_TYPE),
})
    .strict();
// tempo schema
TransactionValidation.tempoSchema = zod_1.default
    .object({
    uangMuka: zod_1.default.number().int().max(2147483647).optional(),
    periode: zod_1.default.number().int().max(2147483647),
    jumlahCicilan: zod_1.default.number().int().max(2147483647),
    installments: zod_1.default.array(_a.installmentsSchema).min(1).optional(),
})
    .strict();
// create
TransactionValidation.CREATE = zod_1.default
    .object({
    id: zod_1.default.number().int().max(2147483647).optional(),
    pelangganId: zod_1.default.number().int().positive().max(2147483647),
    kasirId: zod_1.default.number().int().positive().max(2147483647),
    metodePembayaran: zod_1.default.enum(constant_types_1.PAYMENT_METHOD_TYPE),
    status: zod_1.default
        .enum([
        constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
        constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
    ])
        .optional(),
    diBayar: zod_1.default.number().int().max(2147483647),
    kembalian: zod_1.default.number().int().max(2147483647),
    details: zod_1.default.array(_a.detailsSchema).min(1),
    metodePembayaranUangDp: zod_1.default
        .enum([
        constant_types_1.PAYMENT_METHOD_TYPE.CASH,
        constant_types_1.PAYMENT_METHOD_TYPE.TRANSFER,
        constant_types_1.PAYMENT_METHOD_TYPE.QRIS,
    ])
        .optional(),
    tempo: _a.tempoSchema.optional(),
})
    .superRefine((data, ctx) => {
    const { details, metodePembayaran, status, tempo } = data;
    const isBooking = status === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING;
    const isTempo = metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO;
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
    // Tempo
    // ==========================
    if (isTempo) {
        if (!tempo) {
            ctx.addIssue({
                code: "custom",
                message: "Tempo harus diisi",
                path: ["tempo"],
            });
            return;
        }
        const hasDirectPayment = data.diBayar > 0;
        const hasDownPayment = (tempo.uangMuka ?? 0) > 0;
        const hasPaymentMethod = data.metodePembayaranUangDp !== undefined;
        if ((isBooking || hasDirectPayment || hasDownPayment) &&
            !hasPaymentMethod) {
            ctx.addIssue({
                code: "custom",
                message: "Metode pembayaran uang DP harus diisi",
                path: ["metodePembayaranUangDp"],
            });
        }
        if (!isBooking && !tempo.installments) {
            ctx.addIssue({
                code: "custom",
                message: "Installments harus diisi",
                path: ["tempo", "installments"],
            });
        }
    }
    // ==========================
    // Booking
    // ==========================
    if (!isBooking) {
        const hasQuantityDelivered = details.some((item) => (item.quantityDelivered ?? 0) > 0);
        if (hasQuantityDelivered) {
            ctx.addIssue({
                code: "custom",
                message: "Quantity delivered tidak boleh diisi",
                path: ["details"],
            });
        }
    }
})
    .strict();
TransactionValidation.QUERY = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
    metodePembayaran: zod_1.default
        .enum(["cash", "transfer", "tempo", "qris"])
        .refine((val) => val === val.toLowerCase(), {
        message: "metodePembayaran harus lowercase",
    })
        .optional(),
    statusTempo: zod_1.default
        .enum(["unpaid", "paid", "overdue", "partial"])
        .refine((val) => val === val.toLowerCase(), {
        message: "statusTempo harus lowercase",
    })
        .optional(),
    statusTransaction: zod_1.default
        .enum(["booking", "completed"])
        .refine((val) => val === val.toLowerCase(), {
        message: "statusTempo harus lowercase",
    })
        .optional(),
})
    .strict();
TransactionValidation.QUERY_COMPLETED = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
    metodePembayaran: zod_1.default
        .enum(["cash", "transfer", "qris", "tempo"])
        .refine((val) => val === val.toLowerCase(), {
        message: "metodePembayaran harus lowercase",
    })
        .optional(),
})
    .strict();
TransactionValidation.QUERY_WITH_STATUS_TRANSACTION = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
    metodePembayaran: zod_1.default
        .enum(["cash", "transfer", "tempo", "qris"])
        .refine((val) => val === val.toLowerCase(), {
        message: "metodePembayaran harus lowercase",
    })
        .optional(),
    status: zod_1.default
        .enum(["cart", "booking", "completed", "cancelled"])
        .refine((val) => val === val.toLowerCase(), {
        message: "status harus lowercase",
    })
        .optional(),
})
    .strict();
// query ringkasan
TransactionValidation.QUERY_RINGKASAN = zod_1.default
    .object({
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
    metodePembayaran: zod_1.default
        .enum(["cash", "transfer", "tempo", "qris"])
        .optional(),
    statusTempo: zod_1.default.enum(["unpaid", "paid", "overdue", "partial"]).optional(),
})
    .strict();
TransactionValidation.QUERY_STATISTIK = zod_1.default
    .object({
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
})
    .strict();
// query transaction id
TransactionValidation.QUERY_TRANSACTION_ID = zod_1.default
    .object({
    transactionId: zod_1.default.coerce
        .number()
        .int()
        .positive()
        .max(2147483647)
        .optional(),
})
    .strict();
