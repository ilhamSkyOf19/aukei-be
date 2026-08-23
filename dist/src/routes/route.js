"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const limiter_middleware_1 = __importDefault(require("../middlewares/limiter.middleware"));
const auth_route_1 = __importDefault(require("./auth.route"));
const kategoriProduk_route_1 = __importDefault(require("./kategoriProduk.route"));
const produk_route_1 = __importDefault(require("./produk.route"));
const pelanggan_route_1 = __importDefault(require("./pelanggan.route"));
const barangMasuk_route_1 = __importDefault(require("./barangMasuk.route"));
const barangMasukDetail_route_1 = __importDefault(require("./barangMasukDetail.route"));
const barangKeluar_route_1 = __importDefault(require("./barangKeluar.route"));
const barangKeluarDetail_route_1 = __importDefault(require("./barangKeluarDetail.route"));
const jenisKeluar_route_1 = __importDefault(require("./jenisKeluar.route"));
const notifikasiGlobal_route_1 = __importDefault(require("./notifikasiGlobal.route"));
const transaction_route_1 = __importDefault(require("./transaction.route"));
const pegawai_route_1 = __importDefault(require("./pegawai.route"));
const keranjang_route_1 = __importDefault(require("./keranjang.route"));
const statistik_route_1 = __importDefault(require("./statistik.route"));
const pengajuanBarang_route_1 = __importDefault(require("./pengajuanBarang.route"));
const tempo_route_1 = __importDefault(require("./tempo.route"));
const tempoPayment_route_1 = __importDefault(require("./tempoPayment.route"));
const transactionDetail_route_1 = __importDefault(require("./transactionDetail.route"));
const scheduler_route_1 = __importDefault(require("./scheduler.route"));
const invoice_route_1 = __importDefault(require("./invoice.route"));
const return_route_1 = __importDefault(require("./return.route"));
const riwayatPengajuanReturn_route_1 = __importDefault(require("./riwayatPengajuanReturn.route"));
const riwayatTransaksiPdf_route_1 = __importDefault(require("./riwayatTransaksiPdf.route"));
const statistikPdf_route_1 = __importDefault(require("./statistikPdf.route"));
const whatsapp_route_1 = __importDefault(require("./whatsapp.route"));
const appRoute = (0, express_1.Router)();
// middleate limiter
appRoute.use(limiter_middleware_1.default.apiRegular());
// export webhook whatsapp
appRoute.use("/webhook", whatsapp_route_1.default);
// auth router
appRoute.use("/api/auth", auth_route_1.default);
// kategori produk router
appRoute.use("/api/kategori-produk", kategoriProduk_route_1.default);
// produk router
appRoute.use("/api/produk", produk_route_1.default);
// pelanggan router
appRoute.use("/api/pelanggan", pelanggan_route_1.default);
// barang masuk router
appRoute.use("/api/barang-masuk", barangMasuk_route_1.default);
// barang masuk detail router
appRoute.use("/api/barang-masuk-detail", barangMasukDetail_route_1.default);
// barang keluar router
appRoute.use("/api/barang-keluar", barangKeluar_route_1.default);
// barang masuk detail router
appRoute.use("/api/barang-keluar-detail", barangKeluarDetail_route_1.default);
// jenis keluar router
appRoute.use("/api/jenis-keluar", jenisKeluar_route_1.default);
// notifikasi global router
appRoute.use("/api/notifikasi-global", notifikasiGlobal_route_1.default);
// transaction router
appRoute.use("/api/transaction", transaction_route_1.default);
// transaction detail router
appRoute.use("/api/transaction-detail", transactionDetail_route_1.default);
// keranjang router
appRoute.use("/api/keranjang", keranjang_route_1.default);
// pegawai router
appRoute.use("/api/pegawai", pegawai_route_1.default);
// statistik router
appRoute.use("/api/statistik", statistik_route_1.default);
// pengajuan barang router
appRoute.use("/api/pengajuan-barang", pengajuanBarang_route_1.default);
// tempo router
appRoute.use("/api/tempo", tempo_route_1.default);
// tmepo payment router
appRoute.use("/api/tempo-payment", tempoPayment_route_1.default);
// transaction detail router
appRoute.use("/internal/scheduler", scheduler_route_1.default);
// invoice router
appRoute.use("/api/invoice", invoice_route_1.default);
// invoice router
appRoute.use("/api/return", return_route_1.default);
// invoice riwayat pengajuan return
appRoute.use("/api/riwayat-pengajuan-return", riwayatPengajuanReturn_route_1.default);
// export  riwayat
appRoute.use("/api/export-riwayat-transaksi", riwayatTransaksiPdf_route_1.default);
// export statistik
appRoute.use("/api/export-statistik", statistikPdf_route_1.default);
// global route
// appRoute.use("/", (_req, res) => {
//   res.json({
//     message: "Success",
//   });
// });
exports.default = appRoute;
