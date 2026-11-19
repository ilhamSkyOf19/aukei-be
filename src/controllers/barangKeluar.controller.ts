import { NextFunction, Request, Response } from "express";
import { Prisma } from "../../generated/prisma/client";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { PaginationType } from "../models/pagination.model";
import {
  RequestCreateBarangKeluarType,
  RequestUpdateBarangKeluarType,
  ResponseBarangKeluarType,
  ResponseBarangKeluarWithDetailType,
  ResponseBarangKeluarWithMetaType,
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
import { formatRangeDate } from "../helpers/date";

export class BarangKeluarControllers {
  // UTILS POSTED
  static async utilsPosted(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    data: ResponseBarangKeluarWithDetailType | null;
    message: string;
    customField?: string[];
  }> {
    // Find barang keluar
    const findBarangKeluar = await BarangKeluarServices.findWithDaftarBarang(
      id,
      tx,
    );

    if (!findBarangKeluar) {
      return {
        data: null,
        message: "Data barang keluar tidak ditemukan",
      };
    }

    // Check barang keluar details
    if (!findBarangKeluar.detailBarangKeluars.length) {
      return {
        data: null,
        message: "Lengkapi daftar barang keluar sebelum memposting",
        customField: ["empty_barang_keluar"],
      };
    }

    // check stock
    if (
      findBarangKeluar?.detailBarangKeluars?.some(
        (item) => item.jumlahStok > item.produk.stok,
      )
    ) {
      return {
        data: null,
        message: "Stok produk tidak mencukupi",
        customField: ["stok_not_enough"],
      };
    }

    let service: ResponseBarangKeluarWithDetailType | null = null;

    if (tx) {
      service = await BarangKeluarServices.postedTx(
        {
          barangKeluarId: id,
          produks: findBarangKeluar.detailBarangKeluars.map((item) => ({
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
        produks: findBarangKeluar.detailBarangKeluars.map((item) => ({
          id: item.produk.id,
          stok: item.jumlahStok,
          barangKeluarDetailId: item.id,
        })),
        status: STATUS_INVENTORI_TYPE.POSTED,
      });
    }

    if (!service) {
      return {
        data: null,
        message: "Gagal memposting barang keluar",
      };
    }

    // Push notification
    await NotifikasiProdukServices.pushNotifikasiRaw(
      findBarangKeluar.detailBarangKeluars.map((item) => ({
        produkId: item.produk.id,
        stokCurrent: item.produk.stok,
        stokMinimum: item.stokMinimum!,
      })),
      tx,
    );

    return {
      data: service,
      message: "Barang keluar berhasil diposting",
    };
  }

  // UTILS CANCEL POSTED
  static async utilsCancelPosted(
    id: number,
    status?: STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<{
    data: ResponseBarangKeluarWithDetailType | null;
    message: string;
  }> {
    const findBarangKeluar = await BarangKeluarServices.findDetail(id);

    if (!findBarangKeluar) {
      return {
        data: null,
        message: "Data barang keluar tidak ditemukan",
      };
    }

    // Check posting date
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

    const service = await BarangKeluarServices.cancelPosted(id, status);

    if (!service) {
      return {
        data: null,
        message: "Gagal membatalkan posting barang keluar",
      };
    }

    return {
      data: service,
      message: "Posting barang keluar berhasil dibatalkan",
    };
  }

  // CREATE
  static async create(
    req: AuthRequest<{}, {}, RequestCreateBarangKeluarType>,
    res: Response<ResponseStructure<ResponseBarangKeluarType | null>>,
    next: NextFunction,
  ) {
    try {
      const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;
      const { id, role } = req.data!;

      const getLastNumber =
        await BarangKeluarServices.findLastTodayBarangKeluar();

      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      const service = await BarangKeluarServices.create({
        ownerAuthorId: role === ROLE_INTERNAL_TYPE.OWNER ? id : undefined,
        jenisKeluarId,
        keterangan,
        tanggalKeluar,
        kodeReferensi,
      });

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal membuat data barang keluar",
        );
      }

      // Push history
      if (role === ROLE_INTERNAL_TYPE.KASIR) {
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
        "Data barang keluar berhasil dibuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // UPDATE
  static async update(
    req: Request<{}, {}, RequestUpdateBarangKeluarType>,
    res: Response<
      ResponseStructure<ResponseBarangKeluarType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;
      const { tanggalKeluar, keterangan, jenisKeluarId } = req.body;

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
        "Data barang keluar berhasil diperbarui",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL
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
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({ startDate, endDate });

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
        "Data barang keluar berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL WITH AUTHOR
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
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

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
        "Data barang keluar berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND DETAIL
  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await BarangKeluarServices.findDetail(id);

      if (!service) {
        return ResponseResult.error(
          res,
          404,
          "Data barang keluar tidak ditemukan",
        );
      }

      return ResponseResult.success<ResponseBarangKeluarWithDetailType | null>(
        service,
        res,
        200,
        "Detail barang keluar berhasil dimuat",
      );
    } catch (error) {
      next(error);
    }
  }

  // POSTED
  static async posted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const posted = await BarangKeluarControllers.utilsPosted(id);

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
        "Barang keluar berhasil diposting",
      );
    } catch (error) {
      next(error);
    }
  }

  // CANCEL POSTED
  static async cancelPosted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangKeluarWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const findBarangKeluar =
        await BarangKeluarServices.findWithDaftarBarang(id);

      if (!findBarangKeluar) {
        return ResponseResult.error(
          res,
          404,
          "Data barang keluar tidak ditemukan",
        );
      }

      const service = await BarangKeluarControllers.utilsCancelPosted(id);

      if (service.data === null) {
        return ResponseResult.error(res, 400, service.message);
      }

      await NotifikasiProdukServices.pushNotifikasiRaw(
        findBarangKeluar.detailBarangKeluars.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum!,
        })),
      );

      return ResponseResult.success(
        service.data,
        res,
        200,
        "Posting barang keluar berhasil dibatalkan",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE
  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const findBarangKeluar =
        await BarangKeluarServices.findWithDaftarBarang(id);

      if (!findBarangKeluar) {
        return ResponseResult.error(
          res,
          404,
          "Data barang keluar tidak ditemukan",
        );
      }

      if (findBarangKeluar.status === STATUS_INVENTORI_TYPE.POSTED) {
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

      const service = await BarangKeluarServices.delete(id);

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus data barang keluar",
        );
      }

      return ResponseResult.successNoContent(
        res,
        "Data barang keluar berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }

  // DELETE MANY
  static async deleteMany(
    req: Request<{}, {}, { ids: number[] }>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const { ids } = req.body;

      const findBarangKeluar = await BarangKeluarServices.findManyByIds(ids);

      if (!findBarangKeluar) {
        return ResponseResult.error(
          res,
          404,
          "Data barang keluar tidak ditemukan",
        );
      }

      if (
        findBarangKeluar.some(
          (item) => item.status === STATUS_INVENTORI_TYPE.POSTED,
        )
      ) {
        return ResponseResult.error(
          res,
          400,
          "Data barang keluar yang sudah diposting tidak dapat dihapus",
        );
      }

      const service = await BarangKeluarServices.deleteMany(ids);

      if (!service) {
        return ResponseResult.error(
          res,
          400,
          "Gagal menghapus data barang keluar",
        );
      }

      return ResponseResult.successNoContent(
        res,
        "Data barang keluar berhasil dihapus",
      );
    } catch (error) {
      next(error);
    }
  }

  // FIND ALL BY AUTHOR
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
      const id = req.data?.id;

      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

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
}
