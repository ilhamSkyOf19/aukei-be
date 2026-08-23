"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STATUS_PERGERAKAN = exports.toProdukResponse = void 0;
// to response
const toProdukResponse = (produk) => produk;
exports.toProdukResponse = toProdukResponse;
var STATUS_PERGERAKAN;
(function (STATUS_PERGERAKAN) {
    STATUS_PERGERAKAN["CEPAT"] = "CEPAT";
    STATUS_PERGERAKAN["NORMAL"] = "NORMAL";
    STATUS_PERGERAKAN["LAMBAT"] = "LAMBAT";
})(STATUS_PERGERAKAN || (exports.STATUS_PERGERAKAN = STATUS_PERGERAKAN = {}));
