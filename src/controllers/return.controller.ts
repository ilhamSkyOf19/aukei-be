import type { NextFunction, Request, Response } from "express";
import {
  RequestAddReturnDetailByIdType,
  RequestAddReturnDetailType,
  ParamsDeleteReturnDetailType,
  ParamsUpdateReturnDetailType,
  RequestUpdateReturnDetailType,
  ResponseReturnDetailType,
  ResponsePengajuanReturnType,
  ResponseDataReturBarangDetailType,
  ResponseFindAllReturnType,
  ResponseReturnForByIdType,
  ResponseUpdateReturnDetailType,
  ResponseAddReturnDetailType,
} from "../models/return.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { AuthRequest } from "../types/request.type";
import { RETURN_STATUS } from "../types/constant.types";
import { PaginationType } from "../models/pagination.model";
import { ReturnServices } from "../services/return.service";

export class ReturnControllers {
  // Tambahkan detail return
  static async addReturnDetail(
    req: AuthRequest<{}, {}, RequestAddReturnDetailType>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const createdById = req.data?.id!;

      const result = await ReturnServices.addReturnDetail(
        req.body,
        createdById,
      );

      return ResponseResult.success(
        result,
        res,
        201,
        "Produk berhasil ditambahkan ke daftar return",
      );
    } catch (error) {
      next(error);
    }
  }

  // Tambahkan detail return berdasarkan ID
  static async addReturnDetailById(
    req: AuthRequest<{}, {}, RequestAddReturnDetailByIdType>,
    res: Response<ResponseStructure<ResponseAddReturnDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      const createdById = req.data?.id!;

      const result = await ReturnServices.addReturnDetailById(
        req.body,
        createdById,
      );

      return ResponseResult.success<ResponseAddReturnDetailType>(
        result,
        res,
        201,
        "Produk berhasil ditambahkan ke daftar return",
      );
    } catch (error) {
      next(error);
    }
  }

  // Hapus detail return
  static async deleteReturnDetail(
    _req: AuthRequest,
    res: Response<
      ResponseStructure<null>,
      { validatedParams: ParamsDeleteReturnDetailType }
    >,
    next: NextFunction,
  ) {
    try {
      const { returnTransactionId, returnDetailId } =
        res.locals.validatedParams;

      await ReturnServices.deleteReturnDetail(
        returnTransactionId,
        returnDetailId,
      );

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }

  // Ambil status draft return berdasarkan transaksi
  static async findStatusDraftByTransactionId(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseDataReturBarangDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const createdById = req?.data?.id;
      const { id } = res.locals.validatedParams;

      const result = await ReturnServices.findStatusDraftByTransactionId({
        createdById: createdById!,
        transactionId: id,
      });

      return ResponseResult.success(
        result,
        res,
        200,
        "Data detail return berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Ambil seluruh detail return
  static async findReturnDetails(
    _req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseDataReturBarangDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const result = await ReturnServices.findReturnDetails(id);

      return ResponseResult.success(
        result,
        res,
        200,
        "Data detail return berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Perbarui detail return
  static async updateReturnDetail(
    req: AuthRequest<{}, {}, RequestUpdateReturnDetailType>,
    res: Response<
      ResponseStructure<ResponseUpdateReturnDetailType | null>,
      { validatedParams: ParamsUpdateReturnDetailType }
    >,
    next: NextFunction,
  ) {
    try {
      const { returnTransactionId, returnDetailId } =
        res.locals.validatedParams;

      const service = await ReturnServices.updateReturnDetail(
        returnTransactionId,
        returnDetailId,
        req.body,
      );

      return ResponseResult.success(
        service,
        res,
        200,
        "Detail return berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // Ajukan return
  static async pengajuan(
    req: AuthRequest<{}, {}, { id: number; keterangan?: string }>,
    res: Response<ResponseStructure<ResponsePengajuanReturnType | null>>,
    next: NextFunction,
  ) {
    try {
      const { id, keterangan } = req.body;
      const authorId = req.data?.id!;

      const service = await ReturnServices.pengajuan({
        returnTransactionId: id,
        authorId,
        keterangan,
      });

      return ResponseResult.success<ResponsePengajuanReturnType | null>(
        service,
        res,
        200,
        "Pengajuan return berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Ambil seluruh data return
  static async findAll(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseFindAllReturnType | null>,
      {
        validatedQuery: PaginationType & {
          status?: Lowercase<RETURN_STATUS>;
        };
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { status, ...query } = res.locals.validatedQuery;
      const role = req?.data?.role;
      const { id: transactionId } = res.locals.validatedParams;

      const service = await ReturnServices.findAll({
        role: role!,
        query: {
          transactionId,
          ...query,
          status: status?.toUpperCase() as RETURN_STATUS,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data return berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Ambil return berdasarkan ID
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseReturnForByIdType | null>,
      {
        validatedParams: { id: number };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await ReturnServices.findById({ id });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data return berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Posting return
  static async posted(
    req: AuthRequest<
      {},
      {},
      {
        kodeReferensi: string;
      }
    >,
    res: Response<
      ResponseStructure<{
        id: number;
        kodeReferensi: string;
        status: RETURN_STATUS;
        transactionId: number;
        totalRefundAll: number;
        verifiedAt: Date | null;
      } | null>
    >,
    next: NextFunction,
  ) {
    try {
      const { kodeReferensi } = req.body;
      const authorId = req?.data?.id;

      const findReturnTransaction =
        await ReturnServices.findByKodeReferensiOrIdAndStatus({
          kodeReferensi,
        });

      if (!findReturnTransaction) {
        return ResponseResult.error(res, 400, "Data return tidak ditemukan", [
          "not_found",
        ]);
      }

      const service = await ReturnServices.posted({
        verifiedById: authorId!,
        returnTransactionId: findReturnTransaction.id,
        status: RETURN_STATUS.APPROVED,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Return berhasil diposting",
      );
    } catch (error) {
      next(error);
    }
  }

  // Verifikasi return
  static async verifikasi(
    req: AuthRequest<
      {},
      {},
      {
        kodeReferensi: string;
        status: Extract<RETURN_STATUS, "APPROVED" | "REJECTED">;
        keterangan?: string;
      }
    >,
    res: Response<
      ResponseStructure<{
        id: number;
        kodeReferensi: string;
        status: RETURN_STATUS;
        transactionId: number;
        totalRefundAll: number;
        verifiedAt: Date | null;
      } | null>
    >,
    next: NextFunction,
  ) {
    try {
      const { status, kodeReferensi, keterangan } = req.body;
      const authorId = req?.data?.id;

      const findReturnTransaction =
        await ReturnServices.findByKodeReferensiOrIdAndStatus({
          kodeReferensi,
        });

      if (!findReturnTransaction) {
        return ResponseResult.error(res, 400, "Data return tidak ditemukan", [
          "not_found",
        ]);
      }

      const service = await ReturnServices.verifikasi({
        verifiedById: authorId!,
        returnTransactionId: findReturnTransaction.id,
        status,
        keterangan,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Return berhasil diverifikasi",
      );
    } catch (error) {
      next(error);
    }
  }

  // Hapus transaksi return
  static async deleteReturnTransaction(
    _req: AuthRequest,
    res: Response<
      ResponseStructure<{
        id: number;
        kodeReferensi: string;
        status: RETURN_STATUS;
      } | null>,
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

      const service = await ReturnServices.deleteReturnTransaction(id);

      return ResponseResult.success(
        service,
        res,
        200,
        "Transaksi return berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
