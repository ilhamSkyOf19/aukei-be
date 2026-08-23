"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReturnValidations = void 0;
const zod_1 = __importDefault(require("zod"));
const constant_types_1 = require("../types/constant.types");
const pagination_model_1 = require("../models/pagination.model");
class ReturnValidations {
}
exports.ReturnValidations = ReturnValidations;
ReturnValidations.CREATE = zod_1.default
    .object({
    transactionId: zod_1.default.number("transactionId wajib diisi").int().positive(),
    keterangan: zod_1.default.string().trim().max(300).optional(),
    customTotalRefund: zod_1.default
        .number("customTotalRefund wajib diisi")
        .min(0)
        .optional(),
    details: zod_1.default
        .array(zod_1.default
        .object({
        transactionDetailId: zod_1.default
            .number("transactionDetailId wajib diisi")
            .int()
            .positive(),
        quantityGood: zod_1.default.number("quantityGood wajib diisi").int().min(0),
        quantityDamaged: zod_1.default
            .number("quantityDamaged wajib diisi")
            .int()
            .min(0),
    })
        .strict()
        .superRefine((value, ctx) => {
        if (value.quantityGood + value.quantityDamaged <= 0) {
            ctx.addIssue({
                code: zod_1.default.ZodIssueCode.custom,
                path: ["quantityGood"],
                message: "Jumlah return harus lebih dari 0 (quantityGood + quantityDamaged).",
            });
        }
    }))
        .min(1, "Minimal harus terdapat 1 detail return."),
})
    .strict()
    .superRefine((data, ctx) => {
    const ids = new Set();
    data.details.forEach((detail, index) => {
        if (ids.has(detail.transactionDetailId)) {
            ctx.addIssue({
                code: "custom",
                path: ["details", index, "transactionDetailId"],
                message: "transactionDetailId tidak boleh duplikat.",
            });
        }
        ids.add(detail.transactionDetailId);
    });
});
ReturnValidations.VERIFIKASI = zod_1.default
    .object({
    kodeReferensi: zod_1.default
        .string()
        .trim()
        .min(1, "Kode referensi wajib diisi.")
        .max(50, "Kode referensi maksimal 50 karakter.")
        .startsWith("AU-RT", {
        message: "Kode referensi harus diawali dengan 'AU-RT'.",
    })
        .regex(/^AU-RT-\d{8}-\d{4}$/, "Format kode referensi tidak valid. Contoh: AU-RT-20260805-0001."),
    status: zod_1.default.enum([
        constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
        constant_types_1.STATUS_INVENTORI_TYPE.REJECTED,
    ]),
    keterangan: zod_1.default.string().trim().max(300).optional(),
})
    .superRefine((data, ctx) => {
    const hasKeterangan = data.keterangan !== null && data.keterangan !== undefined;
    // check status and keterangan
    if (data.status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED && !hasKeterangan) {
        return ctx.addIssue({
            code: "custom",
            message: "Keterangan harap diisi jika status rejected",
        });
    }
})
    .strict();
ReturnValidations.PENGAJUAN = zod_1.default
    .object({
    id: zod_1.default.number().int().max(2147483647),
    keterangan: zod_1.default.string().min(1).max(300).optional(),
})
    .strict();
ReturnValidations.KODE_REFERENSI = zod_1.default
    .object({
    kodeReferensi: zod_1.default
        .string()
        .trim()
        .min(1, "Kode referensi wajib diisi.")
        .max(50, "Kode referensi maksimal 50 karakter.")
        .startsWith("AU-RT", {
        message: "Kode referensi harus diawali dengan 'AU-RT'.",
    })
        .regex(/^AU-RT-\d{8}-\d{4}$/, "Format kode referensi tidak valid. Contoh: AU-RT-20260805-0001."),
})
    .strict();
ReturnValidations.QUERY_WITH_STATUS = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    status: zod_1.default.enum(["approved", "pending", "rejected", "draft"]).optional(),
})
    .strict();
