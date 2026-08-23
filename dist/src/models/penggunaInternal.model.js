"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toResponsePenggunaInternal = void 0;
// to response payload
const toResponsePenggunaInternal = (pengguna) => {
    return {
        id: pengguna.id,
        nama: pengguna.nama,
        username: pengguna.username,
        isActive: pengguna.isActive,
        role: pengguna.role,
    };
};
exports.toResponsePenggunaInternal = toResponsePenggunaInternal;
