import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  ResponsePengajuanBarangType,
  ResponsePengajuanBarangWithMetaType,
} from "../models/pengajuanBarang.model";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { PengajuanBarangServices } from "../services/pengajuanBarang.service";
import { AuthRequest } from "../types/request.type";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { BarangMasukControllers } from "./barangMasuk.controller";
import { BarangKeluarControllers } from "./barangKeluar.controller";
import { PaginationType } from "../models/pagination.model";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { NotifikasiPengajuanBarangServices } from "../services/notifikasiPengajuanBarang.service";

export class PengajuanBarangControllers {
  // pengajuan
  static async pengajuan(
    req: AuthRequest<
      {},
      {},
      { barangMasukId?: number; barangKeluarId?: number; keterangan?: string }
    >,
    res: Response<ResponseStructure<ResponsePengajuanBarangType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const {
        barangKeluarId,
        barangMasukId,
        keterangan: keterangan,
      } = req.body;

      //   get kasir id
      const authorId = req?.data?.id;

      let statusPengajuan: STATUS_INVENTORI_TYPE | null = null;

      //   check barang masuk
      if (barangMasukId) {
        const findBarangMasuk =
          await BarangMasukServices.findDetail(barangMasukId);

        // chekc
        if (!findBarangMasuk)
          return ResponseResult.error(res, 400, "barang masuk tidak ditemukan");

        // check barang masuk details
        if (!findBarangMasuk.detailBarangMasuks.length)
          return ResponseResult.error(
            res,
            400,
            "Mohon untuk melengkapi data barang sebelum mengajukan",
            ["empty_barang_masuk"],
          );

        // update status
        const resultUpdate = await BarangMasukServices.updateStatus({
          id: findBarangMasuk.id,
          status: STATUS_INVENTORI_TYPE.PENDING,
        });

        statusPengajuan = resultUpdate?.status ?? null;
      }

      //   check barang keluar
      if (barangKeluarId) {
        const findBarangKeluar =
          await BarangKeluarServices.findDetail(barangKeluarId);

        // chekc
        if (!findBarangKeluar)
          return ResponseResult.error(
            res,
            400,
            "barang keluar tidak ditemukan",
          );

        if (!findBarangKeluar.detailBarangKeluars.length)
          return ResponseResult.error(
            res,
            400,
            "Mohon untuk melengkapi data barang sebelum mengajukan",
            ["empty_barang_keluar"],
          );

        // check stok barang
        if (
          findBarangKeluar.detailBarangKeluars.some(
            (item) => item.jumlahStok > item.produk.stok,
          )
        ) {
          return ResponseResult.error(res, 400, "Stok barang tidak mencukupi", [
            "stok_not_enough",
          ]);
        }

        // update status
        const resultUpdate = await BarangKeluarServices.updateStatus({
          id: findBarangKeluar.id,
          status: STATUS_INVENTORI_TYPE.PENDING,
        });

        statusPengajuan = resultUpdate?.status ?? null;
      }

      //   generate keterangan
      const finalKeterangan = barangMasukId
        ? `mengajukan barang masuk, harap lakukan verifikasi`
        : barangKeluarId
          ? `mengajukan barang keluar, harap lakukan verifikasi`
          : "";

      if (statusPengajuan === null)
        return ResponseResult.error(res, 400, "Status tidak ditemukan");

      // service
      const service = await PengajuanBarangServices.createRiwayat({
        barangKeluarId,
        barangMasukId,
        authorId: authorId!,
        keterangan: keterangan ?? finalKeterangan,
        status: statusPengajuan,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal mengajukan barang");
      }

      // push notifkasi
      if (service.status !== STATUS_INVENTORI_TYPE.DRAFT) {
        if (barangKeluarId) {
          await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
            authorId: service.author.id,
            keterangan: service.keterangan,
            status: service.status,
            barangKeluarId: service.barangKeluarId ?? undefined,
          });
        } else {
          await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
            authorId: service.author.id,
            keterangan: service.keterangan,
            status: service.status,
            barangMasukId: service.barangMasukId ?? undefined,
          });
        }
      }

      return ResponseResult.success<ResponsePengajuanBarangType | null>(
        service,
        res,
        200,
        "Success mengajukan barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  //   verifikasi
  static async verifikasi(
    req: AuthRequest<
      {},
      {},
      {
        barangMasukId?: number;
        barangKeluarId?: number;
        status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "PENDING">;
        keterangan?: string;
      }
    >,
    res: Response<ResponseStructure<ResponsePengajuanBarangType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { status, barangKeluarId, barangMasukId, keterangan } = req.body;

      //   get author
      const { id: authorId, nama } = req?.data as { id: number; nama: string };

      if (barangMasukId) {
        // check status
        if (status === STATUS_INVENTORI_TYPE.REJECTED) {
          const findBarangMasuk =
            await BarangMasukServices.findDetail(barangMasukId);

          // chekc
          if (!findBarangMasuk)
            return ResponseResult.error(
              res,
              400,
              "barang masuk tidak ditemukan",
            );

          await BarangMasukServices.updateStatus({
            id: findBarangMasuk.id,
            status,
          });
        } else if (status === STATUS_INVENTORI_TYPE.POSTED) {
          const postedBarangMasuk =
            await BarangMasukControllers.utilsPosted(barangMasukId);

          // check
          if (postedBarangMasuk.data === null) {
            return ResponseResult.error(
              res,
              400,
              postedBarangMasuk.message,
              postedBarangMasuk.customField,
            );
          }
        }
      }

      if (barangKeluarId) {
        // check status
        if (status === STATUS_INVENTORI_TYPE.REJECTED) {
          const findBarangKeluar =
            await BarangKeluarServices.findDetail(barangKeluarId);

          // chekc
          if (!findBarangKeluar)
            return ResponseResult.error(
              res,
              400,
              "barang Keluar tidak ditemukan",
            );

          await BarangKeluarServices.updateStatus({
            id: findBarangKeluar.id,
            status,
          });
        } else if (status === STATUS_INVENTORI_TYPE.POSTED) {
          const postedBarangKeluar =
            await BarangKeluarControllers.utilsPosted(barangKeluarId);

          // check
          if (postedBarangKeluar.data === null) {
            return ResponseResult.error(
              res,
              400,
              postedBarangKeluar.message,
              postedBarangKeluar.customField,
            );
          }
        }
      }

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
      const service = await PengajuanBarangServices.createRiwayat({
        barangKeluarId,
        barangMasukId,
        authorId: authorId!,
        keterangan: finalKeterangan,
        status,
      });

      // push notifkasi
      if (barangMasukId) {
        await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
          authorId,
          keterangan: finalKeterangan,
          status,
          barangMasukId,
        });
      }

      if (barangKeluarId) {
        await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
          authorId,
          keterangan: finalKeterangan,
          status,
          barangKeluarId,
        });
      }

      //   return
      return ResponseResult.success<ResponsePengajuanBarangType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // cancel posted
  static async cancelVerifikasi(
    req: AuthRequest<
      {},
      {},
      {
        barangMasukId?: number;
        barangKeluarId?: number;
      }
    >,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const { barangKeluarId, barangMasukId } = req.body;

      let dataCancelPosted:
        | {
            produkId: number;
            stokCurrent: number;
            stokMinimum: number;
          }[]
        | null = null;

      // ==========================================================
      // BARANG MASUK
      // ==========================================================

      if (barangMasukId) {
        const serviceBarangMasuk =
          await BarangMasukControllers.utilsCancelPosted(
            barangMasukId,
            STATUS_INVENTORI_TYPE.PENDING,
          );

        if (!serviceBarangMasuk.data) {
          return ResponseResult.error(
            res,
            400,
            serviceBarangMasuk.message,
            serviceBarangMasuk.customField,
          );
        }

        dataCancelPosted = serviceBarangMasuk.data.detailBarangMasuks.map(
          (item) => ({
            produkId: item.produk.id,

            stokCurrent: item.produk.stok,

            stokMinimum: item.stokMinimum ?? 0,
          }),
        );
      }

      // ==========================================================
      // BARANG KELUAR
      // ==========================================================

      if (barangKeluarId) {
        const serviceBarangKeluar =
          await BarangKeluarControllers.utilsCancelPosted(
            barangKeluarId,
            STATUS_INVENTORI_TYPE.PENDING,
          );

        if (!serviceBarangKeluar.data) {
          return ResponseResult.error(res, 400, serviceBarangKeluar.message);
        }

        dataCancelPosted = serviceBarangKeluar.data.detailBarangKeluars.map(
          (item) => ({
            produkId: item.produk.id,

            stokCurrent: item.produk.stok,

            stokMinimum: item.stokMinimum ?? 0,
          }),
        );
      }

      // ==========================================================
      // VALIDASI
      // ==========================================================

      if (!dataCancelPosted) {
        return ResponseResult.error(res, 400, "Data tidak ditemukan");
      }

      // ==========================================================
      // NOTIFIKASI PRODUK
      // ==========================================================

      await NotifikasiProdukServices.pushNotifikasiRaw(
        dataCancelPosted.map((item) => ({
          produkId: item.produkId,
          stokCurrent: item.stokCurrent,
          stokMinimum: item.stokMinimum,
        })),
      );

      // ==========================================================
      // HAPUS RIWAYAT POSTED TERAKHIR
      // ==========================================================

      const deleteLastDataPosted =
        await PengajuanBarangServices.deleteLastDataPosted({
          barangKeluarId,
          barangMasukId,
        });

      if (!deleteLastDataPosted) {
        return ResponseResult.error(res, 400, "Data riwayat tidak ditemukan");
      }

      // ==========================================================
      // NOTIFIKASI PENGAJUAN
      // ==========================================================

      if (barangMasukId) {
        await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
          authorId: deleteLastDataPosted.author.id,

          keterangan: deleteLastDataPosted.keterangan,

          status: STATUS_INVENTORI_TYPE.PENDING,

          barangMasukId,
        });
      }

      if (barangKeluarId) {
        await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
          authorId: deleteLastDataPosted.author.id,

          keterangan: deleteLastDataPosted.keterangan,

          status: STATUS_INVENTORI_TYPE.PENDING,

          barangKeluarId,
        });
      }

      return ResponseResult.successNoContent(res);
    } catch (error) {
      next(error);
    }
  }

  // find all riwayat by id
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponsePengajuanBarangWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          barangMasukId?: number;
          barangKeluarId?: number;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query
      const { barangKeluarId, barangMasukId, limit, page, search, sort } =
        res.locals.validatedQuery;

      // call service
      const service = await PengajuanBarangServices.findAll({
        query: { limit, page, search, sort },
        barangKeluarId,
        barangMasukId,
      });

      // return
      return ResponseResult.success<ResponsePengajuanBarangWithMetaType | null>(
        service,
        res,
        200,
        "success",
      );
    } catch (error) {
      next(error);
    }
  }
}
