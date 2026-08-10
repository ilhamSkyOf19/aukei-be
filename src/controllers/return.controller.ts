import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateReturnDetailRequestType,
  CreateReturnRequestType,
  ResponseDataReturBarangDetailType,
  ResponseRegularReturnTransactionType,
  ResponseRegularReturnTransactionWithMetaType,
  ResponseReturnDetailType,
  ResponseReturnForByIdType,
  ResponseUpdateStatusReturnTransactionType,
  UpdateReturnRequestType,
} from "../models/return.model";
import { TransactionServices } from "../services/transaction.service";
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { ReturnServices } from "../services/return.service";
import { AuthRequest } from "../types/request.type";
import { RETURN_STATUS, STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { ResponsePengajuanBarangType } from "../models/pengajuanBarang.model";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { BarangMasukControllers } from "./barangMasuk.controller";
import { BarangKeluarControllers } from "./barangKeluar.controller";
import { check } from "zod/mini";
import { RiwayatPengajuanReturnServices } from "../services/riwayatPengajuanReturn.service";
import { PaginationType } from "../models/pagination.model";
import { endOfDay, startOfDay } from "date-fns";

export class ReturnControllers {
  static async create(
    req: AuthRequest<{}, {}, CreateReturnRequestType>,
    res: Response<ResponseStructure<ResponseReturnDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      const request = req.body;

      // get pengguna id
      const id = req.data?.id!;

      // check existing return
      const checkExistingTransactionDetails =
        await TransactionDetailServices.checkForReturn({
          transactionDetailIds: request.details.map(
            (item) => item.transactionDetailId,
          ),
          transactionId: request.transactionId,
        });

      if (!checkExistingTransactionDetails) {
        return ResponseResult.error(
          res,
          400,
          "Transaksi detail tidak ditemukan.",
        );
      }

      // check qty
      const findQty = await TransactionDetailServices.getQuantityByIds({
        ids: request.details.map((item) => item.transactionDetailId),
      });

      // check total yang sudah di return
      const getQtyOldRefund =
        await ReturnServices.getQuantityReturnByTransactionDetailIds(
          findQty.map((item) => item.transactionDetailId),
        );

      const refunds = [
        ...getQtyOldRefund,
        ...request.details.map((item) => ({
          transactionDetailId: item.transactionDetailId,
          quantityReturn: item.quantityGood + item.quantityDamaged,
        })),
      ];

      const refundMap = new Map<number, number>();

      for (const item of refunds) {
        refundMap.set(
          item.transactionDetailId,
          (refundMap.get(item.transactionDetailId) ?? 0) + item.quantityReturn,
        );
      }

      // check
      for (const item of findQty) {
        const totalRefund = refundMap.get(item.transactionDetailId) ?? 0;

        if (totalRefund > item.quantity) {
          return ResponseResult.error(
            res,
            400,
            `ID ${item.transactionDetailId}: refund ${totalRefund} melebihi qty ${item.quantity}`,
            ["overload_qty"],
          );
        }
      }

      // request grouped
      const detailsGrouped = new Map<
        number,
        CreateReturnDetailRequestType & { hargaJual: number }
      >();

      for (const item of request.details) {
        const transactionDetailId = detailsGrouped.get(
          item.transactionDetailId,
        );

        if (transactionDetailId) continue;

        for (const dataHargaJual of checkExistingTransactionDetails) {
          if (dataHargaJual.transactionDetailId === item.transactionDetailId) {
            detailsGrouped.set(item.transactionDetailId, {
              transactionDetailId: item.transactionDetailId,
              hargaJual: dataHargaJual.hargaJual,
              quantityGood: item.quantityGood,
              quantityDamaged: item.quantityDamaged,
            });
          }
        }
      }

      // final details
      const finalDetails = Array.from(detailsGrouped.values());

      // service
      const service = await ReturnServices.create(
        {
          customTotalRefund: request.customTotalRefund,
          transactionId: request.transactionId,
          keterangan: request.keterangan,
          details: finalDetails,
        },
        id,
      );

      // push notifikasi riwayat pengajuan return
      await RiwayatPengajuanReturnServices.create({
        authorId: service.createdById,
        keterangan: "Mengajukan return, harap lakukan verifikasi",
        returnTransactionId: service.id,
        status: service.status,
      });

      return ResponseResult.success(service, res, 201, "success create return");
    } catch (error) {
      next(error);
    }
  }

  // pengajuan
  static async pengajuan(
    req: AuthRequest<{}, {}, { id: number; keterangan?: string }>,
    res: Response<
      ResponseStructure<ResponseUpdateStatusReturnTransactionType | null>
    >,
    next: NextFunction,
  ) {
    try {
      // get body
      const { id, keterangan } = req.body;

      //   get kasir id
      const authorId = req?.data?.id;

      //  find data
      const findData = await ReturnServices.findByKodeReferensiOrIdAndStatus({
        id,
        status: RETURN_STATUS.DRAFT,
      });

      // check
      if (!findData)
        return ResponseResult.error(res, 400, "Data tidak ditemukan", [
          "not_found",
        ]);

      // service
      const service = await ReturnServices.updateStatus({
        id,
        status: RETURN_STATUS.PENDING,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal mengajukan barang");
      }

      //   generate keterangan
      const finalKeterangan =
        keterangan ?? `mengajukan return, harap lakukan verifikasi`;

      // push notifikasi riwayat pengajuan return
      await RiwayatPengajuanReturnServices.create({
        authorId: authorId!,
        keterangan: finalKeterangan,
        returnTransactionId: service.id,
        status: service.status,
      });

      return ResponseResult.success<ResponseUpdateStatusReturnTransactionType | null>(
        service,
        res,
        200,
        "Success mengajukan return ",
      );
    } catch (error) {
      next(error);
    }
  }

  // verifikasi
  static async verifikasi(
    req: AuthRequest<
      {},
      {},
      {
        kodeReferensi: string;
        status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "PENDING">;
        keterangan?: string;
      }
    >,
    res: Response<
      ResponseStructure<ResponseRegularReturnTransactionType | null>
    >,
    next: NextFunction,
  ) {
    try {
      // get body
      const { status, kodeReferensi, keterangan } = req.body;

      //   get author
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

      // find barang masuk by kode referensi
      const barangMasukId =
        await BarangMasukServices.findByKodeReferensiForVerifikasiReturn(
          kodeReferensi,
        );

      // find barang keluar by kode referensi
      const barangKeluarId =
        await BarangKeluarServices.findByKodeReferensiForVerifikasiReturn(
          kodeReferensi,
        );

      if (!barangMasukId && !barangKeluarId) {
        return ResponseResult.error(
          res,
          400,
          "Barang masuk dan barang keluar tidak ditemukan.",
        );
      }

      // verifikasi
      const service = await ReturnServices.verifikasi({
        verifiedById: authorId!,
        returnTransactionId: findReturnTransaction.id,
        barangMasukId,
        barangKeluarId,
        status,
      });

      //   generate keterangan
      const finalKeterangan =
        keterangan ??
        (service.status === RETURN_STATUS.APPROVED
          ? "menyetujui return"
          : "menolak return");

      // push riwayat pengajuan
      await RiwayatPengajuanReturnServices.create({
        authorId: authorId!,
        returnTransactionId: service.id,
        status: service.status,
        keterangan: finalKeterangan,
      });

      //   create riwayat
      // const service = await PengajuanBarangServices.createRiwayat({
      //   barangKeluarId,
      //   barangMasukId,
      //   authorId: authorId!,
      //   keterangan: finalKeterangan,
      //   status,
      // });

      // // push notifkasi
      // if (barangMasukId) {
      //   await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
      //     authorId,
      //     keterangan: finalKeterangan,
      //     status,
      //     barangMasukId,
      //   });
      // }

      // if (barangKeluarId) {
      //   await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
      //     authorId,
      //     keterangan: finalKeterangan,
      //     status,
      //     barangKeluarId,
      //   });
      // }

      //   return
      return ResponseResult.success(service, res, 200, "success verifikasi");
    } catch (error) {
      next(error);
    }
  }

  // cancel verifikasi
  static async cancelVerifikasi(
    req: Request<
      {},
      {},
      {
        kodeReferensi: string;
      }
    >,
    res: Response<
      ResponseStructure<Pick<
        ResponseUpdateStatusReturnTransactionType,
        "id" | "kodeReferensi" | "status"
      > | null>
    >,
    next: NextFunction,
  ) {
    try {
      // get body
      const { kodeReferensi } = req.body;

      // find data return transaction
      const findReturnTransaction =
        await ReturnServices.findByKodeReferensiOrIdAndStatus({
          kodeReferensi,
          status: RETURN_STATUS.APPROVED,
        });

      if (!findReturnTransaction) {
        return ResponseResult.error(
          res,
          400,
          "Kode referensi tidak ditemukan.",
        );
      }

      // check expired
      const isExpired =
        Date.now() - new Date(findReturnTransaction.verifiedAt).getTime() >
        30 * 60 * 1000; // 1 menit

      if (isExpired) {
        return ResponseResult.error(res, 400, "Waktu verifikasi telah habis.");
      }

      // find barang masuk by kode referensi
      const barangMasukId =
        await BarangMasukServices.findByKodeReferensiForVerifikasiReturn(
          kodeReferensi,
        );

      // find barang keluar by kode referensi
      const barangKeluarId =
        await BarangKeluarServices.findByKodeReferensiForVerifikasiReturn(
          kodeReferensi,
        );

      if (!barangMasukId && !barangKeluarId) {
        return ResponseResult.error(
          res,
          400,
          "Kode referensi tidak ditemukan.",
        );
      }

      // verifikasi
      const service = await ReturnServices.cancelVerifikasi({
        returnTransactionId: findReturnTransaction.id,
        barangMasukId,
        barangKeluarId,
      });

      // delete last riwayat
      await RiwayatPengajuanReturnServices.deleteLastRiwayat({
        returnTransactionId: service.id,
      });

      //   create riwayat
      // const service = await PengajuanBarangServices.createRiwayat({
      //   barangKeluarId,
      //   barangMasukId,
      //   authorId: authorId!,
      //   keterangan: finalKeterangan,
      //   status,
      // });

      // // push notifkasi
      // if (barangMasukId) {
      //   await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
      //     authorId,
      //     keterangan: finalKeterangan,
      //     status,
      //     barangMasukId,
      //   });
      // }

      // if (barangKeluarId) {
      //   await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
      //     authorId,
      //     keterangan: finalKeterangan,
      //     status,
      //     barangKeluarId,
      //   });
      // }

      //   return
      return ResponseResult.success(
        service,
        res,
        200,
        "success cancel verifikasi",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAll(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseRegularReturnTransactionWithMetaType | null>,
      {
        validatedParams: { id: number };
        validatedQuery: PaginationType & {
          status?: Lowercase<RETURN_STATUS>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get params
      const { id: transactionId } = res.locals.validatedParams;

      // get role
      const role = req?.data?.role;

      // get query
      const { limit, page, search, sort, status } = res.locals.validatedQuery;

      // find all
      const service = await ReturnServices.findAll({
        role: role!,
        transactionId,
        query: {
          limit,
          page,
          search,
          sort,
          status: status?.toUpperCase() as RETURN_STATUS,
        },
      });

      // return
      return ResponseResult.success(service, res, 200, "success find all");
    } catch (error) {
      next(error);
    }
  }

  // find by id
  static async findById(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseReturnForByIdType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // call service
      const service = await ReturnServices.findById({
        returnTransactionid: id,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Data tidak valid");
      }

      // response
      return ResponseResult.success(service, res);
    } catch (error) {
      next(error);
    }
  }

  // delete
  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { id } = res.locals.validatedParams;

      // get service
      await ReturnServices.delete({ id });

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }

  // findAllByReturnTransactionId
  static async findAllByReturnTransactionId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseDataReturBarangDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // get service
      const service = await ReturnServices.findAllByReturnTransactionId({
        returnTransactionId: id,
      });

      return ResponseResult.success<ResponseDataReturBarangDetailType>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: AuthRequest<{}, {}, UpdateReturnRequestType>,
    res: Response<
      ResponseStructure<ResponseReturnDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const request = req.body;

      // get pengguna id
      const id = req.data?.id!;

      // get return transaction id
      const { id: returnTransactionId } = res.locals.validatedParams;

      // check existing return
      const checkExistingTransactionDetails =
        await TransactionDetailServices.checkForReturn({
          transactionDetailIds: request.details.map(
            (item) => item.transactionDetailId,
          ),
          transactionId: request.transactionId,
        });

      if (!checkExistingTransactionDetails) {
        return ResponseResult.error(
          res,
          400,
          "Transaksi detail tidak ditemukan.",
        );
      }

      // check qty
      const findQty = await TransactionDetailServices.getQuantityByIds({
        ids: request.details.map((item) => item.transactionDetailId),
      });

      // check total yang sudah di return
      const getQtyOldRefund =
        await ReturnServices.getQuantityReturnByTransactionDetailIds(
          findQty.map((item) => item.transactionDetailId),
        );

      const refunds = [
        ...getQtyOldRefund,
        ...request.details.map((item) => ({
          transactionDetailId: item.transactionDetailId,
          quantityReturn: item.quantityGood + item.quantityDamaged,
        })),
      ];

      const refundMap = new Map<number, number>();

      for (const item of refunds) {
        refundMap.set(
          item.transactionDetailId,
          (refundMap.get(item.transactionDetailId) ?? 0) + item.quantityReturn,
        );
      }

      // check
      for (const item of findQty) {
        const totalRefund = refundMap.get(item.transactionDetailId) ?? 0;

        if (totalRefund > item.quantity) {
          return ResponseResult.error(
            res,
            400,
            `ID ${item.transactionDetailId}: refund ${totalRefund} melebihi qty ${item.quantity}`,
            ["overload_qty"],
          );
        }
      }

      // request grouped
      const detailsGrouped = new Map<
        number,
        CreateReturnDetailRequestType & { hargaJual: number }
      >();

      for (const item of request.details) {
        const transactionDetailId = detailsGrouped.get(
          item.transactionDetailId,
        );

        if (transactionDetailId) continue;

        for (const dataHargaJual of checkExistingTransactionDetails) {
          if (dataHargaJual.transactionDetailId === item.transactionDetailId) {
            detailsGrouped.set(item.transactionDetailId, {
              transactionDetailId: item.transactionDetailId,
              hargaJual: dataHargaJual.hargaJual,
              quantityGood: item.quantityGood,
              quantityDamaged: item.quantityDamaged,
            });
          }
        }
      }

      // final details
      const finalDetails = Array.from(detailsGrouped.values());

      // service
      const service = await ReturnServices.update({
        request: {
          customTotalRefund: request.customTotalRefund,
          transactionId: request.transactionId,
          keterangan: request.keterangan,
          details: finalDetails,
        },
        returnTransactionId,
      });

      // push notifikasi riwayat pengajuan return
      await RiwayatPengajuanReturnServices.create({
        authorId: id,
        keterangan: "Mengajukan kembali return, harap lakukan verifikasi",
        returnTransactionId: service.id,
        status: service.status,
      });

      return ResponseResult.success(service, res, 201, "success update return");
    } catch (error) {
      next(error);
    }
  }
}
