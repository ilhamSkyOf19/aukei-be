import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { CreateReturnRequestType } from "../models/return.model";
import { TransactionServices } from "../services/transaction.service";
import { TransactionDetailServices } from "../services/transactionDetail.service";
import { ReturnServices } from "../services/return.service";
import { AuthRequest } from "../types/request.type";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { ResponsePengajuanBarangType } from "../models/pengajuanBarang.model";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { BarangMasukControllers } from "./barangMasuk.controller";
import { BarangKeluarControllers } from "./barangKeluar.controller";

export class ReturnControllers {
  static async create(
    req: AuthRequest<{}, {}, CreateReturnRequestType>,
    res: Response,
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
          );
        }
      }

      const result = await ReturnServices.create(request, id);

      return ResponseResult.success(result, res, 201, "success create return");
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
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { status, kodeReferensi, keterangan } = req.body;

      //   get author
      const { id: authorId, nama } = req?.data as { id: number; nama: string };

      // find data return transaction
      const returnTransaction =
        await ReturnServices.findByKodeReferensi(kodeReferensi);

      if (!returnTransaction) {
        return ResponseResult.error(
          res,
          400,
          "Kode referensi tidak ditemukan.",
        );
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
      await ReturnServices.verifikasi({
        verifiedById: authorId!,
        returnTransactionId: returnTransaction.id,
        barangMasukId,
        barangKeluarId,
        status,
      });

      //   generate keterangan
      const finalKeterangan = barangMasukId
        ? status === STATUS_INVENTORI_TYPE.REJECTED
          ? (keterangan ?? "")
          : `${nama} menyetujui pengajuan barang masuk`
        : barangKeluarId
          ? status === STATUS_INVENTORI_TYPE.REJECTED
            ? (keterangan ?? "")
            : `${nama} menyetujui pengajuan barang keluar`
          : "";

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
      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }
}
