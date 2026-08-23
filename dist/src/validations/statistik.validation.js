"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatistikValidations = void 0;
const zod_1 = __importDefault(require("zod"));
const pagination_model_1 = require("../models/pagination.model");
class StatistikValidations {
}
exports.StatistikValidations = StatistikValidations;
StatistikValidations.QUERY_STATISTIK_TOP_PRODUK = zod_1.default
    .object({
    page: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
    limit: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
    search: zod_1.default.string().trim().optional(),
    sortQty: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    sortOmzet: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
    kategori: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
})
    .strict();
StatistikValidations.QUERY_STATISTIK_TOP_PELANGGAN = zod_1.default
    .object({
    page: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
    limit: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
    search: zod_1.default.string().trim().optional(),
    sortTotalTransaksi: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    sortTotalNilaiTransaksi: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
})
    .strict();
