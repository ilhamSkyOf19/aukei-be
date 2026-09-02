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
        noWa: req?.noWa ?? "-",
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

        _count: {
          select: {
            transactions: true, // sesuaikan nama relasi di schema.prisma
          },
        },
      },
    });

    return {
      data: result.map((item) => {
        const totalTransaksi = item._count.transactions;

        return {
          ...toResponsePelanggan(item),
          totalTransaksi,
          label: totalTransaksi > 5 ? "lama" : "baru",
        };
      }),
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

    const currentPage = Math.max(page, 1);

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
            status: true,
            tempo: {
              select: {
                status: true,
              },
            },
          },
        },
      },
    });

    return {
      data: result.map((pelanggan) => {
        const statistik = pelanggan.transactions.reduce(
          (acc, transaction) => {
            if (transaction.status === "BOOKING") {
              acc.booking++;
            }

            if (!transaction.tempo) {
              return acc;
            }

            switch (transaction.tempo.status) {
              case "PARTIAL":
              case "UNPAID":
                acc.kredit.berjalan++;
                break;

              case "PAID":
                acc.kredit.selesai++;
                break;

              case "OVERDUE":
                acc.kredit.terlambat++;
                break;
            }

            return acc;
          },
          {
            booking: 0,
            kredit: {
              berjalan: 0,
              selesai: 0,
              terlambat: 0,
            },
          },
        );

        const hasKredit =
          statistik.kredit.berjalan > 0 ||
          statistik.kredit.selesai > 0 ||
          statistik.kredit.terlambat > 0;

        const totalTransaction = pelanggan.transactions.length;

        return {
          id: pelanggan.id,
          nama: pelanggan.nama,
          noWa: pelanggan.noWa,
          createdAt: pelanggan.createdAt,
          updatedAt: pelanggan.updatedAt,
          isActive: pelanggan.isActive,
          totalTransaction,
          label: totalTransaction > 5 ? "lama" : "baru",
          booking: statistik.booking,
          kredit: hasKredit ? statistik.kredit : undefined,
        };
      }),
      meta: {
        currentPage,
        limit,
        totalPage,
        totalData,
      },
    };
  }

  // find all for keranjang
  static async findAllForKeranjang(
    query: Pick<PaginationType, "page" | "search">,
  ): Promise<ResponsePelangganForKeranjangWithMetaType | null> {
    const { page = 1, search } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.TransactionWhereInput = {
      status: TRANSACTION_STATUS_TYPE.CART,

      ...(search && {
        pelanggan: {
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
      }),
    };

    const limit = 8;

    const totalData = await prisma.transaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.transaction.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        updatedAt: "desc",
      },

      select: {
        id: true,
        updatedAt: true,

        pelanggan: {
          select: {
            id: true,
            nama: true,
            noWa: true,
          },
        },

        _count: {
          select: {
            details: true,
          },
        },
      },
    });

    return {
      data: result.map((item) =>
        toResponsePelangganForKeranjang({
          id: item.pelanggan.id,
          keranjangId: item.id,
          nama: item.pelanggan.nama,
          updatedAtCart: item.updatedAt,
          noWa: item.pelanggan.noWa,
          totalItem: item._count.details,
        }),
      ),

      meta: {
        currentPage,
        limit,
        totalPage,
        totalData,
      },
    };
  }

  // find by no wa
  // static async findByNoWa(noWa: string): Promise<ResponsePelangganType | null> {
  //   const result = await prisma.pelanggan.findUnique({
  //     where: {
  //       noWa,
  //     },
  //   });

  //   if (!result) return null;

  //   return toResponsePelanggan(result);
  // }
  static async findTanpaNama(): Promise<ResponsePelangganType | null> {
    const result = await prisma.pelanggan.findFirst({
      where: {
        nama: "Tanpa Nama",
      },
    });

    if (!result) return null;

    return toResponsePelanggan(result);
  }

  // count transaksi
  static async getCoundTransaction(params: {
    pelangganId: number;
  }): Promise<number> {
    const result = await prisma.transaction.count({
      where: {
        pelangganId: params.pelangganId,
      },
    });

    return result;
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
