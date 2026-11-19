import { NextFunction, Request, Response } from "express";
import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  RequestCreateBarangKeluarDetailType,
  RequestUpdateBarangKeluarDetailType,
  ResponseBarangKeluarDetailType,
  ResponseBarangKeluarDetailWithMetaType,
} from "../models/barangKeluarDetail.model";
import { BarangKeluarDetailServices } from "../services/barangKeluarDetail.service";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { PaginationType } from "../models/pagination.model";

export class BarangKeluarDetailControllers {
  static async findByBarangKeluarId(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarDetailWithMetaType | null>,
      {
        validatedParams: { id: number };
        validatedQuery: PaginationType;
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const query = res.locals.validatedQuery;

      const service =
        await BarangKeluarDetailServices.findByBarangKeluarIdWithMeta({
          barangKeluarId: id,
          query,
        });

      return ResponseResult.success(
        service,
        res,
        200,
        "Data barang keluar berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }
  // ADD BARANG KELUAR DETAIL
  static async addBarangKeluar(
    req: Request<{}, {}, RequestCreateBarangKeluarDetailType>,
    res: Response<ResponseStructure<ResponseBarangKeluarDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      const { barangKeluarId, jumlahStok, produkId } = req.body;

      // VALIDASI JUMLAH
      if (jumlahStok <= 0) {
        return ResponseResult.error(
          res,
          400,
          "Jumlah stok harus lebih dari 0",
          ["invalid_jumlah_stok"],
        );
      }

      // CEK STATUS BARANG KELUAR
      const statusBarangKeluar =
        await BarangKeluarDetailServices.getStatusById(barangKeluarId);

      if (!statusBarangKeluar) {
        return ResponseResult.error(
          res,
          404,
          "Data barang keluar tidak ditemukan",
        );
      }

      if (statusBarangKeluar === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Produk tidak dapat ditambahkan karena barang keluar sudah diposting",
        );
      }

      if (statusBarangKeluar === STATUS_INVENTORI_TYPE.PENDING) {
        return ResponseResult.error(
          res,
          400,
          "Produk tidak dapat ditambahkan karena pengajuan barang keluar sedang diproses",
        );
      }

      // CARI PRODUK
      const produk = await ProdukServices.findById({
        id: produkId,
      });

      if (!produk) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      // VALIDASI STOK AWAL
      // Validasi final tetap dilakukan ketika POSTED di dalam transaction.
      if (produk.stok < jumlahStok) {
        return ResponseResult.error(res, 400, "Stok produk tidak mencukupi", [
          "stok_not_enough",
        ]);
      }

      // CEK DETAIL PRODUK DUPLIKAT
      const existingDetails =
        await BarangKeluarDetailServices.findByBarangKeluarId(barangKeluarId);

      const isDuplicate = existingDetails.some(
        (detail) => detail.produk.id === produkId,
      );

      if (isDuplicate) {
        return ResponseResult.error(
          res,
          400,
          "Produk sudah ditambahkan pada daftar barang keluar",
          ["duplicate_produk"],
        );
      }

      // CREATE DETAIL
      // Harga modal satuan belum ditentukan.
      // HPP baru ditentukan saat POSTED.
      const service = await BarangKeluarDetailServices.addBarangKeluar({
        req: {
          barangKeluarId,
          produkId,
          jumlahStok,
          hargaModal: produk.hargaModalRataRata,
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menambahkan detail barang keluar",
        );
      }

      // UPDATE TOTAL NILAI BARANG KELUAR
      await BarangKeluarServices.incrementTotalNilai({
        id: service.barangKeluarId,
        totalNilai: service.jumlahStok * service.hargaModalSatuan,
      });

      return ResponseResult.success<ResponseBarangKeluarDetailType | null>(
        service,
        res,
        201,
        "Produk berhasil ditambahkan pada barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE BARANG KELUAR DETAIL
  static async updateBarangKeluar(
    req: Request<{}, {}, RequestUpdateBarangKeluarDetailType>,
    res: Response<
      ResponseStructure<ResponseBarangKeluarDetailType | null>,
      {
        validatedParams: {
          id: number;
          status: STATUS_INVENTORI_TYPE;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, status } = res.locals.validatedParams;

      // VALIDASI STATUS
      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail barang keluar tidak dapat diubah pada status saat ini",
        );
      }

      // BODY
      const { jumlahStok, produkId } = req.body;

      // FIND DETAIL LAMA
      const detail = await BarangKeluarDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang keluar tidak ditemukan",
        );
      }

      // VALIDASI JUMLAH
      if (jumlahStok !== undefined && jumlahStok <= 0) {
        return ResponseResult.error(
          res,
          400,
          "Jumlah stok harus lebih dari 0",
          ["invalid_jumlah_stok"],
        );
      }

      // HARGA MODAL
      let hargaModalRataRata: number = 0;

      // VALIDASI PRODUK
      if (produkId !== undefined) {
        const produk = await ProdukServices.findById({
          id: produkId,
        });

        if (!produk) {
          return ResponseResult.error(res, 404, "Produk tidak ditemukan");
        }

        hargaModalRataRata = Number(produk.hargaModalRataRata);

        if (detail.produk.id === produkId) {
          return ResponseResult.error(
            res,
            400,
            "Produk yang dipilih sama dengan produk saat ini",
            ["same_produk"],
          );
        }

        // VALIDASI STOK PRODUK BARU
        const finalJumlahStok = jumlahStok ?? detail.jumlahStok;

        if (produk.stok < finalJumlahStok) {
          return ResponseResult.error(res, 400, "Stok produk tidak mencukupi", [
            "stok_not_enough",
          ]);
        }

        // CEK DUPLIKAT
        const existingDetails =
          await BarangKeluarDetailServices.findByBarangKeluarId(
            detail.barangKeluarId,
          );

        const duplicate = existingDetails.some(
          (item) => item.id !== id && item.produk.id === produkId,
        );

        if (duplicate) {
          return ResponseResult.error(
            res,
            400,
            "Produk sudah ditambahkan pada daftar barang keluar",
            ["duplicate_produk"],
          );
        }
      }

      // VALIDASI STOK JIKA HANYA JUMLAH BERUBAH
      if (jumlahStok !== undefined && produkId === undefined) {
        if (detail.produk.stok < jumlahStok) {
          return ResponseResult.error(res, 400, "Stok produk tidak mencukupi", [
            "stok_not_enough",
          ]);
        }

        if (detail.jumlahStok === jumlahStok) {
          return ResponseResult.error(
            res,
            400,
            "Jumlah stok tidak mengalami perubahan",
            ["same_jumlah_stok"],
          );
        }
      }

      // UPDATE
      // Harga modal satuan tidak diubah.
      // HPP tetap null selama draft/rejected.
      const service = await BarangKeluarDetailServices.updateBarangKeluar({
        id,
        req: {
          ...(jumlahStok !== undefined && {
            jumlahStok,
          }),
          ...(produkId !== undefined && {
            produkId,
            hargaModalRataRata,
          }),
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal memperbarui detail barang keluar",
        );
      }

      return ResponseResult.success<ResponseBarangKeluarDetailType | null>(
        service,
        res,
        200,
        "Detail barang keluar berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE BARANG KELUAR DETAIL
  static async deleteBarangKeluar(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: {
          id: number;
          status: STATUS_INVENTORI_TYPE;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, status } = res.locals.validatedParams;

      // FIND DETAIL
      const detail = await BarangKeluarDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang keluar tidak ditemukan",
        );
      }

      // VALIDASI STATUS
      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail barang keluar tidak dapat dihapus pada status saat ini",
        );
      }

      // DELETE
      const deleted = await BarangKeluarDetailServices.deleteById({
        id,
      });

      if (!deleted) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus detail barang keluar",
        );
      }

      // UPDATE TOTAL NILAI BARANG KELUAR
      await BarangKeluarServices.decrementTotalNilai({
        id: detail.barangKeluarId,
        totalNilai: detail.jumlahStok * detail.hargaModalSatuan,
      });

      return ResponseResult.successNoContent(
        res,
        "Detail barang keluar berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }
}
