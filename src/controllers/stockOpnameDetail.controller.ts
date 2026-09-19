import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import {
  CreateStockOpnameDetailArrayType,
  ResponseStockOpnameDetailType,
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
    req: Request<{}, {}, CreateStockOpnameDetailArrayType>,
    res: Response<ResponseStructure<ResponseStockOpnameDetailType[] | null>>,
    next: NextFunction,
  ) {
    try {
      const { stockOpnameId, details } = req.body;

      // ============================================================
      // CEK STOCK OPNAME
      // ============================================================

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

      // ============================================================
      // CEK DETAIL
      // ============================================================

      if (!details.length) {
        return ResponseResult.error(
          res,
          400,
          "Detail stock opname tidak boleh kosong",
        );
      }

      // ============================================================
      // AMBIL PRODUK ID
      // ============================================================

      const produkIds = details.map((item) => item.produkId);

      // ============================================================
      // CEK DUPLICATE DI DALAM REQUEST
      // ============================================================

      const uniqueProdukIds = new Set(produkIds);

      if (uniqueProdukIds.size !== produkIds.length) {
        return ResponseResult.error(
          res,
          400,
          "Terdapat produk yang duplikat dalam detail stock opname",
          ["duplicate_produk"],
        );
      }

      // ============================================================
      // CEK PRODUK YANG SUDAH ADA DI STOCK OPNAME
      // ============================================================

      const existingProdukIds =
        await StockOpnameDetailServices.findByStockOpnameAndProduks({
          stockOpnameId,
          produkId: produkIds,
        });

      if (existingProdukIds.length > 0) {
        return ResponseResult.error(
          res,
          409,
          "Terdapat produk yang sudah ditambahkan ke stock opname",
          ["duplicate_produk", `${existingProdukIds.join(", ")}`],
        );
      }

      // ============================================================
      // AMBIL SEMUA PRODUK
      // ============================================================

      const produkList = await Promise.all(
        produkIds.map((produkId) =>
          ProdukServices.findById({
            id: produkId,
          }),
        ),
      );

      // ============================================================
      // CEK PRODUK TIDAK DITEMUKAN
      // ============================================================

      const produkTidakDitemukan = produkList
        .map((produk, index) => ({
          produk,
          produkId: produkIds[index],
        }))
        .filter((item) => !item.produk)
        .map((item) => item.produkId);

      if (produkTidakDitemukan.length > 0) {
        return ResponseResult.error(
          res,
          404,
          "Terdapat produk yang tidak ditemukan",
          ["produk_not_found", `${produkTidakDitemukan.join(", ")}`],
        );
      }

      // ============================================================
      // MAPPING DATA
      // ============================================================

      const data = details.map((detail, index) => {
        const produk = produkList[index]!;

        return {
          stockOpnameId,

          produkId: detail.produkId,

          stokFisik: detail.stokFisik,

          jenisPenyesuaian: detail.jenisPenyesuaian,

          keteranganPenyesuaian: detail.keteranganPenyesuaian,

          stokSistem: produk.stok,

          hargaModalSatuan:
            produk.hargaModalRataRata > 0
              ? produk.hargaModalRataRata
              : produk.hargaBeli,
        };
      });

      // ============================================================
      // CREATE MANY
      // ============================================================

      const service = await StockOpnameDetailServices.createMany({
        req: data,
      });

      return ResponseResult.success<ResponseStockOpnameDetailType[]>(
        service,
        res,
        201,
        "Success create stock opname details",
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
        };
      }
    >,

    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const { jenisPenyesuaian, keteranganPenyesuaian, produkId, stokFisik } =
        req.body;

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

      if (produkId !== undefined && produkId !== old.produk.id) {
        const produk = await ProdukServices.findById({
          id: produkId,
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
          keteranganPenyesuaian,

          produkId,

          stokFisik,

          stokSistem,

          hargaModalSatuan,

          jenisPenyesuaian: req.body.jenisPenyesuaian,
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
