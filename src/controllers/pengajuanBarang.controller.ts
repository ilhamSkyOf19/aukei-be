import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  RequestCancelVerifikasiPengajuanBarangType,
  RequestCreatePengajuanBarangType,
  RequestVerifikasiPengajuanBarangType,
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
  // Pengajuan barang
  static async pengajuan(
    req: AuthRequest<{}, {}, RequestCreatePengajuanBarangType>,
    res: Response<ResponseStructure<ResponsePengajuanBarangType | null>>,
    next: NextFunction,
  ) {
    try {
      const { barangKeluarId, barangMasukId, keterangan } = req.body;
      const authorId = req?.data?.id;

      let statusPengajuan: STATUS_INVENTORI_TYPE | null = null;

      // Validasi barang masuk
      if (barangMasukId) {
        const findBarangMasuk =
          await BarangMasukServices.findDetailWithDaftarBarang(barangMasukId);

        if (!findBarangMasuk) {
          return ResponseResult.error(
            res,
            400,
            "Data barang masuk tidak ditemukan",
          );
        }

        if (!findBarangMasuk.detailBarangMasuks.length) {
          return ResponseResult.error(
            res,
            400,
            "Lengkapi daftar barang sebelum mengajukan",
            ["empty_barang_masuk"],
          );
        }

        const resultUpdate = await BarangMasukServices.updateStatus({
          id: findBarangMasuk.id,
          status: STATUS_INVENTORI_TYPE.PENDING,
        });

        statusPengajuan = resultUpdate?.status ?? null;
      }

      // Validasi barang keluar
      if (barangKeluarId) {
        const findBarangKeluar =
          await BarangKeluarServices.findWithDaftarBarang(barangKeluarId);

        if (!findBarangKeluar) {
          return ResponseResult.error(
            res,
            400,
            "Data barang keluar tidak ditemukan",
          );
        }

        if (!findBarangKeluar.detailBarangKeluars.length) {
          return ResponseResult.error(
            res,
            400,
            "Lengkapi daftar barang sebelum mengajukan",
            ["empty_barang_keluar"],
          );
        }

        if (
          findBarangKeluar.detailBarangKeluars.some(
            (item) => item.jumlahStok > item.produk.stok,
          )
        ) {
          return ResponseResult.error(res, 400, "Stok produk tidak mencukupi", [
            "stok_not_enough",
          ]);
        }

        const resultUpdate = await BarangKeluarServices.updateStatus({
          id: findBarangKeluar.id,
          status: STATUS_INVENTORI_TYPE.PENDING,
        });

        statusPengajuan = resultUpdate?.status ?? null;
      }

      // Buat keterangan pengajuan
      const finalKeterangan = barangMasukId
        ? "Mengajukan barang masuk, harap lakukan verifikasi"
        : barangKeluarId
          ? "Mengajukan barang keluar, harap lakukan verifikasi"
          : "";

      if (statusPengajuan === null) {
        return ResponseResult.error(
          res,
          400,
          "Status pengajuan tidak ditemukan",
        );
      }

      const service = await PengajuanBarangServices.createRiwayat({
        barangKeluarId,
        barangMasukId,
        authorId: authorId!,
        keterangan: keterangan ?? finalKeterangan,
        status: statusPengajuan,
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal mengajukan barang");
      }

      // Kirim notifikasi pengajuan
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
        "Pengajuan barang berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // Verifikasi pengajuan
  static async verifikasi(
    req: AuthRequest<{}, {}, RequestVerifikasiPengajuanBarangType>,
    res: Response<ResponseStructure<ResponsePengajuanBarangType | null>>,
    next: NextFunction,
  ) {
    try {
      const { status, barangKeluarId, barangMasukId, keterangan } = req.body;
      const { id: authorId, nama } = req?.data as {
        id: number;
        nama: string;
      };

      if (barangMasukId) {
        if (status === STATUS_INVENTORI_TYPE.REJECTED) {
          const findBarangMasuk =
            await BarangMasukServices.findDetail(barangMasukId);

          if (!findBarangMasuk) {
            return ResponseResult.error(
              res,
              400,
              "Data barang masuk tidak ditemukan",
            );
          }

          await BarangMasukServices.updateStatus({
            id: findBarangMasuk.id,
            status,
          });
        } else if (status === STATUS_INVENTORI_TYPE.POSTED) {
          const postedBarangMasuk =
            await BarangMasukControllers.utilsPosted(barangMasukId);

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
        if (status === STATUS_INVENTORI_TYPE.REJECTED) {
          const findBarangKeluar =
            await BarangKeluarServices.findDetail(barangKeluarId);

          if (!findBarangKeluar) {
            return ResponseResult.error(
              res,
              400,
              "Data barang keluar tidak ditemukan",
            );
          }

          await BarangKeluarServices.updateStatus({
            id: findBarangKeluar.id,
            status,
          });
        } else if (status === STATUS_INVENTORI_TYPE.POSTED) {
          const postedBarangKeluar =
            await BarangKeluarControllers.utilsPosted(barangKeluarId);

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

      // Buat keterangan verifikasi
      const finalKeterangan = barangMasukId
        ? status === STATUS_INVENTORI_TYPE.REJECTED
          ? (keterangan ?? "")
          : `${nama} menyetujui pengajuan barang masuk`
        : barangKeluarId
          ? status === STATUS_INVENTORI_TYPE.REJECTED
            ? (keterangan ?? "")
            : `${nama} menyetujui pengajuan barang keluar`
          : "";

      const service = await PengajuanBarangServices.createRiwayat({
        barangKeluarId,
        barangMasukId,
        authorId: authorId!,
        keterangan: finalKeterangan,
        status,
      });

      // Kirim notifikasi pengajuan barang masuk
      if (barangMasukId) {
        await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
          authorId,
          keterangan: finalKeterangan,
          status,
          barangMasukId,
        });
      }

      // Kirim notifikasi pengajuan barang keluar
      if (barangKeluarId) {
        await NotifikasiPengajuanBarangServices.upsertBarangKeluar({
          authorId,
          keterangan: finalKeterangan,
          status,
          barangKeluarId,
        });
      }

      return ResponseResult.success<ResponsePengajuanBarangType | null>(
        service,
        res,
      );
    } catch (error) {
      next(error);
    }
  }

  // Batalkan verifikasi
  static async cancelVerifikasi(
    req: AuthRequest<{}, {}, RequestCancelVerifikasiPengajuanBarangType>,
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

      // Batalkan posting barang masuk
      if (barangMasukId) {
        // find barang masuk
        const findBarangMasuk =
          await BarangMasukServices.findDetailWithDaftarBarang(barangMasukId);

        if (!findBarangMasuk) {
          return ResponseResult.error(
            res,
            400,
            "Data barang masuk tidak ditemukan",
          );
        }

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

        dataCancelPosted = findBarangMasuk.detailBarangMasuks.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum ?? 0,
        }));
      }

      // Batalkan posting barang keluar
      if (barangKeluarId) {
        // find barang keluar id
        const findBarangKeluar =
          await BarangKeluarServices.findWithDaftarBarang(barangKeluarId);

        if (!findBarangKeluar) {
          return ResponseResult.error(
            res,
            400,
            "Data barang keluar tidak ditemukan",
          );
        }

        const serviceBarangKeluar =
          await BarangKeluarControllers.utilsCancelPosted(
            barangKeluarId,
            STATUS_INVENTORI_TYPE.PENDING,
          );

        if (!serviceBarangKeluar.data) {
          return ResponseResult.error(res, 400, serviceBarangKeluar.message);
        }

        dataCancelPosted = findBarangKeluar.detailBarangKeluars.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum ?? 0,
        }));
      }

      if (!dataCancelPosted) {
        return ResponseResult.error(res, 400, "Data tidak ditemukan");
      }

      // Kirim notifikasi perubahan stok produk
      await NotifikasiProdukServices.pushNotifikasiRaw(
        dataCancelPosted.map((item) => ({
          produkId: item.produkId,
          stokCurrent: item.stokCurrent,
          stokMinimum: item.stokMinimum,
        })),
      );

      // Hapus riwayat posting terakhir
      const deleteLastDataPosted =
        await PengajuanBarangServices.deleteLastDataPosted({
          barangKeluarId,
          barangMasukId,
        });

      if (!deleteLastDataPosted) {
        return ResponseResult.error(
          res,
          400,
          "Riwayat posting tidak ditemukan",
        );
      }

      // Perbarui notifikasi pengajuan barang masuk
      if (barangMasukId) {
        await NotifikasiPengajuanBarangServices.upsertBarangMasuk({
          authorId: deleteLastDataPosted.author.id,
          keterangan: deleteLastDataPosted.keterangan,
          status: STATUS_INVENTORI_TYPE.PENDING,
          barangMasukId,
        });
      }

      // Perbarui notifikasi pengajuan barang keluar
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

  // Ambil seluruh riwayat pengajuan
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
      const { barangKeluarId, barangMasukId, limit, page, search, sort } =
        res.locals.validatedQuery;

      const service = await PengajuanBarangServices.findAll({
        query: { limit, page, search, sort },
        barangKeluarId,
        barangMasukId,
      });

      return ResponseResult.success<ResponsePengajuanBarangWithMetaType | null>(
        service,
        res,
        200,
        "Data riwayat pengajuan berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }
}
