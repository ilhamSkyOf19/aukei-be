import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import {
  INotifikasiTempo,
  INotifikasiTempoWithMetaType,
  PushNotifikasiTempoType,
} from "../models/notifikasiTempo.model";
import { PaginationType } from "../models/pagination.model";
import { INSTALLMENT_STATUS_TYPE } from "../types/constant.types";

export class NotifikasiTempoServices {
  // create
  // static async create(
  //   req: CreateNotifikasiProdukType,
  // ): Promise<ResponseNotifikasiProdukType | null> {
  //   const { jenisNotifikasiProduk, produkId } = req;

  //   const result = await prisma.notifikasiProduk.create({
  //     data: {
  //       jenisNotifikasiProduk,
  //       produkId,
  //     },
  //     select: {
  //       id: true,
  //       jenisNotifikasiProduk: true,
  //       createdAt: true,
  //       updatedAt: true,
  //       produk: {
  //         select: {
  //           id: true,
  //           nama: true,
  //           kode: true,
  //         },
  //       },
  //     },
  //   });

  //   return toResponseNotifikasiProdukType({
  //     ...result,
  //     jenisNotifikasiProduk:
  //       result.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE,
  //     produk: result.produk,
  //   });
  // }

  // push notifikasi
  static async pushNotifikasiTempo(
    req: PushNotifikasiTempoType[],
  ): Promise<INotifikasiTempo[]> {
    return await prisma.$transaction(async (tx) => {
      return await Promise.all(
        req.map(async (item) => {
          const result = await tx.notifikasiTempo.create({
            data: {
              tempoId: item.tempoId,
              installmentId: item.installmentId,
            },
            select: {
              tempoId: true,
              tempo: {
                select: {
                  transaction: {
                    select: {
                      pelanggan: {
                        select: {
                          id: true,
                          nama: true,
                          noWa: true,
                        },
                      },
                    },
                  },
                },
              },
              installment: {
                select: {
                  cicilanKe: true,
                  jatuhTempo: true,
                  nominal: true,
                  status: true,
                },
              },
            },
          });

          return {
            tempoId: result.tempoId,
            status: result.installment.status as INSTALLMENT_STATUS_TYPE,
            cicilanKe: result.installment.cicilanKe,
            jatuhTempo: result.installment.jatuhTempo,
            nominal: Number(result.installment.nominal),
            pelanggan: result.tempo.transaction.pelanggan,
          };
        }),
      );
    });
  }

  // find all
  static async findAll(
    query: PaginationType,
  ): Promise<INotifikasiTempoWithMetaType | null> {
    // get query
    const { limit = 8, page = 1, search, sort } = query;

    // current page
    const currentPage = page < 1 ? 1 : page;

    // conditional
    const conditional: Prisma.NotifikasiTempoWhereInput = {
      installment: {
        status: {
          in: [INSTALLMENT_STATUS_TYPE.UNPAID, INSTALLMENT_STATUS_TYPE.OVERDUE],
        },
      },

      tempo: {
        ...(search && {
          transaction: {
            pelanggan: {
              nama: {
                contains: search,
              },
            },
          },
        }),
      },
    };

    // total data
    const totalData = await prisma.notifikasiTempo.count({
      where: conditional,
    });

    // total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.notifikasiTempo.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: sort ? (sort as Prisma.SortOrder) : "asc",
      },

      select: {
        installment: {
          select: {
            cicilanKe: true,
            jatuhTempo: true,
            nominal: true,
            tempoId: true,
            status: true,
          },
        },
        tempo: {
          select: {
            transaction: {
              select: {
                pelanggan: {
                  select: {
                    id: true,
                    nama: true,
                    noWa: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // return
    return {
      data: result.map((item) => ({
        tempoId: item.installment.tempoId,
        status: item.installment.status as INSTALLMENT_STATUS_TYPE,

        pelanggan: item.tempo.transaction.pelanggan,

        cicilanKe: item.installment.cicilanKe,
        jatuhTempo: item.installment.jatuhTempo,
        nominal: Number(item.installment.nominal),
      })),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }
  // delete notifikasi by installment id
  static async deleteByInstallmentId(
    installmentId: number,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    await (tx ?? prisma).notifikasiTempo.deleteMany({
      where: {
        installmentId: installmentId,
      },
    });
  }
}
