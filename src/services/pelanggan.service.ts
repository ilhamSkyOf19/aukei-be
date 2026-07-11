import { number } from "zod";
import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  CreatePelangganType,
  ResponsePelangganForKeranjangWithMetaType,
  ResponsePelangganType,
  ResponsePelangganWithMetaType,
  ResponsePelangganWithRiwayatAndMetaType,
  toResponsePelanggan,
  toResponsePelangganForKeranjang,
  UpdatePelangganType,
} from "../models/pelanggan.model";
import {
  INSTALLMENT_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";

export class PelangganServices {
  static select = {
    id: true,
    nama: true,
    noWa: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
  };

  static async create(
    req: CreatePelangganType,
  ): Promise<ResponsePelangganType | null> {
    const result = await prisma.pelanggan.create({
      data: {
        nama: req.nama,
        noWa: req.noWa,
      },
    });

    return toResponsePelanggan(result);
  }

  static async update(params: {
    id: number;
    req: UpdatePelangganType;
  }): Promise<ResponsePelangganType | null> {
    const { id, req } = params;
    const result = await prisma.pelanggan.update({
      where: {
        id,
      },
      data: req,
    });

    return toResponsePelanggan(result);
  }

  // is update active
  static async updateActive(params: {
    id: number;
    status: boolean;
  }): Promise<ResponsePelangganType | null> {
    const result = await prisma.pelanggan.update({
      where: {
        id: params.id,
      },
      data: {
        isActive: params.status,
      },
      select: PelangganServices.select,
    });

    if (!result) return null;

    return toResponsePelanggan(result);
  }

  static async findById(id: number): Promise<ResponsePelangganType | null> {
    const result = await prisma.pelanggan.findUnique({
      where: {
        id,
      },
    });

    if (!result) return null;

    return toResponsePelanggan(result);
  }

  static async findAll(
    query: PaginationType,
  ): Promise<ResponsePelangganWithMetaType> {
    const { page = 1, limit = 8, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.PelangganWhereInput = {
      isActive: true,
      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },
          {
            noWa: {
              contains: search,
            },
          },
        ],
      }),
    };

    const totalData = await prisma.pelanggan.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.pelanggan.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
      select: {
        id: true,
        nama: true,
        noWa: true,
        createdAt: true,
        updatedAt: true,
        isActive: true,
      },
    });

    return {
      data: result.map((item) => toResponsePelanggan(item)),
      meta: {
        currentPage,
        limit,
        totalPage,
        totalData,
      },
    };
  }

  static async findAllWithRiwayat(
    query: PaginationType,
  ): Promise<ResponsePelangganWithRiwayatAndMetaType | null> {
    const { page = 1, limit = 8, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.PelangganWhereInput = {
      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },
          {
            noWa: {
              contains: search,
            },
          },
        ],
      }),
    };

    const totalData = await prisma.pelanggan.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.pelanggan.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
      select: {
        id: true,
        nama: true,
        noWa: true,
        createdAt: true,
        updatedAt: true,
        isActive: true,
        transactions: {
          select: {
            tempo: {
              select: {
                installments: {
                  select: {
                    status: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return {
      data: result.map((item) => ({
        id: item.id,
        nama: item.nama,
        noWa: item.noWa,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        totalTransaction: item.transactions.length,
        isActive: item.isActive,
        kredit: item.transactions.some(
          (transaction) => transaction.tempo !== null,
        )
          ? {
              berjalan: item.transactions
                .flatMap((item) => item.tempo)
                .flatMap((installment) => installment?.installments)
                .reduce((count, installment) => {
                  return installment?.status === "UNPAID" ? count + 1 : count;
                }, 0),
              selesai: item.transactions
                .flatMap((item) => item.tempo)
                .flatMap((installment) => installment?.installments)
                .reduce((count, installment) => {
                  return installment?.status === "PAID" ? count + 1 : count;
                }, 0),
              terlambat: item.transactions
                .flatMap((item) => item.tempo)
                .flatMap((installment) => installment?.installments)
                .reduce((count, installment) => {
                  return installment?.status === "OVERDUE" ? count + 1 : count;
                }, 0),
            }
          : undefined,
      })),
      meta: {
        currentPage,
        limit,
        totalPage,
        totalData,
      },
    };
  }

  // find all for keranjang
  static async findAllForKerangan(
    query: Pick<PaginationType, "page" | "search">,
  ): Promise<ResponsePelangganForKeranjangWithMetaType | null> {
    const { page = 1, search } = query;

    const currentPage = page < 1 ? 1 : page;

    console.log(search);

    const conditional: Prisma.PelangganWhereInput = {
      AND: [
        {
          transactions: {
            some: {
              status: TRANSACTION_STATUS_TYPE.CART,
            },
          },
        },
        ...(search
          ? [
              {
                OR: [
                  {
                    nama: {
                      contains: search,
                    },
                  },
                  {
                    noWa: {
                      contains: search,
                    },
                  },
                ],
              },
            ]
          : []),
      ],
    };

    const totalData = await prisma.pelanggan.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / 8);

    const result = await prisma.pelanggan.findMany({
      where: conditional,

      skip: (currentPage - 1) * 8,

      take: 8,

      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        nama: true,
        noWa: true,
        transactions: {
          where: {
            status: TRANSACTION_STATUS_TYPE.CART,
          },
          select: {
            updatedAt: true,
            _count: {
              select: {
                details: true,
              },
            },
          },
        },
      },
    });

    return {
      data: result.map((item) =>
        toResponsePelangganForKeranjang({
          id: item.id,
          nama: item.nama,
          updatedAtCart: item.transactions[0].updatedAt,
          noWa: item.noWa,
          totalItem: item.transactions[0]._count.details,
        }),
      ),
      meta: {
        currentPage,
        limit: 8,
        totalPage,
        totalData,
      },
    };
  }

  // find by no wa
  static async findByNoWa(noWa: string): Promise<ResponsePelangganType | null> {
    const result = await prisma.pelanggan.findUnique({
      where: {
        noWa,
      },
    });

    if (!result) return null;

    return toResponsePelanggan(result);
  }

  static async checkManyByIds(ids: number[]): Promise<boolean> {
    const result = await prisma.pelanggan.count({
      where: {
        id: {
          in: ids,
        },
      },
    });

    if (!result) return false;

    return true;
  }

  static async delete(id: number): Promise<boolean> {
    const result = await prisma.pelanggan.delete({
      where: {
        id,
      },
    });

    return result ? true : false;
  }

  // delete many
  static async deleteMany(ids: number[]): Promise<boolean> {
    const result = await prisma.pelanggan.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    });
    // check result
    if (!result) return false;

    return true;
  }
}
