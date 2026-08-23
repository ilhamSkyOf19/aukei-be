"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlobalValidation = void 0;
const zod_1 = __importDefault(require("zod"));
const pagination_model_1 = require("../models/pagination.model");
class GlobalValidation {
}
exports.GlobalValidation = GlobalValidation;
GlobalValidation.QUERY = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
})
    .strict();
GlobalValidation.QUERY_SEARCH_AND_PAGE = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
})
    .strict();
GlobalValidation.QUERY_WITH_RANGE_DATE = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
})
    .strict();
GlobalValidation.QUERY_WITH_RANGE_DATE_KATEGORI = zod_1.default
    .object({
    page: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
    limit: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
    kategori: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
})
    .strict();
// params id
GlobalValidation.PARAMS_ID = zod_1.default
    .object({
    id: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
// params id
GlobalValidation.PARAMS_ID_WITH_PELANGGAN_ID = zod_1.default
    .object({
    id: zod_1.default.coerce.number().int().positive().max(2147483647),
    pelangganId: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
// params pelanggan id
GlobalValidation.PARAMS_PELANGGAN_ID = zod_1.default
    .object({
    pelangganId: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
// params ids
GlobalValidation.PARAMS_IDS = zod_1.default
    .object({
    ids: zod_1.default.array(zod_1.default.coerce.number().int().positive().max(2147483647)).min(1),
})
    .strict();
GlobalValidation.QUERY_KATEGORI = zod_1.default
    .object({
    kategori: zod_1.default.coerce.number().int().positive().max(2147483647).optional(),
})
    .strict();
GlobalValidation.QUERY_ONLY_RANGE_DATE = zod_1.default
    .object({
    startDate: zod_1.default.iso.date().optional(),
    endDate: zod_1.default.iso.date().optional(),
})
    .strict();
