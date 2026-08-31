import { PaginationType, SORT_ORDER } from "../models/pagination.model";

import { Prisma } from "../../generated/prisma/client";

import {
  ROLE_INTERNAL_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";
import {
  CreateRiwayatStockOpnameType,
  ResponseRiwayatStockOpnameType,
  ResponseRiwayatStockOpnameWithMetaType,
} from "../models/riwayatStockOpname.model";
import prisma from "../libs/prisma";
import { StockOpnameServices } from "./stockOpname.service";
import { ResponseStockOpnameWithMetaType } from "../models/stockOpname.model";
import { ResponsePengajuanStockOpnameWithMetaType } from "../models/pengajuanStockOpname.model";

// ============================================================
// PENGAJUAN STOCK OPNAME SERVICES
// ============================================================

export class PengajuanStockOpnameServices {
  // ============================================================
  // SELECT
  // ============================================================

  private static readonly select = {
    id: true,

    stockOpnameId: true,

    authorId: true,

    status: true,

    keterangan: true,

    createdAt: true,

    updatedAt: true,

    author: {
      select: {
        id: true,

        nama: true,

        username: true,

        role: true,

        isActive: true,
      },
    },
  } satisfies Prisma.RiwayatStockOpnameSelect;

  // ============================================================
  // TO RESPONSE
  // ============================================================

  private static toResponse(
    data: Prisma.RiwayatStockOpnameGetPayload<{
      select: typeof PengajuanStockOpnameServices.select;
    }>,
  ): ResponseRiwayatStockOpnameType {
    return {
      ...data,

      status: data.status as STATUS_STOCK_OPNAME_TYPE,

      author: {
        ...data.author,

        role: data.author.role as ROLE_INTERNAL_TYPE,
      },
    };
  }

  static async findPengajuan(params: {
    query: PaginationType & {
      startDate?: Date;
      endDate?: Date;
    };
  }): Promise<ResponsePengajuanStockOpnameWithMetaType | null> {
    /**
     * --------------------------------------------------------
     * GET QUERY
     * --------------------------------------------------------
     */
    const {
      query: { page = 1, limit = 8, search, sort, startDate, endDate },
    } = params;

    const currentPage = page < 1 ? 1 : page;

    /**
     * --------------------------------------------------------
     * CONDITIONAL
     * --------------------------------------------------------
     */
    const conditional: Prisma.StockOpnameWhereInput = {
      /**
       * Hanya mengambil stock opname
       * yang sudah diajukan.
       *
       * DRAFT tidak termasuk pengajuan.
       */
      status: {
        notIn: [STATUS_STOCK_OPNAME_TYPE.DRAFT],
      },

      /**
       * Hanya stock opname dari
       * admin selain OWNER.
       */
      adminOpname: {
        is: {
          role: {
            not: ROLE_INTERNAL_TYPE.OWNER,
          },
        },
      },

      /**
       * SEARCH
       */
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      /**
       * DATE FILTER
       */
      ...((startDate || endDate) && {
        tanggalOpname: {
          ...(startDate && {
            gte: startDate,
          }),

          ...(endDate && {
            lte: endDate,
          }),
        },
      }),
    };

    /**
     * --------------------------------------------------------
     * TOTAL DATA
     * --------------------------------------------------------
     */
    const totalData = await prisma.stockOpname.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    /**
     * --------------------------------------------------------
     * FIND DATA
     * --------------------------------------------------------
     */
    const result = await prisma.stockOpname.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        id: true,

        kodeReferensi: true,

        tanggalOpname: true,

        status: true,

        verifiedAt: true,

        alasanReject: true,

        createdAt: true,

        updatedAt: true,

        /**
         * ----------------------------------------------------
         * ADMIN OPNAME
         * ----------------------------------------------------
         */
        adminOpname: {
          select: {
            id: true,

            nama: true,

            username: true,

            role: true,

            isActive: true,
          },
        },

        /**
         * ----------------------------------------------------
         * VERIFIED BY
         * ----------------------------------------------------
         */
        verifiedBy: {
          select: {
            id: true,

            nama: true,

            username: true,

            role: true,

            isActive: true,
          },
        },

        /**
         * ----------------------------------------------------
         * COUNT DETAIL
         * ----------------------------------------------------
         */
        details: {
          select: {
            id: true,
          },
        },
      },

      orderBy: {
        tanggalOpname: (sort ?? "desc") as SORT_ORDER,
      },
    });

    /**
     * --------------------------------------------------------
     * RESPONSE
     * --------------------------------------------------------
     */
    return {
      data: result.map((item) => ({
        /**
         * ----------------------------------------------------
         * PENGAJUAN STOCK OPNAME
         * ----------------------------------------------------
         */
        id: item.id,

        kodeReferensi: item.kodeReferensi,

        tanggalOpname: item.tanggalOpname,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,

        verifiedAt: item.verifiedAt,

        alasanReject: item.alasanReject,

        createdAt: item.createdAt,

        updatedAt: item.updatedAt,

        /**
         * ----------------------------------------------------
         * COUNT DETAIL
         * ----------------------------------------------------
         */
        countDetailStockOpname: item.details.length,

        /**
         * ----------------------------------------------------
         * ADMIN OPNAME
         * ----------------------------------------------------
         */
        adminOpname: {
          id: item.adminOpname.id,

          nama: item.adminOpname.nama,

          username: item.adminOpname.username,

          role: item.adminOpname.role as ROLE_INTERNAL_TYPE,

          isActive: item.adminOpname.isActive,
        },

        /**
         * ----------------------------------------------------
         * VERIFIED BY
         * ----------------------------------------------------
         */
        verifiedBy: item.verifiedBy
          ? {
              id: item.verifiedBy.id,

              nama: item.verifiedBy.nama,

              username: item.verifiedBy.username,

              role: item.verifiedBy.role as ROLE_INTERNAL_TYPE,

              isActive: item.verifiedBy.isActive,
            }
          : null,
      })),

      meta: {
        totalData,

        currentPage,

        totalPage,

        limit,
      },
    };
  }

  // ============================================================
  // AJUKAN
  // ============================================================

  static async ajukan(params: {
    stockOpnameId: number;

    authorId: number;

    keterangan?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const stockOpname = await tx.stockOpname.findUnique({
        where: {
          id: params.stockOpnameId,
        },

        include: {
          details: true,
        },
      });

      if (!stockOpname) {
        return null;
      }

      if (
        stockOpname.status !== STATUS_STOCK_OPNAME_TYPE.DRAFT &&
        stockOpname.status !== STATUS_STOCK_OPNAME_TYPE.REJECTED
      ) {
        return null;
      }

      if (stockOpname.details.length === 0) {
        return null;
      }

      await tx.stockOpname.update({
        where: {
          id: params.stockOpnameId,
        },

        data: {
          status: STATUS_STOCK_OPNAME_TYPE.PENDING,

          alasanReject: null,

          verifiedById: null,

          verifiedAt: null,
        },
      });

      await tx.riwayatStockOpname.create({
        data: {
          stockOpnameId: params.stockOpnameId,

          authorId: params.authorId,

          status: STATUS_STOCK_OPNAME_TYPE.PENDING,

          keterangan: params.keterangan ?? "Mengajukan pengajuan stock opname",
        },
      });

      return StockOpnameServices.findDetail(params.stockOpnameId);
    });
  }

  // ============================================================
  // VERIFIKASI
  // ============================================================

  static async verifikasi(params: {
    stockOpnameId: number;

    verifiedById: number;

    status:
      | STATUS_STOCK_OPNAME_TYPE.APPROVED
      | STATUS_STOCK_OPNAME_TYPE.REJECTED;

    keterangan?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const stockOpname = await tx.stockOpname.findUnique({
        where: {
          id: params.stockOpnameId,
        },
      });

      if (!stockOpname) {
        return null;
      }

      if (stockOpname.status !== STATUS_STOCK_OPNAME_TYPE.PENDING) {
        return null;
      }

      if (params.status === STATUS_STOCK_OPNAME_TYPE.APPROVED) {
        await StockOpnameServices.posted({
          stockOpnameId: params.stockOpnameId,

          verifiedById: params.verifiedById,
        });
      } else {
        await StockOpnameServices.updateStatus({
          id: params.stockOpnameId,

          status: STATUS_STOCK_OPNAME_TYPE.REJECTED,

          alasanReject: params.keterangan,

          tx,
        });
      }

      await tx.riwayatStockOpname.create({
        data: {
          stockOpnameId: params.stockOpnameId,

          authorId: params.verifiedById,

          status: params.status,

          keterangan: params.keterangan ?? "",
        },
      });

      return StockOpnameServices.findDetail(params.stockOpnameId);
    });
  }

  static async createRiwayat(
    params: CreateRiwayatStockOpnameType & {
      tx?: Prisma.TransactionClient;
    },
  ): Promise<ResponseRiwayatStockOpnameType> {
    const { tx, ...req } = params;

    const db = tx ?? prisma;

    const result = await db.riwayatStockOpname.create({
      data: {
        stockOpnameId: req.stockOpnameId,

        authorId: req.authorId,

        status: req.status,

        keterangan: req?.keterangan ?? "",
      },

      select: this.select,
    });

    return this.toResponse(result);
  }

  // ============================================================
  // CREATE REJECTED
  // ============================================================

  static async rejected(params: {
    stockOpnameId: number;

    authorId: number;

    keterangan?: string | null;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseRiwayatStockOpnameType> {
    const { stockOpnameId, authorId, keterangan, tx } = params;

    return this.createRiwayat({
      stockOpnameId,

      authorId,

      status: STATUS_STOCK_OPNAME_TYPE.REJECTED,

      keterangan: keterangan ?? null,

      tx,
    });
  }

  // ============================================================
  // FIND ALL RIWAYAT
  // ============================================================

  static async findAllRiwayat(params: {
    stockOpnameId: number;

    query: PaginationType;
  }): Promise<ResponseRiwayatStockOpnameWithMetaType> {
    const {
      stockOpnameId,

      query: { page = 1, limit = 8, search, sort },
    } = params;

    const skip = (page - 1) * limit;

    // ----------------------------------------------------------
    // WHERE
    // ----------------------------------------------------------

    const where: Prisma.RiwayatStockOpnameWhereInput = {
      stockOpnameId,

      ...(search && {
        keterangan: {
          contains: search,
        },
      }),
    };

    // ----------------------------------------------------------
    // QUERY
    // ----------------------------------------------------------

    const [data, totalData] = await Promise.all([
      prisma.riwayatStockOpname.findMany({
        where,

        skip,

        take: limit,

        orderBy: {
          createdAt: "desc",
        },

        select: this.select,
      }),

      prisma.riwayatStockOpname.count({
        where,
      }),
    ]);

    // ----------------------------------------------------------
    // RESPONSE
    // ----------------------------------------------------------

    return {
      data: data.map((item) => this.toResponse(item)),

      meta: {
        totalData,

        totalPage: Math.ceil(totalData / limit),

        currentPage: page,

        limit,
      },
    };
  }

  // ============================================================
  // FIND LAST RIWAYAT
  // ============================================================

  static async findLastRiwayat(params: {
    stockOpnameId: number;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseRiwayatStockOpnameType | null> {
    const { stockOpnameId, tx } = params;

    const db = tx ?? prisma;

    const result = await db.riwayatStockOpname.findFirst({
      where: {
        stockOpnameId,
      },

      orderBy: {
        createdAt: "desc",
      },

      select: this.select,
    });

    if (!result) {
      return null;
    }

    return this.toResponse(result);
  }

  // ============================================================
  // DELETE LAST DATA POSTED
  // ============================================================
  //
  // Digunakan ketika:
  //
  // - Stock opname APPROVED dibatalkan
  // - Status stock opname dikembalikan
  //
  // Service ini HANYA menghapus riwayat.
  //
  // Rollback stok tetap dilakukan oleh:
  //
  // StockOpnameServices.cancelPosted()
  //
  // ============================================================

  static async deleteLastDataPosted(params: {
    stockOpnameId: number;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseRiwayatStockOpnameType | null> {
    const { stockOpnameId, tx } = params;

    const db = tx ?? prisma;

    // ----------------------------------------------------------
    // FIND LAST RIWAYAT
    // ----------------------------------------------------------

    const lastRiwayat = await db.riwayatStockOpname.findFirst({
      where: {
        stockOpnameId,

        status: {
          in: [
            STATUS_STOCK_OPNAME_TYPE.APPROVED,
            STATUS_STOCK_OPNAME_TYPE.PENDING,
          ],
        },
      },

      orderBy: {
        createdAt: "desc",
      },

      select: this.select,
    });

    if (!lastRiwayat) {
      return null;
    }

    // ----------------------------------------------------------
    // DELETE
    // ----------------------------------------------------------

    const result = await db.riwayatStockOpname.delete({
      where: {
        id: lastRiwayat.id,
      },

      select: this.select,
    });

    return this.toResponse(result);
  }

  // ============================================================
  // DELETE LAST RIWAYAT
  // ============================================================

  static async deleteLastRiwayat(params: {
    stockOpnameId: number;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseRiwayatStockOpnameType | null> {
    const { stockOpnameId, tx } = params;

    const db = tx ?? prisma;

    // ----------------------------------------------------------
    // FIND LAST
    // ----------------------------------------------------------

    const lastRiwayat = await db.riwayatStockOpname.findFirst({
      where: {
        stockOpnameId,
      },

      orderBy: {
        createdAt: "desc",
      },

      select: {
        id: true,
      },
    });

    if (!lastRiwayat) {
      return null;
    }

    // ----------------------------------------------------------
    // DELETE
    // ----------------------------------------------------------

    const result = await db.riwayatStockOpname.delete({
      where: {
        id: lastRiwayat.id,
      },

      select: this.select,
    });

    return this.toResponse(result);
  }
}
