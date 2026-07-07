import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PAYMENT_METHOD_TYPE } from "../types/constant.types";
import { endOfDay, format, startOfDay } from "date-fns";
import {
  ResponseChartMetodePembayaranType,
  ResponseChartType,
  ResponseRingkasanStatistikType,
  ResponseStatistikTopPelangganType,
  ResponseStatistikTopProdukType,
  ResponseStatistikWithPersentaseType,
} from "../models/statistik.model";
import { StatistikServices } from "../services/statistik.service";

export class StatistikControllers {
  private static calculatePercentage(
    current: number,
    previous: number,
  ): number {
    if (previous === 0) {
      if (current === 0) return 0;

      // Aturan bisnis
      return current > 0 ? 100 : -100;
    }

    return Number((((current - previous) / previous) * 100).toFixed(2));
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

  // ringkasan transaksis
  static async ringkasanTransaction(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseRingkasanStatistikType | null>,
      {
        validatedQuery: {
          startDate?: string;
          endDate?: string;
          metodePembayaran?: PAYMENT_METHOD_TYPE;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { startDate, endDate, metodePembayaran } =
        res.locals.validatedQuery;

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

      console.log(startDate);
      console.log(typeof startDate);

      console.log(startDateTime);
      console.log(startDateTime.toISOString());

      // call service
      const service = await StatistikServices.ringkasanStatistik({
        startDate: startDateTime,
        endDate: endDateTime,
        metodePembayaran,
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

      const { previousStartDate, previousEndDate } =
        StatistikControllers.getPreviousPeriod(startDateTime, endDateTime);

      const [current, previous] = await Promise.all([
        StatistikServices.ringkasanStatistik({
          startDate: startDateTime,
          endDate: endDateTime,
        }),
        StatistikServices.ringkasanStatistik({
          startDate: previousStartDate,
          endDate: previousEndDate,
        }),
      ]);

      if (!current || !previous) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      const result: ResponseStatistikWithPersentaseType = {
        totalTransaksi: {
          total: current.totalTransaksi,
          persentase: StatistikControllers.calculatePercentage(
            current.totalTransaksi,
            previous.totalTransaksi,
          ),
        },

        totalOmzet: {
          total: current.totalOmzet,
          persentase: StatistikControllers.calculatePercentage(
            current.totalOmzet,
            previous.totalOmzet,
          ),
        },

        totalRataRataTransaksi: {
          total: current.totalRataRataTransaksi,
          persentase: StatistikControllers.calculatePercentage(
            current.totalRataRataTransaksi,
            previous.totalRataRataTransaksi,
          ),
        },

        totalModal: {
          total: current.totalModal,
          persentase: StatistikControllers.calculatePercentage(
            current.totalModal,
            previous.totalModal,
          ),
        },

        totalLaba: {
          total: current.totalLaba,
          persentase: StatistikControllers.calculatePercentage(
            current.totalLaba,
            previous.totalLaba,
          ),
        },

        totalPiutang: {
          total: current.totalPiutang,
          persentase: StatistikControllers.calculatePercentage(
            current.totalPiutang,
            previous.totalPiutang,
          ),
        },

        totalProdukTerjual: {
          total: current.totalProdukTerjual,
          persentase: StatistikControllers.calculatePercentage(
            current.totalProdukTerjual,
            previous.totalProdukTerjual,
          ),
        },

        totalItemTerjual: {
          total: current.totalItemTerjual,
          persentase: StatistikControllers.calculatePercentage(
            current.totalItemTerjual,
            previous.totalItemTerjual,
          ),
        },

        totalKerugian: {
          total: current.totalKerugian,
          persentase: StatistikControllers.calculatePercentage(
            current.totalKerugian,
            previous.totalKerugian,
          ),
        },

        totalBarangRusak: {
          total: current.totalBarangRusak,
          persentase: StatistikControllers.calculatePercentage(
            current.totalBarangRusak,
            previous.totalBarangRusak,
          ),
        },

        totalBarangHilang: {
          total: current.totalBarangHilang,
          persentase: StatistikControllers.calculatePercentage(
            current.totalBarangHilang,
            previous.totalBarangHilang,
          ),
        },
      };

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

      const result = await StatistikServices.chartModal(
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

      const result = await StatistikServices.chartProduk(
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
      ResponseStructure<ResponseStatistikTopPelangganType[] | null>,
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

      const result = await StatistikServices.statistikTopPelanggan(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseStatistikTopPelangganType[] | null>(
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
      ResponseStructure<ResponseStatistikTopProdukType[] | null>,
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

      const result = await StatistikServices.statistikTopProduk(
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseStatistikTopProdukType[] | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
