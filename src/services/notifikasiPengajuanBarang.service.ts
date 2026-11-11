import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import {
  ServicePushNotifikasiPengajuanBarangType,
  ResponseNotifikasiPengajuanBarangWithMetaType,
  ResponseNotifikasiPengajuanBarangType,
} from "../models/notifikasiPengajuanBarang.model";
import { PaginationType } from "../models/pagination.model";
import {
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";

export class NotifikasiPengajuanBarangServices {
  // push notifikasi barang masuk
  static async upsertBarangMasuk(
    req: ServicePushNotifikasiPengajuanBarangType,
  ): Promise<ResponseNotifikasiPengajuanBarangType | null> {
    const { authorId, keterangan, status, barangMasukId } = req;

    const result = await prisma.notifkasiPengajuanBarang.upsert({
      where: {
        barangMasukId: barangMasukId,
      },

      create: {
        barangMasukId,

        authorId,

        status,

        keterangan,
      },

      update: {
        authorId,

        status,

        keterangan,
      },

      select: {
        id: true,
        author: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },
        barangMasukId: true,
        updatedAt: true,
        keterangan: true,
        status: true,
      },
    });

    if (!result) return null;

    // return
    return {
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      author: {
        ...result.author,
        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    };
  }

  // push notifikasi barang keluar
  static async upsertBarangKeluar(
    req: ServicePushNotifikasiPengajuanBarangType,
  ): Promise<ResponseNotifikasiPengajuanBarangType | null> {
    const { authorId, keterangan, status, barangKeluarId } = req;

    const result = await prisma.notifkasiPengajuanBarang.upsert({
      where: {
        barangKeluarId,
      },

      create: {
        barangKeluarId,

        authorId,

        status,

        keterangan,
      },

      update: {
        authorId,

        status,

        keterangan,
      },

      select: {
        id: true,
        author: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },
        barangKeluarId: true,
        updatedAt: true,
        keterangan: true,
        status: true,
      },
    });

    if (!result) return null;

    // return
    return {
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      author: {
        ...result.author,
        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    };
  }

  // find all
  static async findAll(params: {
    query: PaginationType;
    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponseNotifikasiPengajuanBarangWithMetaType | null> {
    // get params
    const {
      query: { limit = 8, page = 1, search, sort },
      role,
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    // conditional
    const conditional: Prisma.NotifkasiPengajuanBarangWhereInput = {
      status:
        role === ROLE_INTERNAL_TYPE.KASIR
          ? {
              in: [
                STATUS_INVENTORI_TYPE.POSTED,
                STATUS_INVENTORI_TYPE.REJECTED,
              ],
            }
          : STATUS_INVENTORI_TYPE.PENDING,
      ...(search && {
        OR: [
          {
            author: {
              nama: {
                contains: search,
              },
            },
          },
        ],
      }),
    };

    // get total data
    const totalData = await prisma.notifkasiPengajuanBarang.count({
      where: conditional,
    });

    // get total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.notifkasiPengajuanBarang.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: sort ? (sort as Prisma.SortOrder) : "desc",
      },

      select: {
        id: true,
        author: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },
        barangKeluarId: true,
        barangMasukId: true,
        updatedAt: true,
        keterangan: true,
        status: true,
      },
    });

    // return
    return {
      data: result.map((item) => ({
        ...item,
        author: {
          ...item.author,
          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
        status: item.status as STATUS_INVENTORI_TYPE,
      })),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }
}
