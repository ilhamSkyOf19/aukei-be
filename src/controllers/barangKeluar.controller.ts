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
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { ProdukServices } from "../services/produk.service";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { AuthRequest } from "../types/request.type";
import { PengajuanBarangServices } from "../services/pengajuanBarang.service";
import { Prisma } from "../../generated/prisma/client";
import { formatRangeDate } from "../helpers/helpers";

export class BarangKeluarControllers {
  // utils posted
  static async utilsPosted(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    data: ResponseBarangKeluarWithDetailType | null;
    message: string;
    customField?: string[];
  }> {
    // find barang Keluar detail
    const findBarangKeluar = await BarangKeluarServices.findDetail(id, tx);

    // check
    if (!findBarangKeluar) {
      return { data: null, message: "Barang keluar tidak ditemukan" };
    }

    // check barang Keluar detail
    if (!findBarangKeluar.detailBarangKeluars.length)
      return {
        data: null,
        message: "Mohon lengkapi daftar keluar sebelum memposting",
        customField: ["empty_barang_keluar"],
      };

    // find barang Keluar detail
    const findBarangKeluarDetails =
      await BarangKeluarDetailServices.findManyByIds(
        findBarangKeluar.detailBarangKeluars.map((item) => item.id),
        tx,
      );

    // check
    if (!findBarangKeluarDetails) {
      return {
        data: null,
        message: "Barang keluar detail tidak ditemukan",
      };
    }

    let service: ResponseBarangKeluarWithDetailType | null = null;

    // service
    if (tx) {
      service = await BarangKeluarServices.postedTx(
        {
          barangKeluarId: id,
          produks: findBarangKeluarDetails.map((item) => ({
            id: item.produk.id,
            stok: item.jumlahStok,
            barangKeluarDetailId: item.id,
          })),
          status: STATUS_INVENTORI_TYPE.POSTED,
        },
        tx,
        false,
      );
    } else {
      service = await BarangKeluarServices.posted({
        barangKeluarId: id,
        produks: findBarangKeluarDetails.map((item) => ({
          id: item.produk.id,
          stok: item.jumlahStok,
          barangKeluarDetailId: item.id,
        })),
        status: STATUS_INVENTORI_TYPE.POSTED,
      });
    }

    // check service
    if (!service) {
      return {
        data: null,
        message: "Gagal posted barang masuk",
      };
    }

    // push notifikasi
    await NotifikasiProdukServices.pushNotifikasiRaw(
      service.detailBarangKeluars.map(
        (item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum!,
        }),
        tx,
      ),
    );

    return {
      data: service,
      message: "success posted",
    };
  }

  // utils cancel posted
  static async utilsCancelPosted(
    id: number,
    status?: STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<{
    data: ResponseBarangKeluarWithDetailType | null;
    message: string;
  }> {
    // find barang keluar detail
    const findBarangKeluar = await BarangKeluarServices.findDetail(id);

    // check
    if (!findBarangKeluar) {
      return {
        data: null,
        message: "Barang keluar tidak ditemukan",
      };
    }

    // check date posted
    const isExpired =
      Date.now() -
        new Date(
          findBarangKeluar.postedAt ?? findBarangKeluar.updatedAt,
        ).getTime() >
      1 * 60 * 1000;

    if (isExpired) {
      return {
        data: null,
        message: "Barang keluar sudah tidak dapat dibatalkan",
      };
    }

    let service: ResponseBarangKeluarWithDetailType | null = null;

    // service
    service = await BarangKeluarServices.cancelPosted(id, status);

    // check service
    if (!service) {
      return {
        data: null,
        message: "Gagal posted barang keluar",
      };
    }

    return {
      data: service,
      message: "success",
    };
  }

  // create
  static async create(
    req: AuthRequest<{}, {}, CreateBarangKeluarForRequestType>,
    res: Response<ResponseStructure<ResponseBarangKeluarType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;

      // get role
      const { id, role } = req.data!;

      // find
      const getLastNumber =
        await BarangKeluarServices.findLastTodayBarangKeluar();

      // generate kode referensi
      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // create barang Keluar
      const service = await BarangKeluarServices.create({
        ownerAuthorId: role === ROLE_INTERNAL_TYPE.OWNER ? id : undefined,
        jenisKeluarId,
        keterangan,
        tanggalKeluar,
        kodeReferensi,
      });

      //   check service
      if (!service)
        return ResponseResult.error(res, 400, "Gagal membuat barang keluar");

      // push riwayat
      if (role === ROLE_INTERNAL_TYPE.KASIR) {
        // push notifikasi
        await PengajuanBarangServices.createRiwayat({
          barangKeluarId: service.id,
          authorId: id,
          keterangan: "Membuat data barang keluar",
          status: service.status,
        });
      }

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

      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({ startDate, endDate });

      // call service
      const service = await BarangKeluarServices.findAll({
        limit,
        page,
        search,
        sort,
        endDate: endDateValidated,
        startDate: startDateValidated,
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

  // find all
  static async findAllWithAuthor(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithMetaType | null>,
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
      const service = await BarangKeluarServices.findAllWithAuthor({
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

      // call posted
      const posted = await BarangKeluarControllers.utilsPosted(id);

      // check
      if (posted.data === null) {
        return ResponseResult.error(
          res,
          400,
          posted.message,
          posted.customField,
        );
      }

      return ResponseResult.success(
        posted.data,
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

      // call utils
      const service = await BarangKeluarControllers.utilsCancelPosted(id);

      if (service.data === null) {
        return ResponseResult.error(res, 400, service.message);
      }

      // push notifikasi
      await NotifikasiProdukServices.pushNotifikasiRaw(
        service.data.detailBarangKeluars.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum!,
        })),
      );

      return ResponseResult.success(
        service.data,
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

  // find all by author
  static async findAllByAuthor(
    req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithMetaType | null>,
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
      // get author id
      const id = req.data?.id;

      // get query from validated query
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      // call service
      const service = await BarangKeluarServices.findAllByAuthor({
        authorId: id!,
        query: {
          limit,
          page,
          search,
          sort,
          endDate,
          startDate,
        },
      });

      return ResponseResult.success(service, res, 200, "keluar");
    } catch (error) {
      next(error);
    }
  }
}
