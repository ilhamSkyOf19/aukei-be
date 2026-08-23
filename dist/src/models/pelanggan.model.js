"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toResponsePelangganForKeranjang = exports.toResponsePelanggan = void 0;
// to response
const toResponsePelanggan = (pelanggan) => pelanggan;
exports.toResponsePelanggan = toResponsePelanggan;
// to response for keranjang
const toResponsePelangganForKeranjang = (pelanggan) => ({
    ...pelanggan,
});
exports.toResponsePelangganForKeranjang = toResponsePelangganForKeranjang;
