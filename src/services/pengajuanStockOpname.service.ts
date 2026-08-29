import { PaginationType } from "../models/pagination.model";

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

  // ============================================================
  // CREATE RIWAYAT
  // ============================================================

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

  static async findAll(params: {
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
          createdAt: sort,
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
