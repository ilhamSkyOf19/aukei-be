import { NextFunction, Request, Response } from "express";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PaginationType } from "../models/pagination.model";
import {
  CreateBarangKeluarForRequestType,
  ResponseBarangKeluarType,
  ResponseBarangKeluarWithDetailType,
  ResponseBarangKeluarWithMetaType,
  UpdateBarangKeluarForRequestType,
} from "../models/barangKeluar.model";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { BarangKeluarDetailServices } from "../services/barangKeluarDetail.service";
import {
  JENIS_NOTIFIKASI_PRODUK_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { ProdukServices } from "../services/produk.service";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { generateJenisNotifikasiProduk } from "../helpers/helpers";
import { CreateNotifikasiProdukType } from "../models/notifikasiProduk.model";

export class BarangKeluarControllers {
  // create
  static async create(
    req: Request<{}, {}, CreateBarangKeluarForRequestType>,
    res: Response<ResponseStructure<ResponseBarangKeluarType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;

      // find
      const getLastNumber =
        await BarangKeluarServices.findLastTodayBarangKeluar();

      // generate kode referensi
      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // create barang Keluar
      const service = await BarangKeluarServices.create({
        jenisKeluarId,
        keterangan,
        tanggalKeluar,
        kodeReferensi,
      });

      //   check service
      if (!service)
        return ResponseResult.error(res, 400, "Gagal membuat barang keluar");

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: Request<{}, {}, UpdateBarangKeluarForRequestType>,
    res: Response<
      ResponseStructure<ResponseBarangKeluarType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // get body
      const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;

      // create barang Keluar
      const service = await BarangKeluarServices.update({
        id,
        req: {
          tanggalKeluar,
          keterangan,
          jenisKeluarId,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success update data barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithMetaType | null>,
      { validatedQuery: PaginationType }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
      const { limit, page, search, sort } = res.locals.validatedQuery;

      // call service
      const service = await BarangKeluarServices.findAll({
        limit,
        page,
        search,
        sort,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // find detail
  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // call service
      const service = await BarangKeluarServices.findDetail(id);

      // check service
      if (!service)
        return ResponseResult.error(res, 404, "Barang keluar tidak ditemukan");

      return ResponseResult.success<ResponseBarangKeluarWithDetailType | null>(
        service,
        res,
        200,
        "Success get detail barang keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // posted
  static async posted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // find barang Keluar detail
      const findBarangKeluar = await BarangKeluarServices.findDetail(id);

      // check
      if (!findBarangKeluar) {
        return ResponseResult.error(res, 400, "Barang Keluar tidak ditemukan");
      }

      // check barang Keluar detail
      if (!findBarangKeluar.detailBarangKeluars.length)
        return ResponseResult.error(
          res,
          400,
          "Mohon lengkapi daftar barang Keluar sebelum memposting",
          ["empty_barang_keluar"],
        );
      // find barang Keluar detail
      const findBarangKeluarDetails =
        await BarangKeluarDetailServices.findManyByIds(
          findBarangKeluar.detailBarangKeluars.map((item) => item.id),
        );

      // check
      if (!findBarangKeluarDetails) {
        return ResponseResult.error(
          res,
          400,
          "Barang Keluar detail tidak ditemukan",
        );
      }

      // service
      const service = await BarangKeluarServices.posted({
        barangKeluarId: id,
        produks: findBarangKeluarDetails.map((item) => ({
          id: item.produk.id,
          stok: item.jumlahStok,
        })),
        status: STATUS_INVENTORI_TYPE.POSTED,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal posted barang Keluar");
      }

      // push notifikasi
      const dataNotifikasi: CreateNotifikasiProdukType[] =
        service.detailBarangKeluars
          .filter(
            (item) =>
              generateJenisNotifikasiProduk({
                stokCurrent: item.produk.stok,
                stokMinimum: item.stokMinimum!,
              }) !== null,
          )
          .map((item) => ({
            produkId: item.produk.id,
            jenisNotifikasiProduk: generateJenisNotifikasiProduk({
              stokCurrent: item.produk.stok,
              stokMinimum: item.stokMinimum!,
            })!,
            stok: item.produk.stok,
          }));

      // push notifikasi
      if (dataNotifikasi.length > 0) {
        await NotifikasiProdukServices.createMany(dataNotifikasi);
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Success posted barang Keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  static async cancelPosted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // find barang keluar detail
      const findBarangKeluar = await BarangKeluarServices.findDetail(id);

      // check
      if (!findBarangKeluar) {
        return ResponseResult.error(res, 400, "Barang keluar tidak ditemukan");
      }

      // check date posted
      const isExpired =
        Date.now() - new Date(findBarangKeluar.createdAt).getTime() >
        24 * 60 * 60 * 1000;

      if (isExpired) {
        return ResponseResult.error(
          res,
          400,
          "Barang keluar sudah tidak dapat dibatalkan",
        );
      }

      // check barang keluar detail
      if (!findBarangKeluar.detailBarangKeluars.length)
        return ResponseResult.error(
          res,
          400,
          "Mohon lengkapi daftar barang keluar sebelum memposting",
        );
      // find barang keluar detail
      const findBarangKeluarDetails =
        await BarangKeluarDetailServices.findManyByIds(
          findBarangKeluar.detailBarangKeluars.map((item) => item.id),
        );

      // check
      if (!findBarangKeluarDetails) {
        return ResponseResult.error(
          res,
          400,
          "Barang keluar detail tidak ditemukan",
        );
      }

      // service
      const service = await BarangKeluarServices.posted({
        barangKeluarId: id,
        produks: findBarangKeluarDetails.map((item) => ({
          id: item.produk.id,
          stok: item.jumlahStok,
        })),
        status: STATUS_INVENTORI_TYPE.DRAFT,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal posted barang keluar");
      }

      return ResponseResult.success(
        service,
        res,
        200,
        "Success posted barang keluar",
      );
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

      // find barang Keluar with detail
      const findBarangKeluar = await BarangKeluarServices.findDetail(id);

      // check
      if (!findBarangKeluar) {
        return ResponseResult.error(res, 404, "Barang Keluar tidak ditemukan");
      }

      // check status
      if (findBarangKeluar.status === STATUS_INVENTORI_TYPE.POSTED) {
        // update stock
        await Promise.all(
          findBarangKeluar.detailBarangKeluars.map(async (item) => {
            const result = await ProdukServices.incrementStok({
              id: item.produk.id,
              stok: item.jumlahStok,
            });

            if (!result) return;
          }),
        );
      }

      // delete barang Keluar
      const service = await BarangKeluarServices.delete(id);

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang Keluar");
      }

      return ResponseResult.successNoContent(
        res,
        "Success delete barang Keluar",
      );
    } catch (error) {
      next(error);
    }
  }

  // delete many
  static async deleteMany(
    req: Request<{}, {}, { ids: number[] }>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      // get id from params
      const { ids } = req.body;

      // find barang Keluar with detail
      const findBarangKeluar = await BarangKeluarServices.findManyByIds(ids);

      // check
      if (!findBarangKeluar) {
        return ResponseResult.error(res, 404, "Barang Keluar tidak ditemukan");
      }

      // check status
      if (
        findBarangKeluar.some(
          (item) => item.status === STATUS_INVENTORI_TYPE.POSTED,
        )
      ) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menghapus barang Keluar yang sudah diposting",
        );
      }

      // delete barang Keluar
      const service = await BarangKeluarServices.deleteMany(ids);

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang Keluar");
      }

      return ResponseResult.successNoContent(
        res,
        "Success delete barang Keluar",
      );
    } catch (error) {
      next(error);
    }
  }
}
