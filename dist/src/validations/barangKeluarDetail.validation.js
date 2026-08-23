"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangKeluarDetailValidation = void 0;
const zod_1 = require("zod");
const constant_types_1 = require("../types/constant.types");
class BarangKeluarDetailValidation {
}
exports.BarangKeluarDetailValidation = BarangKeluarDetailValidation;
BarangKeluarDetailValidation.PARAMS_ID_AND_STATUS = zod_1.z
    .object({
    id: zod_1.z.coerce.number().int().positive(),
    status: zod_1.z.enum(constant_types_1.STATUS_INVENTORI_TYPE),
})
    .strict();
// create barang Keluar detail
BarangKeluarDetailValidation.CREATE = zod_1.z
    .object({
    barangKeluarId: zod_1.z.number().int().positive().max(2147483647),
    produkId: zod_1.z.number().int().positive().max(2147483647),
    jumlahStok: zod_1.z.number().int().positive().max(2147483647),
    hargaModalSatuan: zod_1.z.number().int().max(2147483647),
})
    .strict();
// update barang Keluar detail
BarangKeluarDetailValidation.UPDATE = zod_1.z
    .object({
    produkId: zod_1.z.number().int().positive().max(2147483647).optional(),
    jumlahStok: zod_1.z.number().int().positive().max(2147483647).optional(),
    hargaModalSatuan: zod_1.z.number().int().max(2147483647).optional(),
})
    .strict();
