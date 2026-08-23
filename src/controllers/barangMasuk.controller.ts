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
  // utils posted
  static async utilsPosted(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    data: ResponseBarangMasukWithDetailType | null;
    message: string;
    customField?: string[];
  }> {
    // ============================================================
    // 1. FIND BARANG MASUK
    // ============================================================
    const findBarangMasuk = await BarangMasukServices.findDetail(id, tx);

    // ============================================================
    // 2. CHECK BARANG MASUK
    // ============================================================
    if (!findBarangMasuk) {
      return {
        data: null,
        message: "Barang masuk tidak ditemukan",
      };
    }

    // ============================================================
    // 3. CHECK DETAIL
    // ============================================================
    if (!findBarangMasuk.detailBarangMasuks.length) {
      return {
        data: null,
        message: "Mohon lengkapi daftar masuk sebelum memposting",
        customField: ["empty_barang_masuk"],
      };
    }

    // ============================================================
    // 4. FIND DETAIL BARANG MASUK
    // ============================================================
    const findBarangMasukDetails =
      await BarangMasukDetailServices.findManyByIds(
        findBarangMasuk.detailBarangMasuks.map((item) => item.id),
        tx,
      );

    // ============================================================
    // 5. CHECK DETAIL
    // ============================================================
    if (!findBarangMasukDetails) {
      return {
        data: null,
        message: "Barang masuk detail tidak ditemukan",
      };
    }

    // ============================================================
    // 6. HITUNG STOK FINAL PRODUK
    // ============================================================
    const getFinalStok: {
      id: number;
      stok: number;
      hargaBeliTerakhir: number;
    }[] = findBarangMasukDetails.map((item) => ({
      id: item.produk.id,
      stok: item.produk.stok + item.jumlahStok,
      hargaBeliTerakhir: item.produk.hargaBeli,
    }));

    // ============================================================
    // 7. POSTED
    // ============================================================
    let service: ResponseBarangMasukWithDetailType | null = null;

    if (tx) {
      service = await BarangMasukServices.postedTx(
        {
          barangMasukId: id,

          barangMasukDetails: findBarangMasukDetails.map((item) => ({
            id: item.id,
            jumlahStok: item.jumlahStok,
          })),

          produks: getFinalStok,

          status: STATUS_INVENTORI_TYPE.POSTED,
        },
        tx,
      );
    } else {
      service = await BarangMasukServices.posted({
        barangMasukId: id,

        barangMasukDetails: findBarangMasukDetails.map((item) => ({
          id: item.id,
          jumlahStok: item.jumlahStok,
        })),

        produks: getFinalStok,

        status: STATUS_INVENTORI_TYPE.POSTED,
      });
    }

    // ============================================================
    // 8. CHECK SERVICE
    // ============================================================
    if (!service) {
      return {
        data: null,
        message: "Gagal posted barang masuk",
      };
    }

    // ============================================================
    // 9. PUSH NOTIFIKASI
    // ============================================================
    await NotifikasiProdukServices.pushNotifikasiRaw(
      service.detailBarangMasuks.map((item) => ({
        produkId: item.produk.id,
        stokCurrent: item.produk.stok,
        stokMinimum: item.stokMinimum!,
      })),
      tx,
    );

    // ============================================================
    // 10. RETURN
    // ============================================================
    return {
      data: service,
      message: "success posted",
    };
  }

  // utils cancel posted
  static async utilsCancelPosted(
    id: number,
    status: STATUS_INVENTORI_TYPE.PENDING = STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<{
    data: ResponseBarangMasukWithDetailType | null;
    message: string;
    customField?: string[];
  }> {
    return prisma.$transaction(async (tx) => {
      // ==========================================================
      // 1. FIND BARANG MASUK
      // ==========================================================
      const findBarangMasuk = await BarangMasukServices.findDetail(id, tx);

      // ==========================================================
      // 2. CHECK BARANG MASUK
      // ==========================================================
      if (!findBarangMasuk) {
        return {
          data: null,
          message: "Barang masuk tidak ditemukan",
        };
      }

      // ==========================================================
      // 3. CHECK STATUS
      // ==========================================================
      if (findBarangMasuk.status !== STATUS_INVENTORI_TYPE.POSTED) {
        return {
          data: null,
          message: "Barang masuk belum berstatus posted",
        };
      }

      // ==========================================================
      // 4. CHECK POSTED TIME
      // ==========================================================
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

      // ==========================================================
      // 5. CHECK DETAIL
      // ==========================================================
      if (!findBarangMasuk.detailBarangMasuks.length) {
        return {
          data: null,
          message: "Mohon lengkapi daftar barang masuk sebelum memposting",
        };
      }

      // ==========================================================
      // 6. FIND DETAIL BARANG MASUK
      // ==========================================================
      const findBarangMasukDetails =
        await BarangMasukDetailServices.findManyByIds(
          findBarangMasuk.detailBarangMasuks.map((item) => item.id),
          tx,
        );

      // ==========================================================
      // 7. CHECK DETAIL
      // ==========================================================
      if (!findBarangMasukDetails) {
        return {
          data: null,
          message: "Barang masuk detail tidak ditemukan",
        };
      }

      // ==========================================================
      // 8. CHECK BATCH SUDAH DIGUNAKAN
      // ==========================================================
      const batchSudahDigunakan = findBarangMasukDetails.find(
        (item) => item.sisaStok !== item.jumlahStok,
      );

      if (batchSudahDigunakan) {
        return {
          data: null,
          message:
            "Barang masuk tidak dapat dibatalkan karena stok dari batch sudah digunakan",
          customField: ["stok_batch_sudah_digunakan"],
        };
      }

      // ==========================================================
      // 9. CANCEL POSTED
      // ==========================================================
      const service = await BarangMasukServices.cancelPosted(id, tx, status);

      // ==========================================================
      // 10. CHECK SERVICE
      // ==========================================================
      if (!service) {
        return {
          data: null,
          message: "Gagal membatalkan barang masuk",
        };
      }

      // ==========================================================
      // 11. RETURN
      // ==========================================================
      return {
        data: service,
        message: "success cancel posted",
      };
    });
  }
  // create
  static async create(
    req: AuthRequest<{}, {}, CreateBarangMasukForRequestType>,
    res: Response<ResponseStructure<ResponseBarangMasukType | null>>,
    next: NextFunction,
  ) {
    try {
      // get body
      const { tanggalMasuk, keterangan } = req.body;

      // get role
      const { id, role } = req.data!;

      // find
      const getLastNumber =
        await BarangMasukServices.findLastTodayBarangMasuk();

      // generate kode referensi
      const kodeReferensi = getLastNumber
        ? String(getLastNumber.lastNumber + 1).padStart(4, "0")
        : "0001";

      // create barang masuk
      const service = await BarangMasukServices.create({
        ownerAuthorId: role === ROLE_INTERNAL_TYPE.OWNER ? id : undefined,
        keterangan,
        tanggalMasuk,
        kodeReferensi,
      });

      //   check service
      if (!service)
        return ResponseResult.error(res, 400, "Gagal membuat barang masuk");

      // push riwayat
      if (role === ROLE_INTERNAL_TYPE.KASIR) {
        // push notifikasi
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

      // format date
      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({ endDate, startDate });

      // call service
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

  // find all with author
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
      // get query from validated query
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      // format date
      const { endDate: endDateValidated, startDate: startDateValidated } =
        formatRangeDate({ endDate, startDate });

      // call service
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
    _req: AuthRequest,
    res: Response<
      ResponseStructure<ResponseBarangMasukWithDetailType | null>,
      { validatedParams: { id: number } }
    >,
    next: NextFunction,
  ) {
    try {
      // get id
      const { id } = res.locals.validatedParams;

      // call utils posted
      const posted = await BarangMasukControllers.utilsPosted(id);

      // check
      if (posted.data === null) {
        return ResponseResult.error(
          res,
          400,
          posted.message,
          posted.customField,
        );
      }

      // return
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

  // posted
  // Sesuaikan lagi, untuk cancel posted ini terintegrasi dengan data riwayat pengajuan barang, jika di cancel dan data tersebut memiliki riwayat pengajuan, maka update riwayat terakhir nya sesuai dengan status yang di berikan dan berikan request data keterangan juga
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

      // utils cancel posted
      const service = await BarangMasukControllers.utilsCancelPosted(id);

      if (service.data === null)
        return ResponseResult.error(res, 400, service.message);

      // push notifikasi
      await NotifikasiProdukServices.pushNotifikasiRaw(
        service.data.detailBarangMasuks.map((item) => ({
          produkId: item.produk.id,
          stokCurrent: item.produk.stok,
          stokMinimum: item.stokMinimum!,
        })),
      );

      return ResponseResult.success<ResponseBarangMasukWithDetailType | null>(
        service.data,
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

  // find all by author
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
      // get author id
      const id = req.data?.id;

      // get query from validated query
      const { limit, page, search, sort, endDate, startDate } =
        res.locals.validatedQuery;

      // format date
      const { startDate: startDateValidated, endDate: endDateValidated } =
        formatRangeDate({ startDate, endDate });

      // call service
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
