import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  ResponseStockOpnameDetailType,
  CreateStockOpnameDetailType,
  UpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";
import { StockOpnameServices } from "../services/stockOpname.service";
import { STATUS_STOCK_OPNAME_TYPE } from "../types/constant.types";
import { ProdukServices } from "../services/produk.service";
import { StockOpnameDetailServices } from "../services/stockOpnameDetail.service";

export class StockOpnameDetailControllers {
  // ============================================================
  // ADD PRODUK STOCK OPNAME
  // ============================================================

  static async addStockOpname(
    req: Request<{}, {}, CreateStockOpnameDetailType>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const { stockOpnameId, produkId, stokFisik } = req.body;

      // --------------------------------------------------------
      // VALIDASI STOK FISIK
      // --------------------------------------------------------

      if (stokFisik < 0) {
        return ResponseResult.error(
          res,
          400,
          "Stok fisik tidak boleh kurang dari 0",
          ["invalid_stok_fisik"],
        );
      }

      // --------------------------------------------------------
      // CEK STOCK OPNAME
      // --------------------------------------------------------

      const statusStockOpname =
        await StockOpnameServices.getStatusById(stockOpnameId);

      if (!statusStockOpname) {
        return ResponseResult.error(res, 404, "Stock opname tidak ditemukan");
      }

      // --------------------------------------------------------
      // VALIDASI STATUS
      // --------------------------------------------------------
      //
      // Produk hanya dapat ditambahkan ketika
      // stock opname masih DRAFT atau REJECTED.
      //
      // --------------------------------------------------------

      if (
        statusStockOpname !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        statusStockOpname !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menambahkan produk pada status stock opname ini",
        );
      }

      // --------------------------------------------------------
      // CARI PRODUK
      // --------------------------------------------------------

      const findProduk = await ProdukServices.findById({
        id: produkId,
      });

      if (!findProduk) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      // --------------------------------------------------------
      // VALIDASI DUPLIKASI PRODUK
      // --------------------------------------------------------
      //
      // Karena schema:
      //
      // @@unique([stockOpnameId, produkId])
      //
      // Satu produk hanya boleh muncul satu kali
      // dalam satu stock opname.
      //
      // --------------------------------------------------------

      const existingDetail =
        await StockOpnameDetailServices.findByStockOpnameAndProduk({
          stockOpnameId,
          produkId,
        });

      if (existingDetail) {
        return ResponseResult.error(
          res,
          400,
          "Produk sudah ditambahkan ke stock opname",
          ["duplicate_produk"],
        );
      }

      // --------------------------------------------------------
      // TAMBAH DETAIL
      // --------------------------------------------------------
      //
      // stokSistem diambil dari stok produk saat ini
      // sebagai snapshot.
      //
      // selisih dan status dihitung langsung
      // di dalam service.
      //
      // --------------------------------------------------------

      const service = await StockOpnameDetailServices.addStockOpname({
        req: [
          {
            stockOpnameId,

            produkId: findProduk.id,

            stokFisik,

            stokSistem: findProduk.stok,
          },
        ],
      });

      if (!service || service < 1) {
        return ResponseResult.error(
          res,
          400,
          "Gagal membuat detail stock opname",
        );
      }

