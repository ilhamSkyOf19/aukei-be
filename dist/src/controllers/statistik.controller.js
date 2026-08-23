"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatistikControllers = void 0;
const response_type_1 = require("../types/response.type");
const date_fns_1 = require("date-fns");
const statistik_service_1 = require("../services/statistik.service");
const transaction_service_1 = require("../services/transaction.service");
const helpers_1 = require("../helpers/helpers");
class StatistikControllers {
    static calculateChange(current, previous) {
        if (previous === 0) {
            return {
                persentase: current === 0 ? 0 : 100,
                trend: current > 0 ? "up" : current < 0 ? "down" : "same",
            };
        }
        const difference = current - previous;
        return {
            persentase: Number(((Math.abs(difference) / Math.abs(previous)) * 100).toFixed(2)),
            trend: difference > 0 ? "up" : difference < 0 ? "down" : "same",
        };
    }
    static getPreviousPeriod(startDate, endDate) {
        const MS_PER_DAY = 1000 * 60 * 60 * 24;
        const totalDays = Math.floor((endDate.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;
        const previousEndDate = new Date(startDate);
        previousEndDate.setDate(previousEndDate.getDate() - 1);
        const previousStartDate = new Date(previousEndDate);
        previousStartDate.setDate(previousStartDate.getDate() - totalDays + 1);
        return {
            previousStartDate: (0, date_fns_1.startOfDay)(previousStartDate),
            previousEndDate: (0, date_fns_1.endOfDay)(previousEndDate),
        };
    }
    // get statistik with persentase
    static async getStatistikWithPersentase(startDate, endDate) {
        const { previousStartDate, previousEndDate } = StatistikControllers.getPreviousPeriod(startDate, endDate);
        const [current, previous] = await Promise.all([
            statistik_service_1.StatistikServices.statistik({
                startDate,
                endDate,
            }),
            statistik_service_1.StatistikServices.statistik({
                startDate: previousStartDate,
                endDate: previousEndDate,
            }),
        ]);
        if (!current || !previous) {
            return null;
        }
        return {
            totalKasMasuk: {
                total: current.totalKasMasuk,
                ...StatistikControllers.calculateChange(current.totalKasMasuk, previous.totalKasMasuk),
            },
            totalTransaksiSelesai: {
                total: current.totalTransaksiSelesai,
                ...StatistikControllers.calculateChange(current.totalTransaksiSelesai, previous.totalTransaksiSelesai),
            },
            totalOmzetSelesai: {
                total: current.totalOmzetSelesai,
                ...StatistikControllers.calculateChange(current.totalOmzetSelesai, previous.totalOmzetSelesai),
            },
            rataRataTransaksiSelesai: {
                total: current.rataRataTransaksiSelesai,
                ...StatistikControllers.calculateChange(current.rataRataTransaksiSelesai, previous.rataRataTransaksiSelesai),
            },
            totalModalSelesai: {
                total: current.totalModalSelesai,
                ...StatistikControllers.calculateChange(current.totalModalSelesai, previous.totalModalSelesai),
            },
            totalLabaSelesai: {
                total: current.totalLabaSelesai,
                ...StatistikControllers.calculateChange(current.totalLabaSelesai, previous.totalLabaSelesai),
            },
            totalPiutang: {
                total: current.totalPiutang,
                ...StatistikControllers.calculateChange(current.totalPiutang, previous.totalPiutang),
            },
            totalProdukTerjual: {
                total: current.totalProdukTerjual,
                ...StatistikControllers.calculateChange(current.totalProdukTerjual, previous.totalProdukTerjual),
            },
            totalItemTerjual: {
                total: current.totalItemTerjual,
                ...StatistikControllers.calculateChange(current.totalItemTerjual, previous.totalItemTerjual),
            },
            totalBookingAktif: {
                total: current.totalBookingAktif,
                ...StatistikControllers.calculateChange(current.totalBookingAktif, previous.totalBookingAktif),
            },
            totalPotensiOmzetBooking: {
                total: current.totalPotensiOmzetBooking,
                ...StatistikControllers.calculateChange(current.totalPotensiOmzetBooking, previous.totalPotensiOmzetBooking),
            },
            totalDpBooking: {
                total: current.totalDpBooking,
                ...StatistikControllers.calculateChange(current.totalDpBooking, previous.totalDpBooking),
            },
            totalSisaTagihanBooking: {
                total: current.totalSisaTagihanBooking,
                ...StatistikControllers.calculateChange(current.totalSisaTagihanBooking, previous.totalSisaTagihanBooking),
            },
            totalProdukBooking: {
                total: current.totalProdukBooking,
                ...StatistikControllers.calculateChange(current.totalProdukBooking, previous.totalProdukBooking),
            },
            totalItemBooking: {
                total: current.totalItemBooking,
                ...StatistikControllers.calculateChange(current.totalItemBooking, previous.totalItemBooking),
            },
            totalKerugian: {
                total: current.totalKerugian,
                ...StatistikControllers.calculateChange(current.totalKerugian, previous.totalKerugian),
            },
            totalBarangRusak: {
                total: current.totalBarangRusak,
                ...StatistikControllers.calculateChange(current.totalBarangRusak, previous.totalBarangRusak),
            },
            totalBarangHilang: {
                total: current.totalBarangHilang,
                ...StatistikControllers.calculateChange(current.totalBarangHilang, previous.totalBarangHilang),
            },
            totalRefund: {
                total: current.totalRefund,
                ...StatistikControllers.calculateChange(current.totalRefund, previous.totalRefund),
            },
        };
    }
    // ringkasan transaksis
    static async ringkasanTransaction(_req, res, next) {
        try {
            // get query
            const { startDate, endDate, metodePembayaran, statusTempo } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            // call service
            const service = await statistik_service_1.StatistikServices.ringkasanStatistikTransaction({
                startDate: startDateTime,
                endDate: endDateTime,
                metodePembayaran: metodePembayaran?.toUpperCase(),
                statusTempo: statusTempo?.toUpperCase(),
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
            }
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    //
    static async findStatistikWithPersentaseType(_req, res, next) {
        try {
            // get query
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const { previousStartDate, previousEndDate } = StatistikControllers.getPreviousPeriod(startDateTime, endDateTime);
            const [current, previous] = await Promise.all([
                statistik_service_1.StatistikServices.statistik({
                    startDate: startDateTime,
                    endDate: endDateTime,
                }),
                statistik_service_1.StatistikServices.statistik({
                    startDate: previousStartDate,
                    endDate: previousEndDate,
                }),
            ]);
            if (!current || !previous) {
                return response_type_1.ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
            }
            const result = await StatistikControllers.getStatistikWithPersentase(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // chart omzet
    static async chartOmzet(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartOmzet(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // chart modal
    static async chartModal(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartModal(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // chart kas masuk
    static async chartKasMasuk(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartKasMasuk(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // chart kerugian
    static async chartKerugian(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartKerugian(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async chartLaba(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartLaba(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async chartProduk(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartProduk(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // barang rusak
    static async chartBarangRusak(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartBarangRusak(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // chart barang hilang
    static async chartBarangHilang(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartBarangHilang(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    static async chartItem(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartItem(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // chart metode pembayaran
    static async chartMetodePembayaran(_req, res, next) {
        try {
            const { startDate, endDate } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.chartMetodePembayaran(startDateTime, endDateTime);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statistik top pelanggan
    static async statistikTopPelanggan(_req, res, next) {
        try {
            const { page, limit, search, startDate, endDate, sortTotalNilaiTransaksi, sortTotalTransaksi, } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const result = await statistik_service_1.StatistikServices.statistikTopPelanggan({
                page,
                limit,
                search,
                startDate: startDateTime,
                endDate: endDateTime,
                sortTotalNilaiTransaksi,
                sortTotalTransaksi,
            });
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statistik top produk
    static async statistikTopProduk(_req, res, next) {
        try {
            const { page, limit, search, sortOmzet, sortQty, kategori, startDate, endDate, } = res.locals.validatedQuery;
            const { startDate: startDateTime, endDate: endDateTime } = (0, helpers_1.formatRangeDate)({ startDate, endDate });
            const query = {
                page,
                limit,
                search,
                kategori,
                sortOmzet,
                sortQty,
                startDate: startDateTime,
                endDate: endDateTime,
            };
            const result = await statistik_service_1.StatistikServices.statistikTopProduk(query);
            return response_type_1.ResponseResult.success(result, res);
        }
        catch (error) {
            next(error);
        }
    }
    // get kebutuhan barang
    static async kebutuhanBarangBookingWithMeta(_req, res, next) {
        try {
            const { kategori, limit, page, search, sort } = res.locals.validatedQuery;
            const service = await transaction_service_1.TransactionServices.kebutuhanBarangWithMeta({
                limit,
                page,
                search,
                sort,
                kategori,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // statistik pantauan stok
    static async statistikPantauanStok(_req, res, next) {
        try {
            const { kategori } = res.locals.validatedQuery;
            const service = await statistik_service_1.StatistikServices.statistikPantauanStok({
                kategori,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.StatistikControllers = StatistikControllers;
