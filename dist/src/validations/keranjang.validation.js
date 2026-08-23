"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.KeranjangValidations = void 0;
const zod_1 = __importDefault(require("zod"));
class KeranjangValidations {
}
exports.KeranjangValidations = KeranjangValidations;
_a = KeranjangValidations;
KeranjangValidations.detailsSchema = zod_1.default
    .object({
    produkId: zod_1.default.number().int().positive().max(2147483647),
    diskon: zod_1.default.number().int().max(2147483647),
    hargaJual: zod_1.default.number().int().max(2147483647),
    quantity: zod_1.default.number().int().max(2147483647),
})
    .strict();
// create transaction
KeranjangValidations.CREATE = zod_1.default
    .object({
    pelangganId: zod_1.default.number().int().positive().max(2147483647),
    details: zod_1.default.array(_a.detailsSchema).min(1),
})
    .superRefine((data, ctx) => {
    // check details produk id
    const produkIds = data.details.map((detail) => detail.produkId);
    if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
            code: "custom",
            message: "produk id tidak boleh sama",
            path: ["details"],
        });
    }
})
    .strict();
// update transaction
KeranjangValidations.UPDATE = zod_1.default
    .object({
    details: zod_1.default.array(_a.detailsSchema).min(1),
})
    .superRefine((data, ctx) => {
    // check details produk id
    const produkIds = data.details.map((detail) => detail.produkId);
    if (produkIds.length !== new Set(produkIds).size) {
        ctx.addIssue({
            code: "custom",
            message: "produk id tidak boleh sama",
            path: ["details"],
        });
    }
})
    .strict();
// id and pelanggan id params
KeranjangValidations.PARAMS_ID_AND_PELANGGAN_ID = zod_1.default
    .object({
    id: zod_1.default.coerce.number().int().positive().max(2147483647),
    pelangganId: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
// id and produk id params
KeranjangValidations.PARAMS_ID_AND_PRODUK_ID = zod_1.default
    .object({
    id: zod_1.default.coerce.number().int().positive().max(2147483647),
    produkId: zod_1.default.coerce.number().int().positive().max(2147483647),
})
    .strict();
