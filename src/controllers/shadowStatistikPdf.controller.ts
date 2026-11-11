import { NextFunction, Request, Response } from "express";
import { formatDate } from "date-fns";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { formatRangeDate, formatTanggalPanjang } from "../helpers/date";
import { StatistikServices } from "../services/statistik.service";
import { generateStatistikDashboardPDF } from "../services/statistikAllPdf.service";
import { StatistikControllers } from "./statistik.controller";
import { generateStatistikBookingDashboardPDF } from "../services/statistikBookingPdf.service";
import { TransactionServices } from "../services/transaction.service";
import { ShadowStatistikServices } from "../services/shadowStatistik.service";
import { generateTopProdukPDF } from "../services/laporanTopProduk.service";
import { generateTopPelangganPDF } from "../services/laporanTopPelangganservice";

export class StatistikPdfShadowControllers {
  // EXPORT SELURUH STATISTIK SHADOW
  static async exportAllShadow(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowFeatureId } = res.locals.validatedParams;
      const { startDate, endDate } = formatRangeDate(res.locals.validatedQuery);

      const statistik = await StatistikControllers.getStatistikWithPersentase(
        startDate,
        endDate,
        shadowFeatureId,
      );

      if (!statistik) {
        return ResponseResult.notFound(res, "Data statistik tidak ditemukan");
      }

      const chartOmzet = await ShadowStatistikServices.chartShadowOmzet(
        shadowFeatureId,
        startDate,
        endDate,
      );

      const chartModal = await ShadowStatistikServices.chartShadowModal(
        shadowFeatureId,
        startDate,
        endDate,
      );

      const chartLaba = await ShadowStatistikServices.chartShadowLaba(
        shadowFeatureId,
        startDate,
        endDate,
      );

      const chartKasMasuk = await ShadowStatistikServices.chartShadowKasMasuk(
        shadowFeatureId,
        startDate,
        endDate,
      );

      const chartTopPelanggan =
        await ShadowStatistikServices.statistikShadowTopPelanggan(
          shadowFeatureId,
          {
            page: 1,
            limit: 5,
            search: undefined,
            startDate,
            endDate,
            sortTotalTransaksi: "desc",
            sortTotalNilaiTransaksi: "desc",
          },
        );

      const chartTopProduk =
        await ShadowStatistikServices.statistikShadowTopProduk(
          shadowFeatureId,
          {
            page: 1,
            limit: 5,
            search: undefined,
            kategori: undefined,
            sortQty: "desc",
            sortOmzet: "desc",
            startDate,
            endDate,
          },
        );

      const doc = generateStatistikDashboardPDF({
        startDate,
        endDate,
        statistik,
        chartOmzet: chartOmzet ?? undefined,
        chartModal: chartModal ?? undefined,
        chartLaba: chartLaba ?? undefined,
        chartKasMasuk: chartKasMasuk ?? undefined,
        topPelanggan: chartTopPelanggan ?? undefined,
        topProduk: chartTopProduk ?? undefined,
        chartProdukTerjual: undefined,
        metodePembayaran: undefined,
        chartKerugian: undefined,
        chartItemTerjual: undefined,
        chartBarangRusak: undefined,
        chartBarangHilang: undefined,
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="statistik-shadow-${shadowFeatureId}-${formatDate(
          startDate,
          "yyyy-MM-dd",
        )} - ${formatDate(endDate, "yyyy-MM-dd")}.pdf"`,
      );

      doc.pipe(res);
      doc.end();
    } catch (error) {
      next(error);
    }
  }

  // EXPORT STATISTIK BOOKING
  static async exportBooking(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { startDate, endDate } = formatRangeDate(res.locals.validatedQuery);

      const statistik = await StatistikServices.statistik({
        startDate,
        endDate,
      });

      if (!statistik) {
        return ResponseResult.notFound(
          res,
          "Data statistik booking tidak ditemukan",
        );
      }

      const produkBooking = await TransactionServices.kebutuhanBarangWithMeta(
        {},
        true,
      );

      let totalProdukPerluRestock = 0;
      let totalKebutuhanStok = 0;

      for (const item of produkBooking?.data ?? []) {
        totalKebutuhanStok += item.totalKebutuhanStok;

        if (item.totalKebutuhanStok > 0) {
          totalProdukPerluRestock++;
        }
      }

      const doc = generateStatistikBookingDashboardPDF({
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
        produkBooking: produkBooking?.data ?? undefined,
        startDate: formatTanggalPanjang(startDate),
        endDate: formatTanggalPanjang(endDate),
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="statistik-booking-${formatDate(
          startDate,
          "yyyy-MM-dd",
        )} - ${formatDate(endDate, "yyyy-MM-dd")}.pdf"`,
      );

      doc.pipe(res);
      doc.end();
    } catch (error) {
      next(error);
    }
  }

  // EXPORT LAPORAN PRODUK TERATAS
  static async exportLaporanTopProduk(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: { id: number };
        validatedQuery: {
          startDate: string;
          endDate: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowId } = res.locals.validatedParams;

      const { startDate, endDate } = formatRangeDate(res.locals.validatedQuery);

      const topProduk = await ShadowStatistikServices.statistikShadowTopProduk(
        shadowId,
        {
          startDate,
          endDate,
        },
        true,
      );

      if (!topProduk) {
        return ResponseResult.notFound(
          res,
          "Data laporan produk tidak ditemukan",
        );
      }

      const doc = generateTopProdukPDF({
        produk: topProduk.data ?? undefined,
        startDate: formatTanggalPanjang(startDate),
        endDate: formatTanggalPanjang(endDate),
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        'attachment; filename="top-produk.pdf"',
      );

      doc.pipe(res);
      doc.end();
    } catch (error) {
      next(error);
    }
  }

  // EXPORT LAPORAN PELANGGAN TERATAS
  static async exportLaporanTopPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: { id: number };
        validatedQuery: {
          startDate: string;
          endDate: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowId } = res.locals.validatedParams;

      const { startDate, endDate } = formatRangeDate(res.locals.validatedQuery);

      const topPelanggan =
        await ShadowStatistikServices.statistikShadowTopPelanggan(
          shadowId,
          {
            startDate,
            endDate,
          },
          true,
        );

      if (!topPelanggan) {
        return ResponseResult.notFound(
          res,
          "Data laporan pelanggan tidak ditemukan",
        );
      }

      const doc = generateTopPelangganPDF({
        pelanggan: topPelanggan.data ?? undefined,
        startDate: formatTanggalPanjang(startDate),
        endDate: formatTanggalPanjang(endDate),
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        'attachment; filename="top-pelanggan.pdf"',
      );

      doc.pipe(res);
      doc.end();
    } catch (error) {
      next(error);
    }
  }
}