      return ResponseResult.success<null>(
        null,
        res,
        201,
        "Success create stock opname detail",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // UPDATE PRODUK STOCK OPNAME
  // ============================================================

  static async updateStockOpname(
    req: Request<{}, {}, UpdateStockOpnameDetailType>,
    res: Response<
      ResponseStructure<ResponseStockOpnameDetailType | null>,
      {
        validatedParams: {
          id: number;
          status: Lowercase<STATUS_STOCK_OPNAME_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, status: statusRaw } = res.locals.validatedParams;

      const status = statusRaw.toUpperCase() as STATUS_STOCK_OPNAME_TYPE;

      // --------------------------------------------------------
      // STATUS VALIDATION
      // --------------------------------------------------------

      if (
        status === STATUS_STOCK_OPNAME_TYPE.PENDING ||
        status === STATUS_STOCK_OPNAME_TYPE.APPROVED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail stock opname tidak bisa diubah pada status ini",
        );
      }

      // --------------------------------------------------------
      // BODY
      // --------------------------------------------------------

      const { produkId, stokFisik } = req.body;

      // --------------------------------------------------------
      // FIND DETAIL
      // --------------------------------------------------------

      const oldDetail = await StockOpnameDetailServices.findById(id);

      if (!oldDetail) {
        return ResponseResult.error(
          res,
          404,
          "Detail stock opname tidak ditemukan",
        );
      }

      // --------------------------------------------------------
      // VALIDASI STOK FISIK
      // --------------------------------------------------------

      if (stokFisik !== undefined && stokFisik < 0) {
        return ResponseResult.error(
          res,
          400,
          "Stok fisik tidak boleh kurang dari 0",
          ["invalid_stok_fisik"],
        );
      }

      // --------------------------------------------------------
      // PRODUK BARU
      // --------------------------------------------------------

      let newProduk: {
        id: number;
        stok: number;
      } | null = null;

      if (produkId !== undefined) {
        const produk = await ProdukServices.findById({
          id: produkId,
        });

        if (!produk) {
          return ResponseResult.error(res, 404, "Produk tidak ditemukan");
        }

        // ------------------------------------------------------
        // PRODUK SAMA
        // ------------------------------------------------------

        if (oldDetail.produk.id === produkId) {
          return ResponseResult.error(res, 400, "Produk tidak boleh sama", [
            "same_produk",
          ]);
        }

        // ------------------------------------------------------
        // VALIDASI DUPLIKASI
        // ------------------------------------------------------

        const existingDetail =
          await StockOpnameDetailServices.findByStockOpnameAndProduk({
            stockOpnameId: oldDetail.stockOpnameId,
            produkId,
          });

        if (existingDetail) {
          return ResponseResult.error(
            res,
            400,
            "Produk sudah ada dalam stock opname ini",
            ["duplicate_produk"],
          );
        }

        newProduk = {
          id: produk.id,
          stok: produk.stok,
        };
      }

      // --------------------------------------------------------
      // UPDATE DETAIL
      // --------------------------------------------------------
      //
      // Jika produk berubah:
      //
      // stokSistem harus menggunakan snapshot
      // stok dari produk baru.
      //
      // --------------------------------------------------------

      const service = await StockOpnameDetailServices.updateStockOpname({
        id,

        req: {
          produkId,
          stokFisik,

          ...(newProduk && {
            stokSistem: newProduk.stok,
          }),
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal mengupdate detail stock opname",
        );
      }

      return ResponseResult.success<ResponseStockOpnameDetailType | null>(
        service,
        res,
        200,
        "Success update stock opname detail",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // DELETE PRODUK STOCK OPNAME
  // ============================================================

  static async deleteStockOpname(
    _req: Request,
    res: Response<
      ResponseStructure<null>,
      {
        validatedParams: {
          id: number;
          status: Lowercase<STATUS_STOCK_OPNAME_TYPE>;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      const { id, status: statusRaw } = res.locals.validatedParams;

      const status = statusRaw.toUpperCase() as STATUS_STOCK_OPNAME_TYPE;

      // --------------------------------------------------------
      // FIND DETAIL
      // --------------------------------------------------------

      const detail = await StockOpnameDetailServices.findById(id);

      if (!detail) {
        return ResponseResult.error(
          res,
          404,
          "Detail stock opname tidak ditemukan",
        );
      }

      // --------------------------------------------------------
      // STATUS VALIDATION
      // --------------------------------------------------------
      //
      // Detail tidak boleh dihapus jika stock opname
      // sudah diajukan atau sudah diverifikasi.
      //
      // Status yang masih dapat diubah:
      //
      // DRAFT
      // REJECTED
      //
      // --------------------------------------------------------

      if (
        status === STATUS_STOCK_OPNAME_TYPE.PENDING ||
        status === STATUS_STOCK_OPNAME_TYPE.APPROVED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail stock opname tidak dapat dihapus pada status ini",
        );
      }

      // --------------------------------------------------------
      // DELETE DETAIL
      // --------------------------------------------------------

      const deleted = await StockOpnameDetailServices.deleteById({
        id,
      });

      if (!deleted) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus detail stock opname",
        );
      }

      return ResponseResult.success(
        null,
        res,
        200,
        "Success delete stock opname detail",
      );
    } catch (error) {
      next(error);
    }
  }
}
