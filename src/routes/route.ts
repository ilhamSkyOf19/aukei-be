import { Router } from "express";
import LimiterMiddleware from "../middlewares/limiter.middleware";
import authRoute from "./auth.route";
import kategoriProdukRoute from "./kategoriProduk.route";
import produkRoute from "./produk.route";
import pelangganRoute from "./pelanggan.route";
import barangMasukRoute from "./barangMasuk.route";
import barangMasukDetailRoute from "./barangMasukDetail.route";
import barangKeluarRoute from "./barangKeluar.route";
import barangKeluarDetailRoute from "./barangKeluarDetail.route";
import jenisKeluarRoute from "./jenisKeluar.route";
import notifikasiGlobalRoute from "./notifikasiGlobal.route";
import transactionRoute from "./transaction.route";
import pegawaiRoute from "./pegawai.route";
import keranjangRoute from "./keranjang.route";
import statistikRoute from "./statistik.route";
import pengajuanBarangRoute from "./pengajuanBarang.route";
import tempoRoute from "./tempo.route";
import tempoPaymentRoute from "./tempoPayment.route";
import transactionDetailRoute from "./transactionDetail.route";
import schedulerRoute from "./scheduler.route";
import invoiceRoute from "./invoice.route";
import returnRoute from "./return.route";
import riwayatPengajuanReturnRoute from "./riwayatPengajuanReturn.route";
import riwayatTransaksiExportRoute from "./riwayatTransaksiPdf.route";
import statistikPdfRoute from "./statistikPdf.route";
import stockOpnameRoute from "./stockOpname.route";
import stockOpnameDetailRoute from "./stockOpnameDetail.route";
import pengajuanStockOpnameRoute from "./pengajuanStockOpname.route";
import riwayatStockOpnameRoute from "./riwayatStockOpname.route";
import transactionDetailOldRoute from "./transactionDetailOld.route";
import shadowTransactionRoute from "./shadowTransaction.route";
import shadowFeatureRoute from "./shadowFeature.route";
import shadowStatistikRoute from "./shadowStatistik.route";
import shadowTempoRoute from "./shadowTempo.route";
import periodeShadowRoute from "./periodeShadow.route";

const appRoute: Router = Router();

// middleate limiter
appRoute.use(LimiterMiddleware.apiRegular());

// auth router
appRoute.use("/api/auth", authRoute);

// kategori produk router
appRoute.use("/api/kategori-produk", kategoriProdukRoute);

// produk router
appRoute.use("/api/produk", produkRoute);

// pelanggan router
appRoute.use("/api/pelanggan", pelangganRoute);

// barang masuk router
appRoute.use("/api/barang-masuk", barangMasukRoute);

// barang masuk detail router
appRoute.use("/api/barang-masuk-detail", barangMasukDetailRoute);

// barang keluar router
appRoute.use("/api/barang-keluar", barangKeluarRoute);

// barang masuk detail router
appRoute.use("/api/barang-keluar-detail", barangKeluarDetailRoute);

// jenis keluar router
appRoute.use("/api/jenis-keluar", jenisKeluarRoute);

// notifikasi global router
appRoute.use("/api/notifikasi-global", notifikasiGlobalRoute);

// transaction router
appRoute.use("/api/transaction", transactionRoute);

// transaction detail router
appRoute.use("/api/transaction-detail", transactionDetailRoute);

// keranjang router
appRoute.use("/api/keranjang", keranjangRoute);

// pegawai router
appRoute.use("/api/pegawai", pegawaiRoute);

// statistik router
appRoute.use("/api/statistik", statistikRoute);

// pengajuan barang router
appRoute.use("/api/pengajuan-barang", pengajuanBarangRoute);

// tempo router
appRoute.use("/api/tempo", tempoRoute);

// tmepo payment router
appRoute.use("/api/tempo-payment", tempoPaymentRoute);

// transaction detail router
appRoute.use("/internal/scheduler", schedulerRoute);

// invoice router
appRoute.use("/api/invoice", invoiceRoute);

// invoice router
appRoute.use("/api/return", returnRoute);

// invoice riwayat pengajuan return
appRoute.use("/api/riwayat-pengajuan-return", riwayatPengajuanReturnRoute);

// export  riwayat
appRoute.use("/api/export-riwayat-transaksi", riwayatTransaksiExportRoute);

// export statistik
appRoute.use("/api/export-statistik", statistikPdfRoute);

// export stock opname
appRoute.use("/api/stock-opname", stockOpnameRoute);

// export stock opname detail
appRoute.use("/api/stock-opname-detail", stockOpnameDetailRoute);

// export stock opname detail
appRoute.use("/api/pengajuan-stock-opname", pengajuanStockOpnameRoute);

// export riwayat stock opname
appRoute.use("/api/riwayat-stock-opname", riwayatStockOpnameRoute);

// export transaction detail old
appRoute.use("/api/transaction-detail-old", transactionDetailOldRoute);

// export shadow transaction
appRoute.use("/api/shadow-transaction", shadowTransactionRoute);

// export shadow feature
appRoute.use("/api/shadow-feature", shadowFeatureRoute);

// export shadow statistik
appRoute.use("/api/shadow-tempo", shadowTempoRoute);

// export shadow statistik
appRoute.use("/api/shadow-statistik", shadowStatistikRoute);

// export periode shadow
appRoute.use("/api/periode-shadow", periodeShadowRoute);

// export pembayaran new

// global route
// appRoute.use("/", (_req, res) => {
//   res.json({
//     message: "Success",
//   });
// });

export default appRoute;
