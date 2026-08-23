"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangMasukDetailValidation = void 0;
const zod_1 = require("zod");
class BarangMasukDetailValidation {
}
exports.BarangMasukDetailValidation = BarangMasukDetailValidation;
BarangMasukDetailValidation.PARAMS_ID_AND_STATUS = zod_1.z
    .object({
    id: zod_1.z.coerce.number().int().positive(),
    status: zod_1.z.enum(["draft", "posted", "rejected"]),
})
    .strict();
// create barang masuk detail
BarangMasukDetailValidation.CREATE = zod_1.z
    .object({
    barangMasukId: zod_1.z.number().int().positive().max(2147483647),
    jumlahBox: zod_1.z.number().int().positive().max(2147483647),
    hargaBeli: zod_1.z.number().int().positive().max(2147483647).optional(),
    produkId: zod_1.z.array(zod_1.z.number().int().positive().max(2147483647)).min(1),
})
    .strict();
// update barang masuk detail
BarangMasukDetailValidation.UPDATE = zod_1.z
    .object({
    produkId: zod_1.z.number().int().positive().max(2147483647).optional(),
    hargaBeli: zod_1.z.number().int().positive().max(2147483647).optional(),
    jumlahBox: zod_1.z.number().int().max(2147483647).optional(),
})
    .strict();
