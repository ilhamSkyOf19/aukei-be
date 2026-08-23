"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PengajuanBarangValidations = void 0;
const zod_1 = __importDefault(require("zod"));
const constant_types_1 = require("../types/constant.types");
const pagination_model_1 = require("../models/pagination.model");
class PengajuanBarangValidations {
}
exports.PengajuanBarangValidations = PengajuanBarangValidations;
// pengajuan
PengajuanBarangValidations.PENGAJUAN = zod_1.default
    .object({
    barangMasukId: zod_1.default.number().int().max(2147483647).optional(),
    barangKeluarId: zod_1.default.number().int().max(2147483647).optional(),
    keterangan: zod_1.default.string().min(1).max(300).optional(),
})
    .superRefine((data, ctx) => {
    const hasBarangMasukId = data.barangMasukId !== null && data.barangMasukId !== undefined;
    const hasBarangKeluarId = data.barangKeluarId !== null && data.barangKeluarId !== undefined;
    // check
    if (!hasBarangMasukId && !hasBarangKeluarId) {
        ctx.addIssue({
            code: "custom",
            message: "Salah satu data harus diisi",
        });
    }
    // check
    if (hasBarangMasukId && hasBarangKeluarId) {
        ctx.addIssue({
            code: "custom",
            message: "Hanya boleh mengisi salah satu data barang",
        });
    }
})
    .strict();
// verifikasi
PengajuanBarangValidations.VERIFIKASI = zod_1.default
    .object({
    barangMasukId: zod_1.default.number().int().max(2147483647).optional(),
    barangKeluarId: zod_1.default.number().int().max(2147483647).optional(),
    status: zod_1.default.enum([
        constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
        constant_types_1.STATUS_INVENTORI_TYPE.REJECTED,
    ]),
    keterangan: zod_1.default.string().trim().max(300).optional(),
})
    .superRefine((data, ctx) => {
    const hasBarangMasukId = data.barangMasukId !== null && data.barangMasukId !== undefined;
    const hasBarangKeluarId = data.barangKeluarId !== null && data.barangKeluarId !== undefined;
    const hasKeterangan = data.keterangan !== null && data.keterangan !== undefined;
    // check status and keterangan
    if (data.status === constant_types_1.STATUS_INVENTORI_TYPE.REJECTED && !hasKeterangan) {
        return ctx.addIssue({
            code: "custom",
            message: "Keterangan harap diisi jika status rejected",
        });
    }
    // check
    if (!hasBarangMasukId && !hasBarangKeluarId) {
        return ctx.addIssue({
            code: "custom",
            message: "Salah satu data harus diisi",
        });
    }
    // check
    if (hasBarangMasukId && hasBarangKeluarId) {
        return ctx.addIssue({
            code: "custom",
            message: "Hanya boleh mengisi salah satu data barang",
        });
    }
})
    .strict();
// cancel
PengajuanBarangValidations.CANCEL = zod_1.default
    .object({
    barangMasukId: zod_1.default.number().int().max(2147483647).optional(),
    barangKeluarId: zod_1.default.number().int().max(2147483647).optional(),
})
    .superRefine((data, ctx) => {
    const hasBarangMasukId = data.barangMasukId !== null && data.barangMasukId !== undefined;
    const hasBarangKeluarId = data.barangKeluarId !== null && data.barangKeluarId !== undefined;
    // check
    if (!hasBarangMasukId && !hasBarangKeluarId) {
        return ctx.addIssue({
            code: "custom",
            message: "Salah satu data harus diisi",
        });
    }
    // check
    if (hasBarangMasukId && hasBarangKeluarId) {
        return ctx.addIssue({
            code: "custom",
            message: "Hanya boleh mengisi salah satu data barang",
        });
    }
})
    .strict();
// query riwayat
PengajuanBarangValidations.QUERY_RIWAYAT = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    barangMasukId: zod_1.default.coerce.number().int().max(2147483647).optional(),
    barangKeluarId: zod_1.default.coerce.number().int().max(2147483647).optional(),
})
    .superRefine((data, ctx) => {
    const hasBarangMasukId = data.barangMasukId !== null && data.barangMasukId !== undefined;
    const hasBarangKeluarId = data.barangKeluarId !== null && data.barangKeluarId !== undefined;
    // check
    if (!hasBarangMasukId && !hasBarangKeluarId) {
        return ctx.addIssue({
            code: "custom",
            message: "Salah satu data harus diisi",
        });
    }
    // check
    if (hasBarangMasukId && hasBarangKeluarId) {
        return ctx.addIssue({
            code: "custom",
            message: "Hanya boleh mengisi salah satu data barang",
        });
    }
})
    .strict();
