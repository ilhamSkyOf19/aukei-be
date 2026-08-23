"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiwayatTransaksiPdfControllers = void 0;
const transaction_service_1 = require("../services/transaction.service");
const riwayatTransaksiPdf_service_1 = require("../services/riwayatTransaksiPdf.service");
const helpers_1 = require("../helpers/helpers");
class RiwayatTransaksiPdfControllers {
}
exports.RiwayatTransaksiPdfControllers = RiwayatTransaksiPdfControllers;
_a = RiwayatTransaksiPdfControllers;
RiwayatTransaksiPdfControllers.downloadInvoiceBarangKeluarPdf = async (_req, res) => {
    try {
        const pelangganId = res.locals.validatedParams.id;
        const { endDate: rawEndDate, startDate: rawStartDate } = res.locals.validatedQuery;
        const { startDate, endDate } = (0, helpers_1.formatRangeDate)({
            startDate: rawStartDate,
            endDate: rawEndDate,
        });
        const service = await transaction_service_1.TransactionServices.findAllByPelangganForExport({
            pelangganId,
            query: {
                startDate,
                endDate,
            },
        });
        if (!service) {
            res.status(404).json({
                message: "Data riwayat tidak ditemukan",
            });
            return;
        }
        const doc = (0, riwayatTransaksiPdf_service_1.generateRiwayatTransaksiPelangganPDF)({
            data: service.data,
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="riwayat-transaksi-${service.data.pelanggan.nama}.pdf"`);
        doc.pipe(res);
        doc.end();
    }
    catch (error) {
        console.error("Error download riwayat transaksi masuk PDF:", error);
        if (!res.headersSent) {
            res.status(500).json({
                message: "Gagal membuat PDF riwayat transaksi",
            });
        }
    }
};
