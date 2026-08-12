import { endOfDay, format, startOfDay } from "date-fns";
import { Request, Response } from "express";
import { TransactionServices } from "../services/transaction.service";
import { generateRiwayatTransaksiPelangganExcel } from "../services/riwayatTransaksiExcel.service";

export class RiwayatTransaksiExcelControllers {
  static downloadInvoiceBarangKeluarExcel = async (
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

      const excelBuffer = await generateRiwayatTransaksiPelangganExcel({
        data: service.data,
      });

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="riwayat-transaksi-${service.data.pelanggan.nama}.xlsx"`,
      );

      res.setHeader("Content-Length", excelBuffer.byteLength);

      res.end(excelBuffer);
    } catch (error) {
      console.error("Error download riwayat transaksi Excel:", error);

      if (!res.headersSent) {
        res.status(500).json({
          message: "Gagal membuat Excel riwayat transaksi",
        });
      }
    }
  };
}
