import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
} from "../types/constant.types";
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

      console.log("current", current);
      console.log("previous", previous);

      const result: ResponseStatistikWithPersentaseType = {
        totalTransaksi: {
          total: current.totalTransaksi,
          ...StatistikControllers.calculateChange(
            current.totalTransaksi,
            previous.totalTransaksi,
          ),
        },

        totalOmzet: {
          total: current.totalOmzet,
          ...StatistikControllers.calculateChange(
            current.totalOmzet,
            previous.totalOmzet,
          ),
        },

        totalRataRataTransaksi: {
          total: current.totalRataRataTransaksi,
          ...StatistikControllers.calculateChange(
            current.totalRataRataTransaksi,
            previous.totalRataRataTransaksi,
          ),
        },

        totalModal: {
          total: current.totalModal,
          ...StatistikControllers.calculateChange(
            current.totalModal,
            previous.totalModal,
          ),
        },

        totalLaba: {
          total: current.totalLaba,
          ...StatistikControllers.calculateChange(
            current.totalLaba,
            previous.totalLaba,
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
