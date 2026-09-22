import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
import { endOfDay, startOfDay } from "date-fns";
import {
  ResponseChartMetodePembayaranType,
  ResponseChartType,
  ResponseDaftarLaporanProdukByKategoriType,
  ResponseLaporanProdukByKategoriType,
  ResponseRingkasanStatistikType,
  ResponseStatistikPantauanStokType,
  ResponseStatistikStokDetailKategoriType,
  ResponseStatistikStokModalType,
  ResponseStatistikTopPelangganWithMetaType,
  ResponseStatistikTopProdukWithMetaType,
  ResponseStatistikWithPersentaseType,
} from "../models/statistik.model";
import { StatistikServices } from "../services/statistik.service";
import { ResponseStatistikKebutuhanBarangWithMetaType } from "../models/transaction.model";
import { PaginationType } from "../models/pagination.model";
import { TransactionServices } from "../services/transaction.service";
import { formatRangeDate } from "../helpers/helpers";

export class StatistikControllers {
  private static calculateChange(
    current: number,
    previous: number,
  ): {
    persentase: number;
    trend: "up" | "down" | "same";
  } {
    if (previous === 0) {
      return {
        persentase: current === 0 ? 0 : 100,
        trend: current > 0 ? "up" : current < 0 ? "down" : "same",
      };
    }

    const difference = current - previous;

    return {
      persentase: Number(
        ((Math.abs(difference) / Math.abs(previous)) * 100).toFixed(2),
      ),
      trend: difference > 0 ? "up" : difference < 0 ? "down" : "same",
    };
  }

