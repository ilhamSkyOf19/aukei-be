"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PegawaiValidations = void 0;
const zod_1 = __importDefault(require("zod"));
const constant_types_1 = require("../types/constant.types");
class PegawaiValidations {
    // only char schema
    static onlyCharSchema(min = 1, max = 100) {
        return zod_1.default
            .string()
            .trim()
            .min(min)
            .max(max)
            .regex(/^[A-Za-z\s.,]+$/);
    }
    // string schema
    static stringSchema(min = 1, max = 100) {
        return zod_1.default.string().trim().min(min).max(max);
    }
    // password schema
    static passwordSchema(min = 6, max = 50) {
        return zod_1.default.string().trim().min(min).max(max);
    }
}
exports.PegawaiValidations = PegawaiValidations;
_a = PegawaiValidations;
PegawaiValidations.CREATE = zod_1.default
    .object({
    nama: _a.onlyCharSchema(),
    username: _a.stringSchema(),
    password: _a.passwordSchema(),
    confirmPassword: _a.passwordSchema(),
    role: zod_1.default.enum([constant_types_1.ROLE_INTERNAL_TYPE.KASIR]),
})
    .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
        ctx.addIssue({
            code: "custom",
            message: "password tidak sama",
            path: ["confirmPassword"],
        });
    }
})
    .strict();
// update
PegawaiValidations.UPDATE = zod_1.default
    .object({
    nama: _a.onlyCharSchema().optional(),
    username: _a.stringSchema().optional(),
    password: _a.passwordSchema().optional(),
    confirmPassword: _a.passwordSchema().optional(),
    role: zod_1.default.enum([constant_types_1.ROLE_INTERNAL_TYPE.KASIR]).optional(),
})
    .superRefine((data, ctx) => {
    // check if password is provided
    if (data.password || data.confirmPassword) {
        if (!data.password || !data.confirmPassword) {
            ctx.addIssue({
                code: "custom",
                message: "password harus diisi",
                path: ["password", "confirmPassword"],
            });
        }
    }
})
    .strict();
// update is active
PegawaiValidations.UPDATE_IS_ACTIVE = zod_1.default
    .object({
    status: zod_1.default.boolean(),
})
    .strict();
