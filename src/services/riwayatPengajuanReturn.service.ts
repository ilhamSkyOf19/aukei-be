import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { PaginationType } from "../models/pagination.model";
import {
  CreateRiwayatPengajuanReturnType,
  ResponseRiwayatPengajuanReturnType,
  ResponseRiwayatPengajuanReturnWithMetaType,
} from "../models/riwayatPengajuanReturn.model";
import { RETURN_STATUS, ROLE_INTERNAL_TYPE } from "../types/constant.types";
import { AppError } from "../types/response.type";

export class RiwayatPengajuanReturnServices {
  // create
  static async create(
    req: CreateRiwayatPengajuanReturnType,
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

      console.log("findLastRiwayat", findLastRiwayat);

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
    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponseRiwayatPengajuanReturnWithMetaType | null> {
    // get query
    const {
      query: { limit = 8, page = 1, search, sort },
      role,
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    // conditional
    const conditional: Prisma.RiwayatPengajuanReturnWhereInput = {
      returnTransactionId: params.returnTransactionId,
      status: {
        in:
          role === ROLE_INTERNAL_TYPE.KASIR
            ? [RETURN_STATUS.APPROVED, RETURN_STATUS.REJECTED]
            : [RETURN_STATUS.PENDING],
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
        createdAt: sort,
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
}
