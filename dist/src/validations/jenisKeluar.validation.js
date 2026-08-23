"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.JenisKeluarValidation = void 0;
const zod_1 = __importDefault(require("zod"));
class JenisKeluarValidation {
    static stringSchema(min = 1, max = 100) {
        return zod_1.default.string().trim().min(min).max(max);
    }
}
exports.JenisKeluarValidation = JenisKeluarValidation;
_a = JenisKeluarValidation;
// create
JenisKeluarValidation.CREATE = zod_1.default
    .object({
    nama: _a.stringSchema(3, 100),
})
    .strict();
// update
JenisKeluarValidation.UPDATE = zod_1.default
    .object({
    nama: _a.stringSchema(3, 100).optional(),
})
    .strict();
