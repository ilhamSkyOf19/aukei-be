import { Prisma } from "../../generated/prisma/client";

import prisma from "../libs/prisma";

import {
  ROLE_INTERNAL_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";

import {
  ResponseRiwayatStockOpnameForHighlightType,
  ResponseRiwayatStockOpnameForNotifikasiWithMetaType,
  ResponseRiwayatStockOpnameType,
} from "../models/riwayatStockOpname.model";
import { PaginationType } from "../models/pagination.model";

// ============================================================
// RIWAYAT STOCK OPNAME SERVICES
// ============================================================

export class RiwayatStockOpnameServices {
  // ============================================================
  // CREATE RIWAYAT
  // ============================================================

  static async create(params: {
    stockOpnameId: number;

    authorId: number;

    status: STATUS_STOCK_OPNAME_TYPE;

    keterangan: string;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseRiwayatStockOpnameType | null> {
    const { stockOpnameId, authorId, status, keterangan, tx } = params;

    const db = tx ?? prisma;

    const result = await db.riwayatStockOpname.create({
      data: {
        stockOpnameId,

        authorId,

        status,

        keterangan,
      },

      select: {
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
      },
    });

    return {
      ...result,

      status: result.status as STATUS_STOCK_OPNAME_TYPE,

      author: {
        ...result.author,

        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    };
  }

  // ============================================================
  // DELETE LAST APPROVED
  // ============================================================

  static async deleteLastApproved(params: {
    stockOpnameId: number;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseRiwayatStockOpnameType | null> {
    const { stockOpnameId, tx } = params;

    const db = tx ?? prisma;

    /**
     * ----------------------------------------------------------
     * CARI RIWAYAT APPROVED TERAKHIR
     * ----------------------------------------------------------
     */
    const findLast = await db.riwayatStockOpname.findFirst({
      where: {
        stockOpnameId,

        status: STATUS_STOCK_OPNAME_TYPE.APPROVED,
      },

      orderBy: {
        createdAt: "desc",
      },

      select: {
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
      },
    });

    if (!findLast) {
      return null;
    }

    /**
     * ----------------------------------------------------------
     * HAPUS
     * ----------------------------------------------------------
     */
    await db.riwayatStockOpname.delete({
      where: {
        id: findLast.id,
      },
    });

    return {
      ...findLast,

      status: findLast.status as STATUS_STOCK_OPNAME_TYPE,

      author: {
        ...findLast.author,

        role: findLast.author.role as ROLE_INTERNAL_TYPE,
      },
    };
  }

  // ============================================================
  // FIND ALL FOR HIGHLIGHT
  // ============================================================

  static async findAllForHighlight(params: {
    role: ROLE_INTERNAL_TYPE;

    limit?: number;
  }): Promise<ResponseRiwayatStockOpnameForHighlightType[]> {
    const { role, limit } = params;

    // ==========================================================
    // FIND ALL
    // ==========================================================

    const result = await prisma.riwayatStockOpname.findMany({
      where: {
        stockOpname: {
          adminOpname: {
            role: {
              notIn: [ROLE_INTERNAL_TYPE.OWNER],
            },
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },

      select: {
        id: true,

        stockOpnameId: true,

        status: true,

        keterangan: true,

        createdAt: true,

        updatedAt: true,

        author: {
          select: {
            id: true,

            nama: true,

            role: true,
          },
        },

        stockOpname: {
          select: {
            id: true,

            kodeReferensi: true,
          },
        },
      },
    });

    // ==========================================================
    // AMBIL RIWAYAT TERBARU SETIAP STOCK OPNAME
    // ==========================================================

    const latestByStockOpname = new Map<number, (typeof result)[number]>();

    for (const item of result) {
      if (!latestByStockOpname.has(item.stockOpnameId)) {
        latestByStockOpname.set(item.stockOpnameId, item);
      }
    }

    // ==========================================================
    // FILTER BERDASARKAN ROLE
    // ==========================================================

    const filtered = [...latestByStockOpname.values()]
      .filter((item) => {
        if (role === ROLE_INTERNAL_TYPE.OWNER) {
          return item.status === STATUS_STOCK_OPNAME_TYPE.PENDING;
        }

        return (
          item.status === STATUS_STOCK_OPNAME_TYPE.APPROVED ||
          item.status === STATUS_STOCK_OPNAME_TYPE.REJECTED
        );
      })
      .slice(0, limit ?? 4);

    // ==========================================================
    // RETURN
    // ==========================================================

    return filtered.map((item) => ({
      id: item.id,

      stockOpnameId: item.stockOpnameId,

      kodeReferensi: item.stockOpname.kodeReferensi,

      status: item.status as STATUS_STOCK_OPNAME_TYPE,

      keterangan: item.keterangan,

      createdAt: item.createdAt,

      updatedAt: item.updatedAt,

      author: {
        ...item.author,

        role: item.author.role as ROLE_INTERNAL_TYPE,
      },
    }));
  }

  // ============================================================
  // FIND ALL FOR NOTIFIKASI
  // ============================================================

  static async findAllForNotifikasi(params: {
    query: PaginationType;

    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponseRiwayatStockOpnameForNotifikasiWithMetaType> {
    const {
      role,

      query: { limit = 8, page = 1, search, sort },
    } = params;

    // ==========================================================
    // CURRENT PAGE
    // ==========================================================

    const currentPage = page < 1 ? 1 : page;

    // ==========================================================
    // CONDITIONAL
    // ==========================================================

    const conditional: Prisma.RiwayatStockOpnameWhereInput = {
      stockOpname: {
        adminOpname: {
          role: {
            notIn: [ROLE_INTERNAL_TYPE.OWNER],
          },
        },
      },

      ...(search && {
        OR: [
          {
            author: {
              nama: {
                contains: search,
              },
            },
          },

          {
            stockOpname: {
              kodeReferensi: {
                contains: search,
              },
            },
          },
        ],
      }),
    };

    // ==========================================================
    // TOTAL DATA
    // ==========================================================

    const totalData = await prisma.riwayatStockOpname.count({
      where: conditional,
    });

    // ==========================================================
    // TOTAL PAGE
    // ==========================================================

    const totalPage = Math.ceil(totalData / limit);

    // ==========================================================
    // FIND MANY
    // ==========================================================

    const result = await prisma.riwayatStockOpname.findMany({
      where: conditional,

      orderBy: {
        createdAt: sort ? (sort as Prisma.SortOrder) : "desc",
      },

      select: {
        id: true,

        stockOpnameId: true,

        status: true,

        keterangan: true,

        createdAt: true,

        updatedAt: true,

        author: {
          select: {
            id: true,

            nama: true,

            role: true,
          },
        },

        stockOpname: {
          select: {
            id: true,

            kodeReferensi: true,
          },
        },
      },
    });

    // ==========================================================
    // AMBIL RIWAYAT TERBARU SETIAP STOCK OPNAME
    // ==========================================================

    const latestByStockOpname = new Map<number, (typeof result)[number]>();

    for (const item of result) {
      if (!latestByStockOpname.has(item.stockOpnameId)) {
        latestByStockOpname.set(item.stockOpnameId, item);
      }
    }

    // ==========================================================
    // FILTER ROLE
    // ==========================================================

    const filtered = [...latestByStockOpname.values()]
      .filter((item) => {
        // OWNER
        if (role === ROLE_INTERNAL_TYPE.OWNER) {
          return item.status === STATUS_STOCK_OPNAME_TYPE.PENDING;
        }

        // KASIR
        return (
          item.status === STATUS_STOCK_OPNAME_TYPE.APPROVED ||
          item.status === STATUS_STOCK_OPNAME_TYPE.REJECTED ||
          item.status === STATUS_STOCK_OPNAME_TYPE.PENDING
        );
      })
      .slice((currentPage - 1) * limit, currentPage * limit);

    // ==========================================================
    // RETURN
    // ==========================================================

    return {
      data: filtered.map((item) => ({
        id: item.id,

        stockOpnameId: item.stockOpnameId,

        kodeReferensi: item.stockOpname.kodeReferensi,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,

        keterangan: item.keterangan,

        createdAt: item.createdAt,

        updatedAt: item.updatedAt,

        author: {
          ...item.author,

          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
      })),

      meta: {
        currentPage,

        limit,

        totalData,

        totalPage,
      },
    };
  }
}
