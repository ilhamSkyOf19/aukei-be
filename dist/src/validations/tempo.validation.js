"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TempoValidations = void 0;
const zod_1 = __importDefault(require("zod"));
const pagination_model_1 = require("../models/pagination.model");
class TempoValidations {
}
exports.TempoValidations = TempoValidations;
TempoValidations.QUERY = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    status: zod_1.default.enum(["unpaid", "paid", "overdue", "partial"]).optional(),
})
    .strict();
TempoValidations.QUERY_HISTORY_PAYMENT = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    cicilanKe: zod_1.default.coerce.number().optional(),
})
    .strict();
TempoValidations.QUERY_SHORT = zod_1.default
    .object({
    page: zod_1.default.coerce.number().optional(),
    limit: zod_1.default.coerce.number().optional(),
    search: zod_1.default.string().trim().optional(),
    sort: zod_1.default.enum(pagination_model_1.SORT_ORDER).optional(),
    status: zod_1.default.enum(["unpaid", "paid"]).optional(),
})
    .strict();
