import { NextFunction, Request, Response } from "express";
import {
  RequestCreateStockOpnameType,
  RequestUpdateStockOpnameType,
  ResponseDaftarProdukStockOpnameType,
  ResponseStockOpnameType,
  ResponseStockOpnameWithStatistikType,
  ResponseStockOpnameWithDetailType,
  ResponseStockOpnameWithMetaType,
  ResponseStockOpnameForCancelPostedType,
} from "../models/stockOpname.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { StockOpnameServices } from "../services/stockOpname.service";
import { PaginationType } from "../models/pagination.model";
import { AuthRequest } from "../types/request.type";
import { formatRangeDate } from "../helpers/date";
import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";

export class StockOpnameControllers {
  // CREATE
  static async create(
    req: AuthRequest<{}, {}, RequestCreateStockOpnameType>,
    res: Response<ResponseStructure<ResponseStockOpnameType | null>>,
    next: NextFunction,
  ) {
    try {
      const { tanggalOpname, keterangan } = req.body;
      const { id } = req.data!;

      const getLastNumber =
        await StockOpnameServices.findLastTodayStockOpname();

      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      const service = await StockOpnameServices.create({
        adminOpnameId: id,
        tanggalOpname,
        keterangan,
        kodeReferensi,
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat stok opname");
      }

      return ResponseResult.success(
        service,
        res,
        201,
        "Stok opname berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  static async update(
    req: Request<{}, {}, RequestUpdateStockOpnameType>,
    res: Response<
      ResponseStructure<ResponseStockOpnameType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const status = await StockOpnameServices.getStatusById(id);

      if (!status) {
        return ResponseResult.error(res, 404, "Stok opname tidak ditemukan");
      }

      if (
        status !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Stok opname tidak dapat diubah pada status ini",
        );
      }

      const service = await StockOpnameServices.update({
        id,
        req: req.body,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Stok opname berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({
          endDate,
          startDate,
        });

      const service = await StockOpnameServices.findAll({
        limit,
        page,
        search,
        sort,
        endDate: endDateValidated,
        startDate: startDateValidated,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data stok opname berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL WITH AUTHOR
  static async findAllWithAuthor(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({
          endDate,
          startDate,
        });

      const service = await StockOpnameServices.findAllWithAuthor({
        limit,
        page,
        search,
        sort,
        endDate: endDateValidated,
        startDate: startDateValidated,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data stok opname berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL BY AUTHOR
  static async findAllByAuthor(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const id = req.data?.id;

      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({
          startDate,
          endDate,
        });

      const service = await StockOpnameServices.findAllByAuthor({
        authorId: id!,
        query: {
          limit,
          page,
          search,
          sort,
          endDate: endDateValidated,
          startDate: startDateValidated,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data stok opname berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE
  static async delete(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const findStockOpname = await StockOpnameServices.findDetail(id);

      if (!findStockOpname) {
        return ResponseResult.error(res, 404, "Stok opname tidak ditemukan");
      }

      if (
        findStockOpname.status === STATUS_STOCK_OPNAME_TYPE.APPROVED ||
        findStockOpname.status === STATUS_STOCK_OPNAME_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Stok opname tidak dapat dihapus pada status ini",
        );
      }

      const service = await StockOpnameServices.delete(id);

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus stok opname");
      }

      return ResponseResult.successNoContent(
        res,
        "Stok opname berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }

  // POSTED
  static async posted(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithDetailType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const verifiedById = req.data?.id;

      if (!verifiedById) {
        return ResponseResult.error(res, 401, "Pengguna tidak terautentikasi");
      }

      const posted = await StockOpnameServices.posted({
        stockOpnameId: id,
        verifiedById,
      });

      if (!posted) {
        return ResponseResult.error(res, 400, "Gagal memposting stok opname");
      }

      return ResponseResult.success<ResponseStockOpnameWithDetailType | null>(
        posted,
        res,
        200,
        "Stok opname berhasil diposting",
      );
    } catch (error) {
      next(error);
    }
  }

  // CANCEL POSTED
  static async cancelPosted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameForCancelPostedType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await StockOpnameServices.cancelPosted(id);

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal membatalkan posting stok opname",
        );
      }

      return ResponseResult.success<ResponseStockOpnameForCancelPostedType | null>(
        service,
        res,
        200,
        "Posting stok opname berhasil dibatalkan",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND DETAIL
  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseStockOpnameWithStatistikType | null>,
      {
        validatedParams: {
          id: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await StockOpnameServices.findDetail(id);

      if (!service) {
        return ResponseResult.error(res, 404, "Stok opname tidak ditemukan");
      }

      return ResponseResult.success<ResponseStockOpnameWithStatistikType | null>(
        service,
        res,
        200,
        "Detail stok opname berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  static async findDetailDaftarProdukStockOpname(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseDaftarProdukStockOpnameType | null>,
      {
        validatedParams: {
          id: number;
        };
        validatedQuery: Pick<PaginationType, "page" | "limit" | "sort">;
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const { limit, page, sort } = res.locals.validatedQuery;

      const service = await StockOpnameServices.findDetailGetDaftarProduk({
        id,
        query: {
          limit,
          page,
          sort,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 404, "Stok opname tidak ditemukan");
      }

      return ResponseResult.success<ResponseDaftarProdukStockOpnameType | null>(
        service,
        res,
        200,
        "Detail stok opname berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }
}
