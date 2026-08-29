import { Prisma } from "@prisma/client";

import prisma from "../libs/prisma";

import {
  ROLE_INTERNAL_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";

import { ResponseRiwayatStockOpnameType } from "../models/riwayatStockOpname.model";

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
}
