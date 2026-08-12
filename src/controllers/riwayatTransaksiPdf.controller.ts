import { endOfDay, format, startOfDay } from "date-fns";
import { Request, Response } from "express";
import { TransactionServices } from "../services/transaction.service";
import { generateRiwayatTransaksiPelangganPDF } from "../services/riwayatTransaksiPdf.service";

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

      const { endDate, startDate } = res.locals.validatedQuery;

      const startDateTime = startOfDay(
        startDate ||
          format(
            new Date(
              new Date().getFullYear(),
              new Date().getMonth() - 1,
              new Date().getDate(),
            ),
            "yyyy-MM-dd",
          ),
      );

      const endDateTime = endOfDay(endDate || format(new Date(), "yyyy-MM-dd"));

      const service = await TransactionServices.findAllByPelangganForExport({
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
      console.error("Error download riwayat transaksi masuk PDF:", error);

      if (!res.headersSent) {
        res.status(500).json({
          message: "Gagal membuat PDF riwayat transaksi",
        });
      }
    }
  };
}
