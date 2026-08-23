"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatRupiah = exports.formatAngka = void 0;
const formatAngka = (value) => {
    return new Intl.NumberFormat("en-US").format(Math.round(value));
};
exports.formatAngka = formatAngka;
const formatRupiah = (value) => {
    return `Rp ${(0, exports.formatAngka)(value)}`;
};
exports.formatRupiah = formatRupiah;