  private static getPreviousPeriod(startDate: Date, endDate: Date) {
    const MS_PER_DAY = 1000 * 60 * 60 * 24;

    const totalDays =
      Math.floor((endDate.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;

    const previousEndDate = new Date(startDate);
    previousEndDate.setDate(previousEndDate.getDate() - 1);

    const previousStartDate = new Date(previousEndDate);

    previousStartDate.setDate(previousStartDate.getDate() - totalDays + 1);

    return {
      previousStartDate: startOfDay(previousStartDate),
      previousEndDate: endOfDay(previousEndDate),
    };
  }

  // get statistik with persentase
  static async getStatistikWithPersentase(
    startDate: Date,
    endDate: Date,
  ): Promise<ResponseStatistikWithPersentaseType | null> {
    const { previousStartDate, previousEndDate } =
      StatistikControllers.getPreviousPeriod(startDate, endDate);

    const [current, previous] = await Promise.all([
      StatistikServices.statistik({
        startDate,
        endDate,
      }),
      StatistikServices.statistik({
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
        ...StatistikControllers.calculateChange(
          current.totalKasMasuk,
          previous.totalKasMasuk,
        ),
      },

      totalTransaksiSelesai: {
        total: current.totalTransaksiSelesai,
        ...StatistikControllers.calculateChange(
          current.totalTransaksiSelesai,
          previous.totalTransaksiSelesai,
        ),
      },

      totalOmzetSelesai: {
        total: current.totalOmzetSelesai,
        ...StatistikControllers.calculateChange(
          current.totalOmzetSelesai,
          previous.totalOmzetSelesai,
        ),
      },

      rataRataTransaksiSelesai: {
        total: current.rataRataTransaksiSelesai,
        ...StatistikControllers.calculateChange(
          current.rataRataTransaksiSelesai,
          previous.rataRataTransaksiSelesai,
        ),
      },

      totalModalSelesai: {
        total: current.totalModalSelesai,
        ...StatistikControllers.calculateChange(
          current.totalModalSelesai,
          previous.totalModalSelesai,
        ),
      },

      totalLabaSelesai: {
        total: current.totalLabaSelesai,
        ...StatistikControllers.calculateChange(
          current.totalLabaSelesai,
          previous.totalLabaSelesai,
        ),
      },

      totalPiutang: {
        total: current.totalPiutang,
        ...StatistikControllers.calculateChange(
          current.totalPiutang,
          previous.totalPiutang,
        ),
      },

      totalProdukTerjual: {
        total: current.totalProdukTerjual,
        ...StatistikControllers.calculateChange(
          current.totalProdukTerjual,
          previous.totalProdukTerjual,
        ),
      },

      totalItemTerjual: {
        total: current.totalItemTerjual,
        ...StatistikControllers.calculateChange(
          current.totalItemTerjual,
          previous.totalItemTerjual,
        ),
      },

      totalBookingAktif: {
        total: current.totalBookingAktif,
        ...StatistikControllers.calculateChange(
          current.totalBookingAktif,
          previous.totalBookingAktif,
        ),
      },

      totalPotensiOmzetBooking: {
        total: current.totalPotensiOmzetBooking,
        ...StatistikControllers.calculateChange(
          current.totalPotensiOmzetBooking,
          previous.totalPotensiOmzetBooking,
        ),
      },

      totalDpBooking: {
        total: current.totalDpBooking,
        ...StatistikControllers.calculateChange(
          current.totalDpBooking,
          previous.totalDpBooking,
        ),
      },

      totalSisaTagihanBooking: {
        total: current.totalSisaTagihanBooking,
        ...StatistikControllers.calculateChange(
          current.totalSisaTagihanBooking,
          previous.totalSisaTagihanBooking,
        ),
      },

      totalProdukBooking: {
        total: current.totalProdukBooking,
        ...StatistikControllers.calculateChange(
          current.totalProdukBooking,
          previous.totalProdukBooking,
        ),
      },

      totalItemBooking: {
        total: current.totalItemBooking,
        ...StatistikControllers.calculateChange(
          current.totalItemBooking,
          previous.totalItemBooking,
        ),
      },

      totalKerugian: {
        total: current.totalKerugian,
        ...StatistikControllers.calculateChange(
          current.totalKerugian,
          previous.totalKerugian,
        ),
      },

      totalBarangRusak: {
        total: current.totalBarangRusak,
        ...StatistikControllers.calculateChange(
          current.totalBarangRusak,
          previous.totalBarangRusak,
        ),
      },

      totalBarangHilang: {
        total: current.totalBarangHilang,
        ...StatistikControllers.calculateChange(
          current.totalBarangHilang,
          previous.totalBarangHilang,
        ),
      },

      totalRefund: {
        total: current.totalRefund,
        ...StatistikControllers.calculateChange(
          current.totalRefund,
          previous.totalRefund,
        ),
      },

      totalOngkir: {
        total: current.totalOngkir,
        ...StatistikControllers.calculateChange(
          current.totalOngkir,
          previous.totalOngkir,
        ),
      },
    };
  }

  // ringkasan transaksis
  static async ringkasanTransaction(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRingkasanStatistikType | null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: Lowercase<PAYMENT_METHOD_TYPE>;
          statusTempo?: Lowercase<TEMPO_STATUS_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { startDate, endDate, metodePembayaran, statusTempo } =
        res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      // call service
      const service = await StatistikServices.ringkasanStatistikTransaction({
        startDate: startDateTime,
        endDate: endDateTime,
        metodePembayaran:
          metodePembayaran?.toUpperCase() as PAYMENT_METHOD_TYPE,
        statusTempo: statusTempo?.toUpperCase() as TEMPO_STATUS_TYPE,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      // response
      return ResponseResult.success<ResponseRingkasanStatistikType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  //
  static async findStatistikWithPersentaseType(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikWithPersentaseType | null>,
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
      // get query
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const { previousStartDate, previousEndDate } =
        StatistikControllers.getPreviousPeriod(startDateTime, endDateTime);

      const [current, previous] = await Promise.all([
        StatistikServices.statistik({
          startDate: startDateTime,
          endDate: endDateTime,
        }),
        StatistikServices.statistik({
          startDate: previousStartDate,
          endDate: previousEndDate,
        }),
      ]);

      if (!current || !previous) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      const result = await StatistikControllers.getStatistikWithPersentase(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success(result, res);
    } catch (error) {
      next(error);
    }
  }

  // chart omzet
  static async chartOmzet(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartOmzet(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // chart modal
  static async chartModal(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartModal(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // chart kas masuk
  static async chartKasMasuk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartKasMasuk(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // chart kerugian
  static async chartKerugian(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartKerugian(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  static async chartLaba(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartLaba(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  static async chartProduk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartProduk(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // barang rusak
  static async chartBarangRusak(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartBarangRusak(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // chart barang hilang
  static async chartBarangHilang(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartBarangHilang(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  static async chartItem(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartItem(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // chart metode pembayaran
  static async chartMetodePembayaran(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartMetodePembayaranType[] | null>,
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
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.chartMetodePembayaran(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartMetodePembayaranType[] | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statistik top pelanggan
  static async statistikTopPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikTopPelangganWithMetaType | null>,
      {
        validatedQuery: Pick<PaginationType, "limit" | "page" | "search"> & {
          startDate?: string;
          endDate?: string;
          sortTotalTransaksi?: "desc" | "asc";
          sortTotalNilaiTransaksi?: "desc" | "asc";
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const {
        page,
        limit,
        search,
        startDate,
        endDate,
        sortTotalNilaiTransaksi,
        sortTotalTransaksi,
      } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikServices.statistikTopPelanggan({
        page,
        limit,
        search,
        startDate: startDateTime,
        endDate: endDateTime,
        sortTotalNilaiTransaksi,
        sortTotalTransaksi,
      });

      return ResponseResult.success<ResponseStatistikTopPelangganWithMetaType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statistik top produk
  static async statistikTopProduk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikTopProdukWithMetaType | null>,
      {
        validatedQuery: Pick<PaginationType, "page" | "limit" | "search"> & {
          startDate?: string;
          endDate?: string;
          kategori?: number;
          sortQty?: "desc" | "asc";
          sortOmzet?: "desc" | "asc";
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const {
        page,
        limit,
        search,
        sortOmzet,
        sortQty,
        kategori,
        startDate,
        endDate,
      } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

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

      const result = await StatistikServices.statistikTopProduk(query);

      return ResponseResult.success(result, res);
    } catch (error) {
      next(error);
    }
  }

  // get kebutuhan barang
  static async kebutuhanBarangBookingWithMeta(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikKebutuhanBarangWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          kategori?: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { kategori, limit, page, search, sort } = res.locals.validatedQuery;

      const service = await TransactionServices.kebutuhanBarangWithMeta({
        limit,
        page,
        search,
        sort,
        kategori,
      });

      return ResponseResult.success<ResponseStatistikKebutuhanBarangWithMetaType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statistik pantauan stok
  static async statistikPantauanStok(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikPantauanStokType | null>,
      {
        validatedQuery: {
          kategori?: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { kategori } = res.locals.validatedQuery;

      const service = await StatistikServices.statistikPantauanStok({
        kategori,
      });

      return ResponseResult.success<ResponseStatistikPantauanStokType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async statistikStokModal(
    _req: Request,
    res: Response<ResponseStructure<ResponseStatistikStokModalType | null>>,
    next: NextFunction,
  ) {
    try {
      const result = await StatistikServices.statistikStokModal();

      return ResponseResult.success<ResponseStatistikStokModalType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // statistik stok modal
  static async statistikStokModalDetailKategori(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikStokDetailKategoriType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: kategori } = res.locals.validatedParams;

      const result =
        await StatistikServices.statistikStokModalDetailKategori(kategori);

      return ResponseResult.success<ResponseStatistikStokDetailKategoriType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // laporan penjualan produk
  static async laporanPenjualanProduk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseLaporanProdukByKategoriType | null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
          sortQty?: "asc" | "desc";
          sortOmzet?: "asc" | "desc";
          sortLaba?: "asc" | "desc";
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { startDate, endDate, sortQty, sortOmzet, sortLaba } =
        res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const service = await StatistikServices.laporanPenjualanProduk({
        startDate: startDateTime,
        endDate: endDateTime,
        sortQty,
        sortOmzet,
        sortLaba,
      });

      return ResponseResult.success<ResponseLaporanProdukByKategoriType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  static async laporanPenjualanProdukByKategori(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseDaftarLaporanProdukByKategoriType | null>,
      {
        validatedParams: {
          id: number;
        };
        validatedQuery: {
          startDate?: string;
          endDate?: string;
          sortQty?: "asc" | "desc";
          sortOmzet?: "asc" | "desc";
          sortLaba?: "asc" | "desc";
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id: kategoriId } = res.locals.validatedParams;

      const { startDate, endDate, sortQty, sortOmzet, sortLaba } =
        res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const service = await StatistikServices.laporanPenjualanProdukByKategori({
        kategoriId,
        startDate: startDateTime,
        endDate: endDateTime,
        sortQty,
        sortOmzet,
        sortLaba,
      });

      return ResponseResult.success<ResponseDaftarLaporanProdukByKategoriType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
