"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionDetailValidations = void 0;
const zod_1 = __importDefault(require("zod"));
class TransactionDetailValidations {
}
exports.TransactionDetailValidations = TransactionDetailValidations;
// update
TransactionDetailValidations.UPDATE = zod_1.default
    .object({
    hargaJual: zod_1.default.number().int().max(2147483647).optional(),
    diskon: zod_1.default.number().int().max(2147483647).optional(),
})
    .superRefine((data, ctx) => {
    if (data.hargaJual !== undefined && data.diskon !== undefined) {
        ctx.addIssue({
            code: "custom",
            message: "harga jual dan diskon tidak boleh diisi bersamaan",
            path: ["hargaJual"],
        });
        ctx.addIssue({
            code: "custom",
            message: "harga jual dan diskon tidak boleh diisi bersamaan",
            path: ["diskon"],
        });
    }
    if (data.hargaJual === undefined && data.diskon === undefined) {
        ctx.addIssue({
            code: "custom",
            message: "harga jual atau diskon harus diisi",
            path: ["hargaJual"],
        });
        ctx.addIssue({
            code: "custom",
            message: "harga jual atau diskon harus diisi",
            path: ["diskon"],
        });
    }
})
    .strict();
