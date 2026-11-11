import { Request, Response } from "express";
import { TransactionServices } from "../services/transaction.service";
import { generateRiwayatTransaksiPelangganPDF } from "../services/riwayatTransaksiPdf.service";
import { formatRangeDate } from "../helpers/date";

export class RiwayatTransaksiPdfControllers {
  static downloadInvoiceBarangKeluarPdf = async (
    _req: Request,
    res: Response<
      { message: string },
      {
        validatedParams: { id: number };
        validatedQuery: { startDate?: string; endDate?: string };
      }
    >,
  ): Promise<void> => {
    try {
      const pelangganId = res.locals.validatedParams.id;
      const { startDate, endDate } = formatRangeDate(res.locals.validatedQuery);

      const service = await TransactionServices.findAllByPelangganForExport({
        pelangganId,
        query: {
          startDate,
          endDate,
        },
      });

      if (!service) {
        res.status(404).json({
          message: "Data riwayat transaksi tidak ditemukan",
        });

        return;
      }

      const doc = generateRiwayatTransaksiPelangganPDF({
        data: service.data,
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="riwayat-transaksi-${service.data.pelanggan.nama}.pdf"`,
      );

      doc.pipe(res);
      doc.end();
    } catch (error) {
      console.error("Gagal mengunduh riwayat transaksi PDF:", error);

      if (!res.headersSent) {
        res.status(500).json({
          message: "Gagal membuat file PDF riwayat transaksi",
        });
      }
    }
  };
}
