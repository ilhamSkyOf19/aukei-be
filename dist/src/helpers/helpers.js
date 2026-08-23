"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatRangeDate = exports.formatPhoneNumber = exports.formatTanggalPanjang = exports.getChartPeriods = exports.PRIORITY_NOTIFIKASI_PRODUK = exports.generateJenisNotifikasiProduk = void 0;
const date_fns_1 = require("date-fns");
const constant_types_1 = require("../types/constant.types");
// generate jenis notiikasi produk
const generateJenisNotifikasiProduk = (params) => {
    const { stokCurrent, stokMinimum } = params;
    if (stokCurrent === 0) {
        return constant_types_1.JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_EMPTY;
    }
    else if (stokCurrent < 0) {
        return constant_types_1.JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_MINUS;
    }
    else if (stokCurrent <= stokMinimum) {
        return constant_types_1.JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_MINIMUM;
    }
    else {
        return null;
    }
};
exports.generateJenisNotifikasiProduk = generateJenisNotifikasiProduk;
exports.PRIORITY_NOTIFIKASI_PRODUK = {
    STOK_MINUS: 1,
    STOK_EMPTY: 2,
    STOK_MINIMUM: 3,
};
const getChartGroupBy = (startDate, endDate) => {
    const totalDays = (0, date_fns_1.differenceInCalendarDays)(endDate, startDate) + 1;
    // <= 31 hari => per hari
    if (totalDays <= 32) {
        return "day";
    }
    // <= 1 tahun => per minggu
    if (totalDays <= 365) {
        return "week";
    }
    // <= 3 tahun => per bulan
    if (totalDays <= 365 * 3) {
        return "month";
    }
    // > 3 tahun => per tahun
    return "year";
};
const getChartPeriods = (startDate, endDate) => {
    const groupBy = getChartGroupBy(startDate, endDate);
    const periods = [];
    // ================= DAY =================
    if (groupBy === "day") {
        let current = (0, date_fns_1.startOfDay)(startDate);
        while (!(0, date_fns_1.isAfter)(current, endDate)) {
            const dayEnd = (0, date_fns_1.endOfDay)(current);
            periods.push({
                date: (0, date_fns_1.format)(current, "dd MMM"),
                startDate: current < startDate ? (0, date_fns_1.startOfDay)(startDate) : (0, date_fns_1.startOfDay)(current),
                endDate: dayEnd > endDate ? (0, date_fns_1.endOfDay)(endDate) : dayEnd,
            });
            current = (0, date_fns_1.addDays)(current, 1);
        }
        return periods;
    }
    // ================= WEEK =================
    if (groupBy === "week") {
        let current = (0, date_fns_1.startOfWeek)(startDate, {
            weekStartsOn: 1,
        });
        while (!(0, date_fns_1.isAfter)(current, endDate)) {
            const weekEnd = (0, date_fns_1.endOfWeek)(current, {
                weekStartsOn: 1,
            });
            const periodEnd = weekEnd > endDate ? (0, date_fns_1.endOfDay)(endDate) : (0, date_fns_1.endOfDay)(weekEnd);
            periods.push({
                date: periodEnd.getTime() === (0, date_fns_1.endOfDay)(endDate).getTime()
                    ? (0, date_fns_1.format)(endDate, "dd MMM")
                    : (0, date_fns_1.format)(current, "dd MMM"),
                startDate: current < startDate ? (0, date_fns_1.startOfDay)(startDate) : (0, date_fns_1.startOfDay)(current),
                endDate: periodEnd,
            });
            current = (0, date_fns_1.addWeeks)(current, 1);
        }
        return periods;
    }
    // ================= MONTH =================
    if (groupBy === "month") {
        let current = (0, date_fns_1.startOfMonth)(startDate);
        while (!(0, date_fns_1.isAfter)(current, endDate)) {
            const monthEnd = (0, date_fns_1.endOfMonth)(current);
            periods.push({
                date: (0, date_fns_1.format)(current, "MMM yyyy"),
                startDate: current < startDate ? (0, date_fns_1.startOfDay)(startDate) : (0, date_fns_1.startOfMonth)(current),
                endDate: monthEnd > endDate ? (0, date_fns_1.endOfDay)(endDate) : (0, date_fns_1.endOfDay)(monthEnd),
            });
            current = (0, date_fns_1.addMonths)(current, 1);
        }
        return periods;
    }
    // ================= YEAR =================
    let current = (0, date_fns_1.startOfYear)(startDate);
    while (!(0, date_fns_1.isAfter)(current, endDate)) {
        const yearEnd = (0, date_fns_1.endOfYear)(current);
        periods.push({
            date: (0, date_fns_1.format)(current, "yyyy"),
            startDate: current < startDate ? (0, date_fns_1.startOfDay)(startDate) : (0, date_fns_1.startOfYear)(current),
            endDate: yearEnd > endDate ? (0, date_fns_1.endOfDay)(endDate) : (0, date_fns_1.endOfDay)(yearEnd),
        });
        current = (0, date_fns_1.addYears)(current, 1);
    }
    return periods;
};
exports.getChartPeriods = getChartPeriods;
const formatTanggalPanjang = (iso) => {
    return new Date(iso).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};
exports.formatTanggalPanjang = formatTanggalPanjang;
const formatPhoneNumber = (phone) => {
    if (!phone)
        return "-";
    const cleaned = phone.replace(/\D/g, "");
    return cleaned.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3");
};
exports.formatPhoneNumber = formatPhoneNumber;
const formatRangeDate = (params) => {
    const { endDate, startDate } = params;
    const startDateTime = (0, date_fns_1.startOfDay)(startDate ||
        (0, date_fns_1.format)(new Date(new Date().getFullYear(), new Date().getMonth() - 1, new Date().getDate()), "yyyy-MM-dd"));
    const endDateTime = (0, date_fns_1.endOfDay)(endDate || (0, date_fns_1.format)(new Date(), "yyyy-MM-dd"));
    return {
        startDate: startDateTime,
        endDate: endDateTime,
    };
};
exports.formatRangeDate = formatRangeDate;
