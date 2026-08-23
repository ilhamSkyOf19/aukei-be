"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PelangganValidation = void 0;
const zod_1 = __importDefault(require("zod"));
class PelangganValidation {
    static onlyCharSchema(min = 1, max = 100) {
        return zod_1.default
            .string()
            .trim()
            .min(min)
            .max(max)
            .regex(/^[A-Za-z\s.,]+$/);
    }
    static noWaSchema() {
        return zod_1.default
            .string()
            .trim()
            .regex(/^[0-9]+$/)
            .min(10)
            .max(15);
    }
}
exports.PelangganValidation = PelangganValidation;
_a = PelangganValidation;
PelangganValidation.CREATE = zod_1.default
    .object({
    nama: _a.onlyCharSchema(3, 100),
    noWa: _a.noWaSchema(),
})
    .strict();
PelangganValidation.UPDATE = zod_1.default
    .object({
    nama: _a.onlyCharSchema(3, 100).optional(),
    noWa: _a.noWaSchema().optional(),
})
    .strict();
PelangganValidation.UPDATE_IS_ACTIVE = zod_1.default
    .object({
    status: zod_1.default.boolean(),
})
    .strict();
PelangganValidation.PARAMS_ID = zod_1.default
    .object({
    id: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
