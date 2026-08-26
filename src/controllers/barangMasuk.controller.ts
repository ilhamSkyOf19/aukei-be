import { NextFunction, Request, Response } from "express";
import {
  CreateBarangMasukForRequestType,
  ResponseBarangMasukWithDetailType,
  ResponseBarangMasukType,
  ResponseBarangMasukWithMetaType,
  UpdateBarangMasukForRequestType,
} from "../models/barangMasuk.model";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { PaginationType } from "../models/pagination.model";
import {
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { NotifikasiProdukServices } from "../services/notifikasiProduk.service";
import { AuthRequest } from "../types/request.type";
import { PengajuanBarangServices } from "../services/pengajuanBarang.service";
import { Prisma } from "../../generated/prisma/client";
import { formatRangeDate } from "../helpers/helpers";
import prisma from "../libs/prisma";

export class BarangMasukControllers {
  // ============================================================
  // UTILS POSTED
  // ============================================================

  static async utilsPosted(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    data: ResponseBarangMasukWithDetailType | null;
    message: string;
    customField?: string[];
  }> {
    const findBarangMasuk = await BarangMasukServices.findDetail(id, tx);

    if (!findBarangMasuk) {
      return {
        data: null,
        message: "Barang masuk tidak ditemukan",
      };
    }

    if (findBarangMasuk.status === STATUS_INVENTORI_TYPE.POSTED) {
      return {
        data: null,
        message: "Barang masuk sudah berstatus posted",
      };
    }

    if (!findBarangMasuk.detailBarangMasuks.length) {
      return {
        data: null,
        message: "Mohon lengkapi daftar masuk sebelum memposting",
        customField: ["empty_barang_masuk"],
      };
    }

    /*
     * Tidak lagi:
     * - menghitung final stok dari request
     * - mengirim jumlahStok ke service
     * - mengirim hargaBeliTerakhir dari request
     * - mengirim data produk dari request
     *
     * Service mengambil semuanya langsung dari database.
     */
    const service = tx
      ? await BarangMasukServices.postedTx(
          {
            barangMasukId: id,
            status: STATUS_INVENTORI_TYPE.POSTED,
          },
          tx,
        )
      : await BarangMasukServices.posted({
          barangMasukId: id,
          status: STATUS_INVENTORI_TYPE.POSTED,
        });

    if (!service) {
      return {
        data: null,
        message: "Gagal posted barang masuk",
      };
    }

    await NotifikasiProdukServices.pushNotifikasiRaw(
      service.detailBarangMasuks.map((item) => ({
        produkId: item.produk.id,
        stokCurrent: item.produk.stok,
        stokMinimum: item.stokMinimum ?? 0,
      })),
      tx,
    );

    return {
      data: service,
      message: "success posted",
    };
  }

  // ============================================================
  // UTILS CANCEL POSTED
  // ============================================================

  static async utilsCancelPosted(
    id: number,
    status: STATUS_INVENTORI_TYPE.DRAFT | STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<{
    data: ResponseBarangMasukWithDetailType | null;
    message: string;
    customField?: string[];
  }> {
    return prisma.$transaction(async (tx) => {
      const findBarangMasuk = await BarangMasukServices.findDetail(id, tx);

      if (!findBarangMasuk) {
        return {
          data: null,
          message: "Barang masuk tidak ditemukan",
        };
      }

      if (findBarangMasuk.status !== STATUS_INVENTORI_TYPE.POSTED) {
        return {
          data: null,
          message: "Barang masuk belum berstatus posted",
        };
      }

      /*
       * Batas waktu pembatalan POSTED.
       */
      const postedTime = new Date(
        findBarangMasuk.postedAt ?? findBarangMasuk.updatedAt,
      ).getTime();

      const isExpired = Date.now() - postedTime > 1 * 60 * 1000;

      if (isExpired) {
        return {
          data: null,
          message: "Barang masuk sudah tidak dapat dibatalkan",
        };
      }

      if (!findBarangMasuk.detailBarangMasuks.length) {
        return {
          data: null,
          message: "Mohon lengkapi daftar barang masuk sebelum memposting",
        };
      }

      /*
       * Rollback inventory dilakukan oleh service.
       *
       * status:
       * - DRAFT   => cancel POSTED oleh owner
       * - PENDING => hanya digunakan oleh flow verifikasi/
       *              pembatalan verifikasi jika memang diperlukan
       */
      const service = await BarangMasukServices.cancelPostedTx({
        barangMasukId: id,
        status,
        tx,
      });

      if (!service) {
        return {
          data: null,
          message: "Gagal membatalkan barang masuk",
        };
      }

      return {
        data: service,
        message: "Success cancel posted",
      };
    });
  }

  // ============================================================
  // CREATE
  // ============================================================

  static async create(
    req: AuthRequest<{}, {}, CreateBarangMasukForRequestType>,
    res: Response<ResponseStructure<ResponseBarangMasukType | null>>,
    next: NextFunction,
  ) {
    try {
      const { tanggalMasuk, keterangan } = req.body;

      const { id, role } = req.data!;

      const getLastNumber =
        await BarangMasukServices.findLastTodayBarangMasuk();

      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      const service = await BarangMasukServices.create({
        ownerAuthorId: role === ROLE_INTERNAL_TYPE.OWNER ? id : undefined,

        keterangan,
        tanggalMasuk,
        kodeReferensi,
      });

      if (!service) {
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");
      }

      if (role === ROLE_INTERNAL_TYPE.KASIR) {
        await PengajuanBarangServices.createRiwayat({
          barangMasukId: service.id,
          authorId: id,
          keterangan: "Membuat barang masuk",
          status: service.status,
        });
      }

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

  // ============================================================
  // UPDATE
  // ============================================================

  static async update(
    req: Request<{}, {}, UpdateBarangMasukForRequestType>,
    res: Response<
      ResponseStructure<ResponseBarangMasukType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const { tanggalMasuk, keterangan } = req.body;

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

  // ============================================================
  // FIND ALL
  // ============================================================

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
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({
          endDate,
          startDate,
        });

      const service = await BarangMasukServices.findAll({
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
        "Success get all barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // FIND ALL WITH AUTHOR
  // ============================================================

  static async findAllWithAuthor(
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
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({
          endDate,
          startDate,
        });

      const service = await BarangMasukServices.findAllWithAuthor({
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
        "Success get all barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // FIND DETAIL
  // ============================================================

  static async findDetail(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const service = await BarangMasukServices.findDetail(id);

      if (!service) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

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

  // ============================================================
  // POSTED
  // ============================================================

  static async posted(
    _req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const posted = await BarangMasukControllers.utilsPosted(id);

      if (posted.data === null) {
        return ResponseResult.error(
          res,
          400,
          posted.message,
          posted.customField,
        );
      }

      return ResponseResult.success<ResponseBarangMasukWithDetailType | null>(
        posted.data,
        res,
        200,
        "Success posted barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // CANCEL POSTED
  // ============================================================

  static async cancelPosted(
    _req: Request,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      /*
       * Cancel POSTED oleh owner sendiri.
       *
       * Karena owner yang melakukan pembatalan langsung,
       * transaksi dikembalikan ke DRAFT.
       *
       * PENDING hanya digunakan ketika kasir mengajukan
       * transaksi untuk diverifikasi oleh owner.
       */
      const service = await BarangMasukControllers.utilsCancelPosted(
        id,
        STATUS_INVENTORI_TYPE.DRAFT,
      );

      if (service.data === null) {
        return ResponseResult.error(
          res,
          400,
          service.message,
          service.customField,
        );
      }

      /*
       * Notifikasi stok setelah rollback.
       */
      await NotifikasiProdukServices.pushNotifikasiRaw(
        service.data.detailBarangMasuks.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum ?? 0,
        })),
      );

      return ResponseResult.success<ResponseBarangMasukWithDetailType | null>(
        service.data,
        res,
        200,
        "Success cancel posted barang masuk",
      );
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // DELETE
  // ============================================================

  static async delete(
    _req: Request,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
    next: NextFunction,
  ) {
    try {
      const { id } = res.locals.validatedParams;

      const findBarangMasuk = await BarangMasukServices.findDetail(id);

      if (!findBarangMasuk) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

      if (findBarangMasuk.status === STATUS_INVENTORI_TYPE.POSTED) {
        return ResponseResult.error(
          res,
          400,
          "Tidak dapat menghapus barang masuk yang sudah diposting",
        );
      }

      const service = await BarangMasukServices.delete(id);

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

  // ============================================================
  // DELETE MANY
  // ============================================================

  static async deleteMany(
    req: Request<{}, {}, { ids: number[] }>,
    res: Response<ResponseStructure<null>>,
    next: NextFunction,
  ) {
    try {
      const { ids } = req.body;

      const findBarangMasuk = await BarangMasukServices.findManyByIds(ids);

      if (!findBarangMasuk) {
        return ResponseResult.error(res, 404, "Barang masuk tidak ditemukan");
      }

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

      const service = await BarangMasukServices.deleteMany(ids);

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

  // ============================================================
  // FIND ALL BY AUTHOR
  // ============================================================

  static async findAllByAuthor(
    req: AuthRequest,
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
      const id = req.data?.id;

      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({
          startDate,
          endDate,
        });

      const service = await BarangMasukServices.findAllByAuthor({
        authorId: id!,
        query: {
          limit,
          page,
          search,
          sort,
          endDate: endDateValidated,
          startDate: startDateValidated,
        },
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
}
