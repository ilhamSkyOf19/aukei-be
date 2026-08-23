"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiwayatTransaksiExcelControllers = void 0;
const date_fns_1 = require("date-fns");
const transaction_service_1 = require("../services/transaction.service");
const riwayatTransaksiExcel_service_1 = require("../services/riwayatTransaksiExcel.service");
class RiwayatTransaksiExcelControllers {
}
exports.RiwayatTransaksiExcelControllers = RiwayatTransaksiExcelControllers;
_a = RiwayatTransaksiExcelControllers;
RiwayatTransaksiExcelControllers.downloadInvoiceBarangKeluarExcel = async (_req, res) => {
    try {
        const pelangganId = res.locals.validatedParams.id;
        const { endDate, startDate } = res.locals.validatedQuery;
        const startDateTime = (0, date_fns_1.startOfDay)(startDate ||
            (0, date_fns_1.format)(new Date(new Date().getFullYear(), new Date().getMonth() - 1, new Date().getDate()), "yyyy-MM-dd"));
        const endDateTime = (0, date_fns_1.endOfDay)(endDate || (0, date_fns_1.format)(new Date(), "yyyy-MM-dd"));
        const service = await transaction_service_1.TransactionServices.findAllByPelangganForExport({
            pelangganId,
            query: {
                startDate: startDateTime,
                endDate: endDateTime,
            },
        });
        if (!service) {
            res.status(404).json({
                message: "Data riwayat tidak ditemukan",
            });
            return;
        }
        const excelBuffer = await (0, riwayatTransaksiExcel_service_1.generateRiwayatTransaksiPelangganExcel)({
            data: service.data,
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename="riwayat-transaksi-${service.data.pelanggan.nama}.xlsx"`);
        res.setHeader("Content-Length", excelBuffer.byteLength);
        res.end(excelBuffer);
    }
    catch (error) {
        console.error("Error download riwayat transaksi Excel:", error);
        if (!res.headersSent) {
            res.status(500).json({
                message: "Gagal membuat Excel riwayat transaksi",
            });
        }
    }
};
