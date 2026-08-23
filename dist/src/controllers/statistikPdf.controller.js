"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatistikPdfControllers = void 0;
const response_type_1 = require("../types/response.type");
const helpers_1 = require("../helpers/helpers");
const statistik_service_1 = require("../services/statistik.service");
const statistikAllPdf_service_1 = require("../services/statistikAllPdf.service");
const statistik_controller_1 = require("./statistik.controller");
const date_fns_1 = require("date-fns");
const statistikBookingPdf_service_1 = require("../services/statistikBookingPdf.service");
const transaction_service_1 = require("../services/transaction.service");
const produk_service_1 = require("../services/produk.service");
const statistikLaporanStokPdf_service_1 = require("../services/statistikLaporanStokPdf.service");
const laporanTopProduk_service_1 = require("../services/laporanTopProduk.service");
const laporanTopPelangganservice_1 = require("../services/laporanTopPelangganservice");
class StatistikPdfControllers {
    // export all
    static async exportAll(_req, res, next) {
        try {
            // get query from validated query
            const { startDate: rawStartDate, endDate: rawEndDate } = res.locals.validatedQuery;
            const { startDate, endDate } = (0, helpers_1.formatRangeDate)({
                startDate: rawStartDate,
                endDate: rawEndDate,
            });
            const statistik = await statistik_controller_1.StatistikControllers.getStatistikWithPersentase(startDate, endDate);
            if (!statistik)
                return response_type_1.ResponseResult.notFound(res, "Data tidak ditemukan");
            //   chart omzet
            const chartOmzet = await statistik_service_1.StatistikServices.chartOmzet(startDate, endDate);
            //   chart modal
            const chartModal = await statistik_service_1.StatistikServices.chartModal(startDate, endDate);
            //   chart laba
            const chartLaba = await statistik_service_1.StatistikServices.chartLaba(startDate, endDate);
            //   chart kas masuk
            const chartKasMasuk = await statistik_service_1.StatistikServices.chartKasMasuk(startDate, endDate);
            //   chart kerugian
            const chartKerugian = await statistik_service_1.StatistikServices.chartKerugian(startDate, endDate);
            //   chart produk terjual
            const chartProdukTerjual = await statistik_service_1.StatistikServices.chartProduk(startDate, endDate);
            //   chart item terjual
            const chartItemTerjual = await statistik_service_1.StatistikServices.chartItem(startDate, endDate);
            //   chart barang rusak
            const chartBarangRusak = await statistik_service_1.StatistikServices.chartBarangRusak(startDate, endDate);
            // chart barang hilang
            const chartBarangHilang = await statistik_service_1.StatistikServices.chartBarangHilang(startDate, endDate);
            //   chart metode pembayaran
            const chartMetodePembayaran = await statistik_service_1.StatistikServices.chartMetodePembayaran(startDate, endDate);
            //   chart top pelanggan
            const chartTopPelanggan = await statistik_service_1.StatistikServices.statistikTopPelanggan({
                startDate,
                endDate,
                limit: 5,
            });
            //   chart top produk
            const chartTopProduk = await statistik_service_1.StatistikServices.statistikTopProduk({
                startDate,
                endDate,
                limit: 5,
            });
            const doc = (0, statistikAllPdf_service_1.generateStatistikDashboardPDF)({
                statistik,
                chartOmzet: chartOmzet ?? undefined,
                chartProdukTerjual: chartProdukTerjual ?? undefined,
                metodePembayaran: chartMetodePembayaran ?? undefined,
                topProduk: chartTopProduk ?? undefined,
                topPelanggan: chartTopPelanggan ?? undefined,
                chartModal: chartModal ?? undefined,
                chartLaba: chartLaba ?? undefined,
                chartKasMasuk: chartKasMasuk ?? undefined,
                chartKerugian: chartKerugian ?? undefined,
                chartItemTerjual: chartItemTerjual ?? undefined,
                chartBarangRusak: chartBarangRusak ?? undefined,
                chartBarangHilang: chartBarangHilang ?? undefined,
            });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="statistik-${(0, date_fns_1.formatDate)(startDate, "yyyy-MM-dd")} - ${(0, date_fns_1.formatDate)(endDate, "yyyy-MM-dd")}.pdf"`);
            doc.pipe(res);
            doc.end();
        }
        catch (error) {
            next(error);
        }
    }
    //   booking
    static async exportBooking(_req, res, next) {
        try {
            // get query from validated query
            const { startDate: rawStartDate, endDate: rawEndDate } = res.locals.validatedQuery;
            const { startDate, endDate } = (0, helpers_1.formatRangeDate)({
                startDate: rawStartDate,
                endDate: rawEndDate,
            });
            const statistik = await statistik_service_1.StatistikServices.statistik({
                startDate,
                endDate,
            });
            if (!statistik)
                return response_type_1.ResponseResult.notFound(res, "Data tidak ditemukan");
            const produkBooking = await transaction_service_1.TransactionServices.kebutuhanBarangWithMeta({}, true);
            let totalProdukPerluRestock = 0;
            let totalKebutuhanStok = 0;
            for (const item of produkBooking?.data || []) {
                totalKebutuhanStok += item.totalKebutuhanStok;
                if (item.totalKebutuhanStok > 0) {
                    totalProdukPerluRestock++;
                }
            }
            const doc = (0, statistikBookingPdf_service_1.generateStatistikBookingDashboardPDF)({
                statistik: {
                    totalBookingAktif: statistik.totalBookingAktif,
                    totalDpBooking: statistik.totalDpBooking,
                    totalItemBooking: statistik.totalItemBooking,
                    totalPotensiOmzetBooking: statistik.totalPotensiOmzetBooking,
                    totalProdukBooking: statistik.totalProdukBooking,
                    totalSisaTagihanBooking: statistik.totalSisaTagihanBooking,
                    totalKebutuhanStok,
                    totalProdukPerluRestock,
                },
                produkBooking: produkBooking.data ?? undefined,
                startDate: (0, helpers_1.formatTanggalPanjang)(startDate), // <-- tambahkan ini, dari parameter yang kamu terima di controller
                endDate: (0, helpers_1.formatTanggalPanjang)(endDate), // <-- tambahkan ini
            });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="statistik-booking-${(0, date_fns_1.formatDate)(startDate, "yyyy-MM-dd")} - ${(0, date_fns_1.formatDate)(endDate, "yyyy-MM-dd")}.pdf"`);
            doc.pipe(res);
            doc.end();
        }
        catch (error) {
            next(error);
        }
    }
    // laporan stok
    static async exportLaporanStok(_req, res, next) {
        try {
            const statistikPantauanStok = await statistik_service_1.StatistikServices.statistikPantauanStok({});
            //   daftar produk
            const daftarProduk = await produk_service_1.ProdukServices.pantauanStok({}, true);
            if (!daftarProduk)
                return response_type_1.ResponseResult.notFound(res, "Data tidak ditemukan");
            const doc = (0, statistikLaporanStokPdf_service_1.generatePantauanStokPDF)({
                produk: daftarProduk?.data ?? undefined,
                summary: {
                    produkRestock: statistikPantauanStok?.produkRestock ?? 0,
                    totalItemRestock: statistikPantauanStok?.totalItemRestock ?? 0,
                },
            });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="pantauan-stok.pdf"`);
            doc.pipe(res);
            doc.end();
        }
        catch (error) {
            next(error);
        }
    }
    // laporan top produk
    static async exportLaporanTopProduk(_req, res, next) {
        try {
            // get query
            const { startDate: rawStartDate, endDate: rawEndDate } = res.locals.validatedQuery;
            const { endDate, startDate } = (0, helpers_1.formatRangeDate)({
                startDate: rawStartDate,
                endDate: rawEndDate,
            });
            //   daftar produk
            const topProduk = await statistik_service_1.StatistikServices.statistikTopProduk({
                startDate,
                endDate,
            }, true);
            if (!topProduk)
                return response_type_1.ResponseResult.notFound(res, "Data tidak ditemukan");
            const doc = (0, laporanTopProduk_service_1.generateTopProdukPDF)({
                produk: topProduk?.data ?? undefined,
                startDate: (0, helpers_1.formatTanggalPanjang)(startDate), // <-- tambahkan ini, dari parameter yang kamu terima di controller
                endDate: (0, helpers_1.formatTanggalPanjang)(endDate),
            });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="top-produk.pdf"`);
            doc.pipe(res);
            doc.end();
        }
        catch (error) {
            next(error);
        }
    }
    // laporan top pelanggan
    static async exportLaporanTopPelanggan(_req, res, next) {
        try {
            // get query
            const { startDate: rawStartDate, endDate: rawEndDate } = res.locals.validatedQuery;
            const { endDate, startDate } = (0, helpers_1.formatRangeDate)({
                startDate: rawStartDate,
                endDate: rawEndDate,
            });
            //   daftar pelanggan
            const topPelanggan = await statistik_service_1.StatistikServices.statistikTopPelanggan({
                startDate,
                endDate,
            }, true);
            if (!topPelanggan)
                return response_type_1.ResponseResult.notFound(res, "Data tidak ditemukan");
            const doc = (0, laporanTopPelangganservice_1.generateTopPelangganPDF)({
                pelanggan: topPelanggan?.data ?? undefined,
                startDate: (0, helpers_1.formatTanggalPanjang)(startDate),
                endDate: (0, helpers_1.formatTanggalPanjang)(endDate),
            });
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `attachment; filename="top-pelanggan.pdf"`);
            doc.pipe(res);
            doc.end();
        }
        catch (error) {
            next(error);
        }
    }
}
exports.StatistikPdfControllers = StatistikPdfControllers;
