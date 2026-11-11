import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  ServiceCreateRiwayatPengajuanReturnType,
  ResponseRiwayatPengajuanReturnForHighlightType,
  ResponseRiwayatPengajuanReturnForNotifikasiWithMetaType,
  ResponseRiwayatPengajuanReturnType,
  ResponseRiwayatPengajuanReturnWithMetaType,
} from "../models/riwayatPengajuanReturn.model";
import { RETURN_STATUS, ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AppError } from "../types/response.type";

export class RiwayatPengajuanReturnServices {
  // create
  static async create(
    req: ServiceCreateRiwayatPengajuanReturnType,
  ): Promise<ResponseRiwayatPengajuanReturnType> {
    const result = await prisma.riwayatPengajuanReturn.create({
      data: req,
      select: {
        id: true,
        keterangan: true,
        author: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        returnTransactionId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const {
      status,
      author: { role, ...responseAuthor },
      ...response
    } = result;

    return {
      ...response,
      status: result.status as RETURN_STATUS,
      author: {
        ...responseAuthor,
        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    };
  }

  // delete
  static async deleteLastRiwayat(params: {
    returnTransactionId: number;
  }): Promise<ResponseRiwayatPengajuanReturnType> {
    const result = await prisma.$transaction(async (tx) => {
      const findLastRiwayat = await tx.riwayatPengajuanReturn.findFirst({
        where: {
          returnTransactionId: params.returnTransactionId,
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
        },
      });

      if (!findLastRiwayat)
        throw new AppError("Riwayat pengajuan return tidak ditemukan", 404, [
          "not_found",
        ]);

      const result = await tx.riwayatPengajuanReturn.delete({
        where: {
          id: findLastRiwayat.id,
        },
        select: {
          id: true,
          keterangan: true,
          author: {
            select: {
              id: true,
              nama: true,
              role: true,
            },
          },
          returnTransactionId: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      return result;
    });

    const {
      status,
      author: { role, ...responseAuthor },
      ...response
    } = result;

    return {
      ...response,
      status: result.status as RETURN_STATUS,
      author: {
        ...responseAuthor,
        role: result.author.role as ROLE_INTERNAL_TYPE,
      },
    };
  }

  // find all by role
  static async findAll(params: {
    returnTransactionId: number;
    query: PaginationType;
  }): Promise<ResponseRiwayatPengajuanReturnWithMetaType | null> {
    // get query
    const {
      query: { limit = 8, page = 1, sort },
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    // conditional
    const conditional: Prisma.RiwayatPengajuanReturnWhereInput = {
      returnTransactionId: params.returnTransactionId,
      status: {
        in: [
          RETURN_STATUS.APPROVED,
          RETURN_STATUS.REJECTED,
          RETURN_STATUS.PENDING,
        ],
      },
    };

    // get total data
    const totalData = await prisma.riwayatPengajuanReturn.count({
      where: conditional,
    });

    // get total page
    const totalPage = Math.ceil(totalData / limit);

    // get data
    const result = await prisma.riwayatPengajuanReturn.findMany({
      where: conditional,
      orderBy: {
        createdAt: sort ? (sort as SORT_ORDER) : "desc",
      },
      skip: (currentPage - 1) * limit,
      take: limit,
      select: {
        id: true,
        keterangan: true,
        author: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        returnTransactionId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        status: item.status as RETURN_STATUS,
        author: {
          ...item.author,
          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
      })),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // find all by role for higlight
  static async findAllForHighlight(params: {
    role: ROLE_INTERNAL_TYPE;
    limit?: number;
  }): Promise<ResponseRiwayatPengajuanReturnForHighlightType[] | null> {
    // role
    const { role, limit } = params;

    const result = await prisma.riwayatPengajuanReturn.findMany({
      where: {
        returnTransaction: {
          createdBy: {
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
        keterangan: true,
        author: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        status: true,
        createdAt: true,
        updatedAt: true,
        returnTransaction: {
          select: {
            id: true,
            transaction: {
              select: {
                id: true,
                pelangganId: true,
              },
            },
          },
        },
      },
    });

    // Ambil hanya riwayat TERBARU untuk setiap returnTransaction
    const latestByReturnTransaction = new Map<
      number,
      (typeof result)[number]
    >();

    for (const item of result) {
      if (!latestByReturnTransaction.has(item.returnTransaction.id)) {
        latestByReturnTransaction.set(item.returnTransaction.id, item);
      }
    }

    const filtered = [...latestByReturnTransaction.values()]
      .filter((item) => {
        if (role === ROLE_INTERNAL_TYPE.OWNER) {
          return item.status === RETURN_STATUS.PENDING;
        }

        return (
          item.status === RETURN_STATUS.APPROVED ||
          item.status === RETURN_STATUS.REJECTED
        );
      })
      .slice(0, limit ?? 4);

    return filtered.map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      keterangan: item.keterangan,
      pelangganId: item.returnTransaction.transaction.pelangganId,
      transactionId: item.returnTransaction.transaction.id,
      updatedAt: item.updatedAt,
      returnTransactionId: item.returnTransaction.id,
      status: item.status as RETURN_STATUS,
      author: {
        ...item.author,
        role: item.author.role as ROLE_INTERNAL_TYPE,
      },
    }));
  }

  // find all for notifikasi
  static async findAllForNotifikasi(params: {
    query: PaginationType;
    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponseRiwayatPengajuanReturnForNotifikasiWithMetaType | null> {
    // role
    const {
      role,
      query: { limit = 8, page = 1, search, sort },
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    // conditional
    const conditional: Prisma.RiwayatPengajuanReturnWhereInput = {
      returnTransaction: {
        createdBy: {
          role: {
            notIn: [ROLE_INTERNAL_TYPE.OWNER],
          },
        },
      },

      ...(search && {
        author: {
          nama: {
            contains: search,
          },
        },
      }),
    };

    // get total data
    const totalData = await prisma.riwayatPengajuanReturn.count({
      where: conditional,
    });

    // get total page
    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.riwayatPengajuanReturn.findMany({
      where: conditional,
      orderBy: {
        createdAt: sort ? (sort as SORT_ORDER) : "desc",
      },
      select: {
        id: true,
        keterangan: true,
        author: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        status: true,
        createdAt: true,
        updatedAt: true,
        returnTransaction: {
          select: {
            id: true,
            transaction: {
              select: {
                id: true,
                pelangganId: true,
              },
            },
          },
        },
      },
    });

    // Ambil hanya riwayat TERBARU untuk setiap returnTransaction
    const latestByReturnTransaction = new Map<
      number,
      (typeof result)[number]
    >();

    for (const item of result) {
      if (!latestByReturnTransaction.has(item.returnTransaction.id)) {
        latestByReturnTransaction.set(item.returnTransaction.id, item);
      }
    }

    const filtered = [...latestByReturnTransaction.values()]
      .filter((item) => {
        if (role === ROLE_INTERNAL_TYPE.OWNER) {
          return item.status === RETURN_STATUS.PENDING;
        }

        return (
          item.status === RETURN_STATUS.APPROVED ||
          item.status === RETURN_STATUS.REJECTED ||
          item.status === RETURN_STATUS.PENDING
        );
      })
      .slice(0, limit ?? 4);

    return {
      data: filtered.map((item) => ({
        id: item.id,
        createdAt: item.createdAt,
        keterangan: item.keterangan,
        pelangganId: item.returnTransaction.transaction.pelangganId,
        transactionId: item.returnTransaction.transaction.id,
        updatedAt: item.updatedAt,
        returnTransactionId: item.returnTransaction.id,
        status: item.status as RETURN_STATUS,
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
