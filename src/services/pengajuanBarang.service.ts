import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";

import { PaginationType, SORT_ORDER } from "../models/pagination.model";

import {
  ResponsePengajuanBarangType,
  ResponsePengajuanBarangWithMetaType,
  toResponsePengajuanBarangType,
} from "../models/pengajuanBarang.model";

import {
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";

export class PengajuanBarangServices {
  // ============================================================
  // SELECT
  // ============================================================

  private static select = {
    id: true,
    keterangan: true,

    barangMasuk: {
      select: {
        id: true,
        status: true,
      },
    },

    barangKeluar: {
      select: {
        id: true,
        status: true,
      },
    },

    author: {
      select: {
        id: true,
        nama: true,
        username: true,
        role: true,
      },
    },

    createdAt: true,
    updatedAt: true,
  };

  // ============================================================
  // TO RESPONSE
  // ============================================================

  private static toResponse(result: {
    id: number;
    keterangan: string;
    barangMasuk: {
      id: number;
      status: string;
    } | null;
    barangKeluar: {
      id: number;
      status: string;
    } | null;
    author: {
      id: number;
      nama: string;
      username: string;
      role: string;
    };
    createdAt: Date;
    updatedAt: Date;
  }): ResponsePengajuanBarangType {
    const status = (result.barangKeluar?.status ??
      result.barangMasuk?.status ??
      STATUS_INVENTORI_TYPE.PENDING) as STATUS_INVENTORI_TYPE;

    return toResponsePengajuanBarangType({
      ...result,

      barangMasukId: result.barangMasuk?.id,

      barangKeluarId: result.barangKeluar?.id,

      status,

      author: {
        ...result.author,

        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  // ============================================================
  // CREATE RIWAYAT
  // ============================================================

  static async createRiwayat(params: {
    authorId: number;

    barangMasukId?: number;
    barangKeluarId?: number;

    keterangan: string;

    status: STATUS_INVENTORI_TYPE;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponsePengajuanBarangType | null> {
    const { barangKeluarId, barangMasukId, authorId, keterangan, status, tx } =
      params;

    if (!barangMasukId && !barangKeluarId) {
      throw new Error("Barang masuk atau barang keluar harus dipilih");
    }

    if (barangMasukId && barangKeluarId) {
      throw new Error(
        "Riwayat hanya boleh memiliki barang masuk atau barang keluar",
      );
    }

    const db = tx ?? prisma;

    const result = await db.riwayatPengajuanBarang.create({
      data: {
        keterangan,
        barangMasukId,
        barangKeluarId,
        authorId,
        status,
      },

      select: this.select,
    });

    return this.toResponse(result);
  }

  // ============================================================
  // REJECTED
  // ============================================================

  static async rejected(params: {
    authorId: number;

    barangMasukId?: number;
    barangKeluarId?: number;

    keterangan: string;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponsePengajuanBarangType | null> {
    return this.createRiwayat({
      ...params,

      status: STATUS_INVENTORI_TYPE.REJECTED,
    });
  }

  // ============================================================
  // FIND ALL
  // ============================================================

  static async findAll(params: {
    query: PaginationType;

    barangMasukId?: number;
    barangKeluarId?: number;
  }): Promise<ResponsePengajuanBarangWithMetaType | null> {
    const {
      query: { limit = 8, page = 1, search, sort },

      barangKeluarId,
      barangMasukId,
    } = params;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.RiwayatPengajuanBarangWhereInput = {
      ...(barangMasukId !== undefined && {
        barangMasukId,
      }),

      ...(barangKeluarId !== undefined && {
        barangKeluarId,
      }),

      ...(search && {
        keterangan: {
          contains: search,
        },
      }),
    };

    const totalData = await prisma.riwayatPengajuanBarang.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.riwayatPengajuanBarang.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        id: true,
        keterangan: true,
        status: true,

        author: {
          select: {
            id: true,
            nama: true,
            username: true,
            isActive: true,
            role: true,
          },
        },

        barangMasuk: {
          select: {
            id: true,
          },
        },

        barangKeluar: {
          select: {
            id: true,
          },
        },

        createdAt: true,
        updatedAt: true,
      },

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,

        barangMasukId: item.barangMasuk?.id,

        barangKeluarId: item.barangKeluar?.id,

        author: {
          ...item.author,

          role: item.author.role as ROLE_INTERNAL_TYPE,
        },

        status: item.status as STATUS_INVENTORI_TYPE,
      })),

      meta: {
        currentPage,
        limit,
        totalData,
        totalPage,
      },
    };
  }

  // ============================================================
  // FIND LAST RIWAYAT BARANG MASUK
  // ============================================================

  static async findLastRiwayatBarangMasuk(
    barangMasukId: number,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    id: number;
    authorId: number;
    status: STATUS_INVENTORI_TYPE;
    createdAt: Date;
  } | null> {
    const result = await (tx ?? prisma).riwayatPengajuanBarang.findFirst({
      where: {
        barangMasukId,
      },
    });

    if (!result) {
      return null;
    }

    return {
      id: result.id,
      authorId: result.authorId,
      status: result.status as STATUS_INVENTORI_TYPE,
      createdAt: result.createdAt,
    };
  }

  // ============================================================
  // FIND LAST RIWAYAT BARANG KELUAR
  // ============================================================

  static async findLastRiwayatBarangKeluar(
    barangKeluarId: number,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    id: number;
    authorId: number;
    status: STATUS_INVENTORI_TYPE;
    createdAt: Date;
  } | null> {
    const result = await (tx ?? prisma).riwayatPengajuanBarang.findFirst({
      where: {
        barangKeluarId,
      },
    });

    if (!result) {
      return null;
    }

    return {
      id: result.id,
      authorId: result.authorId,
      status: result.status as STATUS_INVENTORI_TYPE,
      createdAt: result.createdAt,
    };
  }

  // ============================================================
  // FIND LAST RIWAYAT
  // ============================================================

  static async findLastRiwayat(params: {
    barangMasukId?: number;
    barangKeluarId?: number;

    tx?: Prisma.TransactionClient;
  }): Promise<{
    id: number;
    authorId: number;
    status: STATUS_INVENTORI_TYPE;
    createdAt: Date;
  } | null> {
    const { barangMasukId, barangKeluarId, tx } = params;

    if (!barangMasukId && !barangKeluarId) {
      return null;
    }

    const result = await (tx ?? prisma).riwayatPengajuanBarang.findFirst({
      where: {
        ...(barangMasukId && {
          barangMasukId,
        }),

        ...(barangKeluarId && {
          barangKeluarId,
        }),
      },

      orderBy: {
        createdAt: "desc",
      },
    });

    if (!result) {
      return null;
    }

    return {
      id: result.id,
      authorId: result.authorId,
      status: result.status as STATUS_INVENTORI_TYPE,
      createdAt: result.createdAt,
    };
  }

  // ============================================================
  // DELETE LAST DATA POSTED
  // ============================================================
  //
  // Digunakan ketika posted dibatalkan.
  //
  // Tidak menyentuh stok, HPP, FIFO, atau inventory.
  // Tugas service ini hanya mengelola riwayat pengajuan.
  //
  // ============================================================

  static async deleteLastDataPosted(params: {
    barangMasukId?: number | null;
    barangKeluarId?: number | null;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponsePengajuanBarangType | null> {
    const { barangMasukId, barangKeluarId, tx } = params;

    const or: Prisma.RiwayatPengajuanBarangWhereInput[] = [];

    if (barangMasukId) {
      or.push({
        barangMasukId,

        status: {
          in: [STATUS_INVENTORI_TYPE.POSTED, STATUS_INVENTORI_TYPE.PENDING],
        },
      });
    }

    if (barangKeluarId) {
      or.push({
        barangKeluarId,

        status: {
          in: [STATUS_INVENTORI_TYPE.POSTED, STATUS_INVENTORI_TYPE.PENDING],
        },
      });
    }

    if (!or.length) {
      return null;
    }

    const db = tx ?? prisma;

    const findLast = await db.riwayatPengajuanBarang.findMany({
      where: {
        OR: or,
      },

      orderBy: {
        createdAt: "desc",
      },

      take: 2,

      select: this.select,
    });

    if (!findLast.length) {
      return null;
    }

    const last = findLast[0];

    await db.riwayatPengajuanBarang.delete({
      where: {
        id: last.id,
      },
    });

    // Riwayat sebelum data yang dihapus.
    const previous = findLast[1];

    if (!previous) {
      return null;
    }

    return this.toResponse(previous);
  }

  // ============================================================
  // DELETE LAST RIWAYAT
  // ============================================================

  static async deleteLastRiwayat(params: {
    barangMasukId?: number;
    barangKeluarId?: number;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponsePengajuanBarangType | null> {
    const { barangMasukId, barangKeluarId, tx } = params;

    const last = await this.findLastRiwayat({
      barangMasukId,
      barangKeluarId,
      tx,
    });

    if (!last) {
      return null;
    }

    const db = tx ?? prisma;

    const deleted = await db.riwayatPengajuanBarang.delete({
      where: {
        id: last.id,
      },

      select: this.select,
    });

    return this.toResponse(deleted);
  }
}
