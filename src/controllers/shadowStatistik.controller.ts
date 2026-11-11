import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { ResponseStatistikTempoType } from "../models/tempo.model";
import {
  ResponseChartType,
  ResponseDaftarLaporanProdukByKategoriType,
  ResponseLaporanProdukByKategoriType,
  ResponseStatistikTopPelangganWithMetaType,
  ResponseStatistikTopProdukWithMetaType,
  ResponseStatistikWithPersentaseType,
} from "../models/statistik.model";
import { formatRangeDate } from "../helpers/date";
import { StatistikControllers } from "./statistik.controller";
import { ShadowStatistikServices } from "../services/shadowStatistik.service";
import { PaginationType } from "../models/pagination.model";

export class ShadowStatistikControllers {
  // STATISTIK TEMPO
  static async tempoStatistik(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikTempoType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowId } = res.locals.validatedParams;

      const service = await ShadowStatistikServices.tempoStatistik({
        shadowFeatureId: shadowId,
      });

      return ResponseResult.success<ResponseStatistikTempoType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // STATISTIK DENGAN PERSENTASE
  static async findShadowStatistikWithPersentaseType(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikWithPersentaseType | null>,
      {
        validatedParams: { id: number };
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowId } = res.locals.validatedParams;
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await StatistikControllers.getStatistikWithPersentase(
        startDateTime,
        endDateTime,
        shadowId,
      );

      if (result === null) {
        return ResponseResult.error(res, 400, "Data transaksi tidak ditemukan");
      }

      return ResponseResult.success(result, res);
    } catch (error) {
      next(error);
    }
  }

  // GRAFIK OMZET
  static async chartShadowOmzet(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
      {
        validatedParams: { id: number };
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowId } = res.locals.validatedParams;
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await ShadowStatistikServices.chartShadowOmzet(
        shadowId,
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // GRAFIK KAS MASUK
  static async chartKasMasuk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
      {
        validatedParams: { id: number };
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowFeatureId } = res.locals.validatedParams;
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await ShadowStatistikServices.chartShadowKasMasuk(
        shadowFeatureId,
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // GRAFIK MODAL
  static async chartModal(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
      {
        validatedParams: { id: number };
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowFeatureId } = res.locals.validatedParams;
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await ShadowStatistikServices.chartShadowModal(
        shadowFeatureId,
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // GRAFIK LABA
  static async chartLaba(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseChartType[] | null>,
      {
        validatedParams: { id: number };
        validatedQuery: {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id: shadowFeatureId } = res.locals.validatedParams;
      const { startDate, endDate } = res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const result = await ShadowStatistikServices.chartShadowLaba(
        shadowFeatureId,
        startDateTime,
        endDateTime,
      );

      return ResponseResult.success<ResponseChartType[] | null>(result, res);
    } catch (error) {
      next(error);
    }
  }

  // STATISTIK PELANGGAN TERATAS
  static async statistikTopPelanggan(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikTopPelangganWithMetaType | null>,
      {
        validatedParams: { id: number };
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
      const { id: shadowId } = res.locals.validatedParams;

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

      const result = await ShadowStatistikServices.statistikShadowTopPelanggan(
        shadowId,
        {
          page,
          limit,
          search,
          startDate: startDateTime,
          endDate: endDateTime,
          sortTotalNilaiTransaksi,
          sortTotalTransaksi,
        },
      );

      return ResponseResult.success<ResponseStatistikTopPelangganWithMetaType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // STATISTIK PRODUK TERATAS
  static async statistikTopProduk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStatistikTopProdukWithMetaType | null>,
      {
        validatedParams: { id: number };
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
      const { id: shadowFeatureId } = res.locals.validatedParams;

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

      const result = await ShadowStatistikServices.statistikShadowTopProduk(
        shadowFeatureId,
        {
          page,
          limit,
          search,
          kategori,
          sortOmzet,
          sortQty,
          startDate: startDateTime,
          endDate: endDateTime,
        },
      );

      return ResponseResult.success<ResponseStatistikTopProdukWithMetaType | null>(
        result,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // LAPORAN PENJUALAN PRODUK
  static async laporanPenjualanProduk(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseLaporanProdukByKategoriType | null>,
      {
        validatedParams: { id: number };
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
      const { id: shadowFeatureId } = res.locals.validatedParams;

      const { startDate, endDate, sortQty, sortOmzet, sortLaba } =
        res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const service =
        await ShadowStatistikServices.laporanShadowPenjualanProduk(
          shadowFeatureId,
          {
            startDate: startDateTime,
            endDate: endDateTime,
            sortQty,
            sortOmzet,
            sortLaba,
          },
        );

      return ResponseResult.success<ResponseLaporanProdukByKategoriType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // LAPORAN PENJUALAN PRODUK BERDASARKAN KATEGORI
  static async laporanPenjualanProdukByKategori(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseDaftarLaporanProdukByKategoriType | null>,
      {
        validatedParams: {
          kategoriId: number;
          shadowId: number;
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
      const { kategoriId, shadowId } = res.locals.validatedParams;

      const { startDate, endDate, sortQty, sortOmzet, sortLaba } =
        res.locals.validatedQuery;

      const { startDate: startDateTime, endDate: endDateTime } =
        formatRangeDate({ startDate, endDate });

      const service =
        await ShadowStatistikServices.laporanShadowPenjualanProdukByKategori(
          shadowId,
          {
            kategoriId,
            startDate: startDateTime,
            endDate: endDateTime,
            sortQty,
            sortOmzet,
            sortLaba,
          },
        );

      return ResponseResult.success<ResponseDaftarLaporanProdukByKategoriType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }
}
