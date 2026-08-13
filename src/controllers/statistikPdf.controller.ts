import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { formatRangeDate } from "../helpers/helpers";
import { StatistikServices } from "../services/statistik.service";
import { generateStatistikDashboardPDF } from "../services/statistikAllPdf.service";
import { StatistikControllers } from "./statistik.controller";
import { formatDate } from "date-fns";
import { generateStatistikBookingDashboardPDF } from "../services/statistikBookingPdf.service";
import { TransactionServices } from "../services/transaction.service";
import { formatTanggalPanjang } from "../services/invoiceBarangMasukPdf.service";
import { ProdukServices } from "../services/produk.service";
import { generatePantauanStokPDF } from "../services/statistikLaporanStokPdf.service";
import { generateTopProdukPDF } from "../services/laporanTopProduk.service";
import { generateTopPelangganPDF } from "../services/laporanTopPelangganservice";

export class StatistikPdfControllers {
  // export all
  static async exportAll(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedQuery: { startDate?: string; endDate?: string } }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
      const { startDate: rawStartDate, endDate: rawEndDate } =
        res.locals.validatedQuery;

      const { startDate, endDate } = formatRangeDate({
        startDate: rawStartDate,
        endDate: rawEndDate,
      });

      const statistik = await StatistikControllers.getStatistikWithPersentase(
        startDate,
        endDate,
      );

      if (!statistik)
        return ResponseResult.notFound(res, "Data tidak ditemukan");

      //   chart omzet
      const chartOmzet = await StatistikServices.chartOmzet(startDate, endDate);

      //   chart modal
      const chartModal = await StatistikServices.chartModal(startDate, endDate);

      //   chart laba
      const chartLaba = await StatistikServices.chartLaba(startDate, endDate);

      //   chart kas masuk
      const chartKasMasuk = await StatistikServices.chartKasMasuk(
        startDate,
        endDate,
      );

      //   chart kerugian
      const chartKerugian = await StatistikServices.chartKerugian(
        startDate,
        endDate,
      );

      //   chart produk terjual
      const chartProdukTerjual = await StatistikServices.chartProduk(
        startDate,
        endDate,
      );

      //   chart item terjual
      const chartItemTerjual = await StatistikServices.chartItem(
        startDate,
        endDate,
      );

      //   chart barang rusak
      const chartBarangRusak = await StatistikServices.chartBarangRusak(
        startDate,
        endDate,
      );

      // chart barang hilang
      const chartBarangHilang = await StatistikServices.chartBarangHilang(
        startDate,
        endDate,
      );

      //   chart metode pembayaran
      const chartMetodePembayaran =
        await StatistikServices.chartMetodePembayaran(startDate, endDate);

      //   chart top pelanggan
      const chartTopPelanggan = await StatistikServices.statistikTopPelanggan({
        startDate,
        endDate,
        limit: 5,
      });

      //   chart top produk
      const chartTopProduk = await StatistikServices.statistikTopProduk({
        startDate,
        endDate,
        limit: 5,
      });

      const doc = generateStatistikDashboardPDF({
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

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="statistik-${formatDate(startDate, "yyyy-MM-dd")} - ${formatDate(endDate, "yyyy-MM-dd")}.pdf"`,
      );

      doc.pipe(res);

      doc.end();
    } catch (error) {
      next(error);
    }
  }

  //   booking
  static async exportBooking(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedQuery: { startDate?: string; endDate?: string } }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
      const { startDate: rawStartDate, endDate: rawEndDate } =
        res.locals.validatedQuery;

      const { startDate, endDate } = formatRangeDate({
        startDate: rawStartDate,
        endDate: rawEndDate,
      });

      const statistik = await StatistikServices.statistik({
        startDate,
        endDate,
      });

      if (!statistik)
        return ResponseResult.notFound(res, "Data tidak ditemukan");

      const produkBooking = await TransactionServices.kebutuhanBarangWithMeta(
        {},
        true,
      );

      let totalProdukPerluRestock = 0;
      let totalKebutuhanStok = 0;

      for (const item of produkBooking?.data || []) {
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
        produkBooking: produkBooking.data ?? undefined,
        startDate: formatTanggalPanjang(startDate), // <-- tambahkan ini, dari parameter yang kamu terima di controller
        endDate: formatTanggalPanjang(endDate), // <-- tambahkan ini
      });
      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="statistik-booking-${formatDate(startDate, "yyyy-MM-dd")} - ${formatDate(endDate, "yyyy-MM-dd")}.pdf"`,
      );

      doc.pipe(res);

      doc.end();
    } catch (error) {
      next(error);
    }
  }

  // laporan stok
  static async exportLaporanStok(
    _req: Request,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const statistikPantauanStok =
        await StatistikServices.statistikPantauanStok({});

      //   daftar produk
      const daftarProduk = await ProdukServices.pantauanStok({}, true);

      if (!daftarProduk)
        return ResponseResult.notFound(res, "Data tidak ditemukan");

      const doc = generatePantauanStokPDF({
        produk: daftarProduk?.data ?? undefined,
        summary: {
          produkRestock: statistikPantauanStok?.produkRestock ?? 0,
          totalItemRestock: statistikPantauanStok?.totalItemRestock ?? 0,
        },
      });
      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="pantauan-stok.pdf"`,
      );

      doc.pipe(res);

      doc.end();
    } catch (error) {
      next(error);
    }
  }

  // laporan top produk
  static async exportLaporanTopProduk(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedQuery: { startDate: string; endDate: string } }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { startDate: rawStartDate, endDate: rawEndDate } =
        res.locals.validatedQuery;

      const { endDate, startDate } = formatRangeDate({
        startDate: rawStartDate,
        endDate: rawEndDate,
      });
      //   daftar produk
      const topProduk = await StatistikServices.statistikTopProduk(
        {
          startDate,
          endDate,
        },
        true,
      );

      if (!topProduk)
        return ResponseResult.notFound(res, "Data tidak ditemukan");

      const doc = generateTopProdukPDF({
        produk: topProduk?.data ?? undefined,
        startDate: formatTanggalPanjang(startDate), // <-- tambahkan ini, dari parameter yang kamu terima di controller
        endDate: formatTanggalPanjang(endDate),
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="top-produk.pdf"`,
      );

      doc.pipe(res);

      doc.end();
    } catch (error) {
      next(error);
    }
  }

  // laporan top pelanggan
  static async exportLaporanTopPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      { validatedQuery: { startDate: string; endDate: string } }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { startDate: rawStartDate, endDate: rawEndDate } =
        res.locals.validatedQuery;

      const { endDate, startDate } = formatRangeDate({
        startDate: rawStartDate,
        endDate: rawEndDate,
      });

      //   daftar pelanggan
      const topPelanggan = await StatistikServices.statistikTopPelanggan(
        {
          startDate,
          endDate,
        },
        true,
      );

      if (!topPelanggan)
        return ResponseResult.notFound(res, "Data tidak ditemukan");

      const doc = generateTopPelangganPDF({
        pelanggan: topPelanggan?.data ?? undefined,
        startDate: formatTanggalPanjang(startDate),
        endDate: formatTanggalPanjang(endDate),
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="top-pelanggan.pdf"`,
      );

      doc.pipe(res);

      doc.end();
    } catch (error) {
      next(error);
    }
  }
}
