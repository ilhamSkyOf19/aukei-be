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
  static async createRiwayat(params: {
    authorId: number;
    barangMasukId?: number;
    barangKeluarId?: number;
    keterangan: string;
    status: STATUS_INVENTORI_TYPE;
  }): Promise<ResponsePengajuanBarangType | null> {
    // get params
    const { barangKeluarId, barangMasukId, authorId, keterangan, status } =
      params;

    // prisma
    const result = await prisma.riwayatPengajuanBarang.create({
      data: {
        keterangan,
        barangMasukId,
        barangKeluarId,
        authorId,
        status,
      },
      select: {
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
      },
    });

    // status
    const responseStatus = ((result.barangKeluar?.status ||
      result.barangMasuk?.status) ??
      "PENDING") as STATUS_INVENTORI_TYPE;

    return toResponsePengajuanBarangType({
      ...result,
      barangMasukId: result.barangMasuk?.id,
      barangKeluarId: result.barangKeluar?.id,
      status: responseStatus,
      author: {
        ...result.author,
        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    });
  }

  //   rejected
  static async rejected(params: {
    authorId: number;
    barangMasukId?: number;
    barangKeluarId?: number;
    keterangan: string;
  }): Promise<ResponsePengajuanBarangType | null> {
    // get params
    const { barangKeluarId, barangMasukId, authorId, keterangan } = params;

    // prisma
    const result = await prisma.riwayatPengajuanBarang.create({
      data: {
        keterangan,
        barangMasukId,
        barangKeluarId,
        authorId,
        status: STATUS_INVENTORI_TYPE.REJECTED,
      },
      select: {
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
      },
    });

    // status
    const status = ((result.barangKeluar?.status ||
      result.barangMasuk?.status) ??
      "PENDING") as STATUS_INVENTORI_TYPE;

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

  // riwayat pengajuan barang with id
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

    // get current page
    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.RiwayatPengajuanBarangWhereInput = {
      ...(barangMasukId && {
        barangMasukId,
      }),
      ...(barangKeluarId && {
        barangKeluarId,
      }),
    };

    // total data
    const totalData = await prisma.riwayatPengajuanBarang.count({
      where: conditional,
    });

    // total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.riwayatPengajuanBarang.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        id: true,
        keterangan: true,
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
            status: true,
          },
        },
        barangKeluar: {
          select: {
            id: true,
            status: true,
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
        author: {
          ...item.author,
          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
        status:
          ((item.barangMasuk?.status ||
            item.barangKeluar?.status) as STATUS_INVENTORI_TYPE) ?? undefined,
      })),
      meta: {
        currentPage,
        limit,
        totalData,
        totalPage,
      },
    };
  }

  // delete last create data status posted
  static async deleteLastDataPosted(params: {
    barangMasukId?: number;
    barangKeluarId?: number;
  }): Promise<boolean> {
    const { barangMasukId, barangKeluarId } = params;
    const or: Prisma.RiwayatPengajuanBarangWhereInput[] = [];

    if (barangMasukId) {
      or.push({
        barangMasuk: {
          id: barangMasukId,
        },
        status: STATUS_INVENTORI_TYPE.POSTED,
      });
    }

    if (barangKeluarId) {
      or.push({
        barangKeluar: {
          id: barangKeluarId,
        },
        status: STATUS_INVENTORI_TYPE.POSTED,
      });
    }

    console.log(or);

    const result = await prisma.$transaction(async (tx) => {
      const findLastCreateData = await tx.riwayatPengajuanBarang.findFirst({
        where: {
          OR: or,
        },
        select: {
          id: true,
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
      });

      console.log(findLastCreateData);

      if (!findLastCreateData) throw new Error("data riwayat tidak ditemukan");

      const result = await tx.riwayatPengajuanBarang.delete({
        where: {
          id: findLastCreateData.id,
        },
      });

      return result ? true : false;
    });

    return result;
  }
}
