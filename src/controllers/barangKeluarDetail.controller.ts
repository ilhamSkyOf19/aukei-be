import { NextFunction, Request, Response } from "express";

import { ProdukServices } from "../services/produk.service";
import { ResponseResult, ResponseStructure } from "../types/response.type";

import {
  CreateBarangKeluarDetailType,
  ResponseBarangKeluarDetailType,
  UpdateBarangKeluarDetailType,
} from "../models/barangKeluarDetail.model";

import { BarangKeluarDetailServices } from "../services/barangKeluarDetail.service";

import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { BarangKeluarServices } from "../services/barangKeluar.service";

export class BarangKeluarDetailControllers {
  // ============================================================
  // ADD BARANG KELUAR DETAIL
  // ============================================================

  static async addBarangKeluar(
    req: Request<{}, {}, CreateBarangKeluarDetailType>,
    res: Response<ResponseStructure<ResponseBarangKeluarDetailType | null>>,
    next: NextFunction,
  ) {
    try {
      const { barangKeluarId, jumlahStok, produkId } = req.body;

      // --------------------------------------------------------
      // VALIDASI JUMLAH
      // --------------------------------------------------------

      if (jumlahStok <= 0) {
        return ResponseResult.error(
          res,
          400,
          "Jumlah stok harus lebih dari 0",
          ["invalid_jumlah_stok"],
        );
      }

      // --------------------------------------------------------
      // CEK STATUS BARANG KELUAR
      // --------------------------------------------------------

      const statusBarangKeluar =
        await BarangKeluarDetailServices.getStatusById(barangKeluarId);

      if (!statusBarangKeluar) {
        return ResponseResult.error(res, 404, "Barang keluar tidak ditemukan");
      }

      if (statusBarangKeluar === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menambahkan produk pada barang keluar yang sudah diposting",
        );
      }

      if (statusBarangKeluar === STATUS_INVENTORI_TYPE.PENDING) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menambahkan produk pada barang keluar yang sedang diajukan",
        );
      }

      // --------------------------------------------------------
      // CARI PRODUK
      // --------------------------------------------------------

      const produk = await ProdukServices.findById({
        id: produkId,
      });

      if (!produk) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      // --------------------------------------------------------
      // VALIDASI STOK
      // --------------------------------------------------------
      //
      // Ini hanya validasi awal untuk UX.
      //
      // Validasi final tetap dilakukan ketika POSTED
      // di dalam transaction.
      //
      // --------------------------------------------------------

      if (produk.stok < jumlahStok) {
        return ResponseResult.error(res, 400, "Stok tidak mencukupi", [
          "stok_not_enough",
        ]);
      }

      // --------------------------------------------------------
      // CEK DETAIL PRODUK DUPLIKAT
      // --------------------------------------------------------

      const existingDetails =
        await BarangKeluarDetailServices.findByBarangKeluarId(barangKeluarId);

      const isDuplicate = existingDetails.some(
        (detail) => detail.produk.id === produkId,
      );

      if (isDuplicate) {
        return ResponseResult.error(
          res,
          400,
          "Produk sudah ditambahkan pada barang keluar",
          ["duplicate_produk"],
        );
      }

      // --------------------------------------------------------
      // CREATE DETAIL
      // --------------------------------------------------------
      //
      // hargaModalSatuan TIDAK dikirim.
      //
      // HPP baru ditentukan saat POSTED.
      //
      // --------------------------------------------------------

      const service = await BarangKeluarDetailServices.addBarangKeluar({
        req: {
          barangKeluarId,
          produkId,
          jumlahStok,
          hargaModal: produk.hargaModalRataRata,
        },
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang keluar");
      }

      // --------------------------------------------------------
      // UPDATE TOTAL NILAI BARANG KELUAR
      // --------------------------------------------------------

      await BarangKeluarServices.incrementTotalNilai({
        id: service.barangKeluarId,
        totalNilai: service.jumlahStok * service.hargaModalSatuan,
      });

      return ResponseResult.success<ResponseBarangKeluarDetailType | null>(
        service,
        res,
        201,
        "Success create barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // UPDATE BARANG KELUAR DETAIL
  // ============================================================

  static async updateBarangKeluar(
    req: Request<{}, {}, UpdateBarangKeluarDetailType>,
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

      // --------------------------------------------------------
      // STATUS
      // --------------------------------------------------------

      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Barang keluar tidak dapat diubah",
        );
      }

      // --------------------------------------------------------
      // BODY
      // --------------------------------------------------------

      const { jumlahStok, produkId } = req.body;

      // --------------------------------------------------------
      // FIND DETAIL LAMA
      // --------------------------------------------------------

      const detail = await BarangKeluarDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang keluar tidak ditemukan",
        );
      }

      // --------------------------------------------------------
      // VALIDASI JUMLAH
      // --------------------------------------------------------

      if (jumlahStok !== undefined && jumlahStok <= 0) {
        return ResponseResult.error(
          res,
          400,
          "Jumlah stok harus lebih dari 0",
          ["invalid_jumlah_stok"],
        );
      }

      // harga modal
      let hargaModalRataRata: number = 0;

      // --------------------------------------------------------
      // VALIDASI PRODUK
      // --------------------------------------------------------

      if (produkId !== undefined) {
        const produk = await ProdukServices.findById({
          id: produkId,
        });

        if (!produk) {
          return ResponseResult.error(res, 404, "Produk tidak ditemukan");
        }

        hargaModalRataRata = Number(produk.hargaModalRataRata);

        if (detail.produk.id === produkId) {
          return ResponseResult.error(res, 400, "Produk tidak boleh sama", [
            "same_produk",
          ]);
        }

        // ------------------------------------------------------
        // VALIDASI STOK PRODUK BARU
        // ------------------------------------------------------

        const finalJumlahStok = jumlahStok ?? detail.jumlahStok;

        if (produk.stok < finalJumlahStok) {
          return ResponseResult.error(res, 400, "Stok tidak mencukupi", [
            "stok_not_enough",
          ]);
        }

        // ------------------------------------------------------
        // CEK DUPLIKAT
        // ------------------------------------------------------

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
            "Produk sudah ditambahkan pada barang keluar",
            ["duplicate_produk"],
          );
        }
      }

      // --------------------------------------------------------
      // VALIDASI STOK JIKA HANYA JUMLAH BERUBAH
      // --------------------------------------------------------

      if (jumlahStok !== undefined && produkId === undefined) {
        if (detail.produk.stok < jumlahStok) {
          return ResponseResult.error(res, 400, "Stok tidak mencukupi", [
            "stok_not_enough",
          ]);
        }

        if (detail.jumlahStok === jumlahStok) {
          return ResponseResult.error(res, 400, "Jumlah stok tidak berubah", [
            "same_jumlah_stok",
          ]);
        }
      }

      // --------------------------------------------------------
      // UPDATE
      // --------------------------------------------------------
      //
      // Tidak ada hargaModalSatuan.
      //
      // HPP tetap null selama draft/rejected.
      //
      // --------------------------------------------------------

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
        return ResponseResult.error(res, 400, "Gagal mengupdate barang keluar");
      }

      return ResponseResult.success<ResponseBarangKeluarDetailType | null>(
        service,
        res,
        200,
        "Success update barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // DELETE BARANG KELUAR DETAIL
  // ============================================================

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

      // --------------------------------------------------------
      // FIND DETAIL
      // --------------------------------------------------------

      const detail = await BarangKeluarDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail barang keluar tidak ditemukan",
        );
      }

      // --------------------------------------------------------
      // STATUS
      // --------------------------------------------------------

      if (
        status === STATUS_INVENTORI_TYPE.POSTED ||
        status === STATUS_INVENTORI_TYPE.PENDING
      ) {
        return ResponseResult.error(
          res,
          400,
          "Barang keluar tidak dapat dihapus",
        );
      }

      // --------------------------------------------------------
      // DELETE
      // --------------------------------------------------------

      const deleted = await BarangKeluarDetailServices.deleteById({
        id,
      });

      if (!deleted) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang keluar");
      }

      // --------------------------------------------------------
      // UPDATE TOTAL NILAI BARANG KELUAR
      // --------------------------------------------------------

      await BarangKeluarServices.decrementTotalNilai({
        id: detail.barangKeluarId,
        totalNilai: detail.jumlahStok * detail.hargaModalSatuan,
      });

      return ResponseResult.successNoContent(
        res,
        "Success delete barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }
}
