import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  AddReturnDetailByIdRequestType,
  AddReturnDetailRequestType,
  AddReturnDetailResponseType,
  CreateReturnDetailRequestType,
  CreateReturnRequestType,
  DeleteReturnDetailParamsType,
  ResponseDataReturBarangDetailType,
  ResponseFindAllReturnType,
  ResponsePengajuanReturnType,
  ResponseRegularReturnTransactionType,
  ResponseRegularReturnTransactionWithMetaType,
  ResponseReturnDetailType,
  ResponseReturnForByIdType,
  ResponseUpdateStatusReturnTransactionType,
  UpdateReturnDetailParamsType,
  UpdateReturnDetailRequestType,
  UpdateReturnDetailResponseType,
  UpdateReturnRequestType,
} from "../models/return.model";
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { AuthRequest } from "../types/request.type";
import { RETURN_STATUS, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { RiwayatPengajuanReturnServices } from "../services/riwayatPengajuanReturn.service";
import { PaginationType } from "../models/pagination.model";
import { ReturnServices } from "../services/return.service";

export class ReturnControllers {
  static async addReturnDetail(
    req: AuthRequest<{}, {}, AddReturnDetailRequestType>,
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
        "Produk berhasil ditambahkan ke return.",
      );
    } catch (error) {
      next(error);
    }
  }

  static async addReturnDetailById(
    req: AuthRequest<{}, {}, AddReturnDetailByIdRequestType>,
    res: Response<ResponseStructure<AddReturnDetailResponseType | null>>,
    next: NextFunction,
  ) {
    try {
      const createdById = req.data?.id!;

      const result = await ReturnServices.addReturnDetailById(
        req.body,
        createdById,
      );

      return ResponseResult.success<AddReturnDetailResponseType>(
        result,
        res,
        201,
        "Produk berhasil ditambahkan ke return.",
      );
    } catch (error) {
      next(error);
    }
  }

  static async deleteReturnDetail(
    _req: AuthRequest,
    res: Response<
      ResponseStructure<null>,
      { validatedParams: DeleteReturnDetailParamsType }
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

  static async findStatusDraftByTransactionId(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseDataReturBarangDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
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
        "Detail return berhasil ditemukan.",
      );
    } catch (error) {
      next(error);
    }
  }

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
        "Detail return berhasil ditemukan.",
      );
    } catch (error) {
      next(error);
    }
  }

  static async updateReturnDetail(
    req: AuthRequest<{}, {}, UpdateReturnDetailRequestType>,
    res: Response<
      ResponseStructure<UpdateReturnDetailResponseType | null>,
      { validatedParams: UpdateReturnDetailParamsType }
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

      return ResponseResult.success<UpdateReturnDetailResponseType | null>(
        service,
        res,
        200,
        "Produk return berhasil diperbarui.",
      );
    } catch (error) {
      next(error);
    }
  }

  // pengajuan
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
        "Berhasil mengajukan return.",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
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
      // get query
      const { status, ...query } = res.locals.validatedQuery;

      // get role
      const role = req?.data?.role;

      // get params
      const { id: transactionId } = res.locals.validatedParams;

      const service = await ReturnServices.findAll({
        role: role!,
        query: {
          transactionId,
          ...query,
          status: status?.toUpperCase() as RETURN_STATUS,
        },
      });

      return ResponseResult.success<ResponseFindAllReturnType | null>(
        service,
        res,
        200,
        "Data return berhasil ditemukan.",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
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
      // get params
      const { id } = res.locals.validatedParams;

      const service = await ReturnServices.findById({
        id,
      });

      return ResponseResult.success<ResponseReturnForByIdType | null>(
        service,
        res,
        200,
        "Data return berhasil ditemukan.",
      );
    } catch (error) {
      next(error);
    }
  }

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
      // get body
      const { kodeReferensi } = req.body;

      // get author
      const authorId = req?.data?.id;

      // find data return transaction
      const findReturnTransaction =
        await ReturnServices.findByKodeReferensiOrIdAndStatus({
          kodeReferensi,
        });

      if (!findReturnTransaction) {
        return ResponseResult.error(res, 400, "Data return tidak ditemukan.", [
          "not_found",
        ]);
      }

      // verifikasi (stok dikembalikan otomatis di dalam service jika APPROVED)
      const service = await ReturnServices.posted({
        verifiedById: authorId!,
        returnTransactionId: findReturnTransaction.id,
        status: RETURN_STATUS.APPROVED,
      });

      return ResponseResult.success(service, res, 200, "success posted");
    } catch (error) {
      next(error);
    }
  }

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
      // get body
      const { status, kodeReferensi, keterangan } = req.body;

      // get author
      const authorId = req?.data?.id;

      // find data return transaction
      const findReturnTransaction =
        await ReturnServices.findByKodeReferensiOrIdAndStatus({
          kodeReferensi,
        });

      if (!findReturnTransaction) {
        return ResponseResult.error(res, 400, "Data return tidak ditemukan.", [
          "not_found",
        ]);
      }

      // verifikasi (stok dikembalikan otomatis di dalam service jika APPROVED)
      const service = await ReturnServices.verifikasi({
        verifiedById: authorId!,
        returnTransactionId: findReturnTransaction.id,
        status,
        keterangan,
      });

      return ResponseResult.success(service, res, 200, "success verifikasi");
    } catch (error) {
      next(error);
    }
  }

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

      return ResponseResult.success(service, res, 200, "success delete");
    } catch (error) {
      next(error);
    }
  }
}
