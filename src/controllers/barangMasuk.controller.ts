import { NextFunction, Request, Response } from "express";
import {
  CreateBarangMasukForRequestType,
  ResponseBarangMasukWithDetailType,
  ResponseBarangMasukType,
  ResponseBarangMasukWithMetaType,
  UpdateBarangMasukForRequestType,
  // PostedType,
} from "../models/barangMasuk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { PaginationType } from "../models/pagination.model";
import { BarangMasukDetailServices } from "../services/barangMasukDetail.service";
import {
  JENIS_NOTIFIKASI_PRODUK_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { generateJenisNotifikasiProduk } from "../helpers/helpers";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { PushNotifikasiProdukType } from "../models/notifikasiProduk.model";

export class BarangMasukControllers {
  // create
  static async create(
    req: Request<{}, {}, CreateBarangMasukForRequestType>,
    res: Response<ResponseStructure<ResponseBarangMasukType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { tanggalMasuk, keterangan } = req.body;

      // find
      const getLastNumber =
        await BarangMasukServices.findLastTodayBarangMasuk();

      // generate kode referensi
      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // create barang masuk
      const service = await BarangMasukServices.create({
        keterangan,
        tanggalMasuk,
        kodeReferensi,
      });

      //   check service
      if (!service)
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");

      return ResponseResult.success(
        service,
        res,
        201,
        "Success create barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // update
  static async update(
    req: Request<{}, {}, UpdateBarangMasukForRequestType>,
    res: Response<
      ResponseStructure<ResponseBarangMasukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // get body
      const { tanggalMasuk, keterangan } = req.body;

      // create barang masuk
      const service = await BarangMasukServices.update({
        id,
        req: {
          tanggalMasuk,
          keterangan,
        },
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success update data barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // find all
  static async findAll(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithMetaType | null>,
      {
        validatedQuery: PaginationType & {
          startDate?: string;
          endDate?: string;
        };
      }
    >,
    next: NextFunction,
  ) {
    try {
      // get query from validated query
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      // call service
      const service = await BarangMasukServices.findAll({
        limit,
        page,
        search,
        sort,
        endDate,
        startDate,
      });

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get all barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // find detail
  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id from validated params
      const { id } = res.locals.validatedParams;

      // call service
      const service = await BarangMasukServices.findDetail(id);

      // check service
      if (!service)
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");

      return ResponseResult.success(
        service,
        res,
        200,
        "Success get detail barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // posted
  static async posted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // find barang masuk detail
      const findBarangMasuk = await BarangMasukServices.findDetail(id);

      // check
      if (!findBarangMasuk) {
        return ResponseResult.error(res, 400, "Barang masuk tidak ditemukan");
      }

      // check barang masuk detail
      if (!findBarangMasuk.detailBarangMasuks.length)
        return ResponseResult.error(
          res,
          400,
          "Mohon lengkapi daftar barang masuk sebelum memposting",
          ["empty_barang_masuk"],
        );
      // find barang masuk detail
      const findBarangMasukDetails =
        await BarangMasukDetailServices.findManyByIds(
          findBarangMasuk.detailBarangMasuks.map((item) => item.id),
        );

      // check
      if (!findBarangMasukDetails) {
        return ResponseResult.error(
          res,
          400,
          "Barang masuk detail tidak ditemukan",
        );
      }

      //  get stok
      const getFinalStok: {
        id: number;
        stok: number;
      }[] = findBarangMasukDetails.map((item) => {
        // get kepingan
        const getKepingan = item.produk.isiPerBox * item.jumlahBox;

        // return
        return {
          id: item.produk.id,
          stok: item.produk.stok + getKepingan,
        };
      });

      if (getFinalStok.some((item) => item === null)) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // service
      const service = await BarangMasukServices.posted({
        barangMasukId: id,
        produks: getFinalStok,
        status: STATUS_INVENTORI_TYPE.POSTED,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal posted barang masuk");
      }

      // push notifikasi
      await NotifikasiProdukServices.pushNotifikasi(
        service.detailBarangMasuks.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum!,
        })),
      );

      return ResponseResult.success(
        service,
        res,
        200,
        "Success posted barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // posted
  static async cancelPosted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // find barang masuk detail
      const findBarangMasuk = await BarangMasukServices.findDetail(id);

      // check
      if (!findBarangMasuk) {
        return ResponseResult.error(res, 400, "Barang masuk tidak ditemukan");
      }

      // check date posted
      const isExpired =
        Date.now() - new Date(findBarangMasuk.createdAt).getTime() >
        24 * 60 * 60 * 1000;

      if (isExpired) {
        return ResponseResult.error(
          res,
          400,
          "Barang masuk sudah tidak dapat dibatalkan",
        );
      }

      // check barang masuk detail
      if (!findBarangMasuk.detailBarangMasuks.length)
        return ResponseResult.error(
          res,
          400,
          "Mohon lengkapi daftar barang masuk sebelum memposting",
        );
      // find barang masuk detail
      const findBarangMasukDetails =
        await BarangMasukDetailServices.findManyByIds(
          findBarangMasuk.detailBarangMasuks.map((item) => item.id),
        );

      // check
      if (!findBarangMasukDetails) {
        return ResponseResult.error(
          res,
          400,
          "Barang masuk detail tidak ditemukan",
        );
      }

      //  get stok
      const getFinalStok: {
        id: number;
        stok: number;
      }[] = findBarangMasukDetails.map((item) => {
        // get kepingan
        const getKepingan = item.produk.isiPerBox * item.jumlahBox;

        // return
        return {
          id: item.produk.id,
          stok: item.produk.stok - getKepingan,
        };
      });

      if (getFinalStok.some((item) => item === null)) {
        return ResponseResult.error(res, 400, "Produk tidak ditemukan");
      }

      // service
      const service = await BarangMasukServices.posted({
        barangMasukId: id,
        produks: getFinalStok,
        status: STATUS_INVENTORI_TYPE.DRAFT,
      });

      // check service
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal posted barang masuk");
      }

      // push notifikasi
      await NotifikasiProdukServices.pushNotifikasi(
        service.detailBarangMasuks.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum!,
        })),
      );

      return ResponseResult.success(
        service,
        res,
        200,
        "Success posted barang masuk",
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

      // find barang masuk with detail
      const findBarangMasuk = await BarangMasukServices.findDetail(id);

      // check
      if (!findBarangMasuk) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

      // check status
      if (findBarangMasuk.status === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menghapus barang masuk yang sudah diposting",
        );
      }

      // delete barang masuk
      const service = await BarangMasukServices.delete(id);

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang masuk");
      }

      return ResponseResult.successNoContent(
        res,
        "Success delete barang masuk",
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

      // find barang masuk with detail
      const findBarangMasuk = await BarangMasukServices.findManyByIds(ids);

      // check
      if (!findBarangMasuk) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

      // check status
      if (
        findBarangMasuk.some(
          (item) => item.status === STATUS_INVENTORI_TYPE.POSTED,
        )
      ) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menghapus barang masuk yang sudah diposting",
        );
      }

      // delete barang masuk
      const service = await BarangMasukServices.deleteMany(ids);

      // check
      if (!service) {
        return ResponseResult.error(res, 400, "Gagal menghapus barang masuk");
      }

      return ResponseResult.successNoContent(
        res,
        "Success delete barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }
}
