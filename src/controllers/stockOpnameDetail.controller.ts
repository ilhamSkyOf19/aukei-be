import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  ResponseStockOpnameDetailType,
  CreateStockOpnameDetailType,
  UpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";
import { StockOpnameServices } from "../services/stockOpname.service";
import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";
import { ProdukServices } from "../services/produk.service";
import { StockOpnameDetailServices } from "../services/stockOpnameDetail.service";

export class StockOpnameDetailControllers {
  // ============================================================
  // CREATE
  // ============================================================

  static async create(
    req: Request<{}, {}, CreateStockOpnameDetailType>,

    res: Response<ResponseStructure<ResponseStockOpnameDetailType | null>>,

    next: NextFunction,
  ) {
    try {
      const {
        stockOpnameId,
        produkId,
        stokFisik,
        jenisPenyesuaian,
        keteranganPenyesuaian,
      } = req.body;

      const status = await StockOpnameServices.getStatusById(stockOpnameId);

      if (!status) {
        return ResponseResult.error(res, 404, "Stock opname tidak ditemukan");
      }

      if (
        status !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail stock opname tidak dapat ditambahkan pada status ini",
        );
      }

      const produk = await ProdukServices.findById({
        id: produkId,
      });

      if (!produk) {
        return ResponseResult.error(res, 404, "Produk tidak ditemukan");
      }

      const duplicate =
        await StockOpnameDetailServices.findByStockOpnameAndProduk({
          stockOpnameId,
          produkId,
        });

      if (duplicate) {
        return ResponseResult.error(
          res,
          400,
          "Produk sudah ditambahkan ke stock opname",
          ["duplicate_produk"],
        );
      }

      const service = await StockOpnameDetailServices.create({
        req: {
          stockOpnameId,

          produkId,

          stokFisik,

          jenisPenyesuaian,

          keteranganPenyesuaian,

          stokSistem: produk.stok,

          hargaModalSatuan: Number(produk.hargaModalRataRata),
        },
      });

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create stock opname detail",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // UPDATE
  // ============================================================

  static async update(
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

      if (
        status !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return ResponseResult.error(
          res,
          400,
          "Detail stock opname tidak dapat diubah pada status ini",
        );
      }

      const old = await StockOpnameDetailServices.findById(id);

      if (!old) {
        return ResponseResult.error(
          res,
          404,
          "Detail stock opname tidak ditemukan",
        );
      }

      let stokSistem: number | undefined;

      let hargaModalSatuan: number | undefined;

      if (
        req.body.produkId !== undefined &&
        req.body.produkId !== old.produk.id
      ) {
        const produk = await ProdukServices.findById({
          id: req.body.produkId,
        });

        if (!produk) {
          return ResponseResult.error(res, 404, "Produk tidak ditemukan");
        }

        const duplicate =
          await StockOpnameDetailServices.findByStockOpnameAndProduk({
            stockOpnameId: old.stockOpnameId,

            produkId: produk.id,
          });

        if (duplicate) {
          return ResponseResult.error(
            res,
            400,
            "Produk sudah ada dalam stock opname ini",
            ["duplicate_produk"],
          );
        }

        stokSistem = produk.stok;

        hargaModalSatuan = Number(produk.hargaModalRataRata);
      }

      const service = await StockOpnameDetailServices.update({
        id,

        req: {
          ...req.body,

          stokSistem,

          hargaModalSatuan,
        },
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal mengupdate detail stock opname",
        );
      }

      return ResponseResult.success(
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
