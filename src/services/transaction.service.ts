import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  CreateTransactionForServiceType,
  ResponseFieldTempo,
  ResponseTransactionType,
  ResponseTransactionWithMetaType,
  toResponseTransaction,
  UpdateTransactionForServiceType,
} from "../models/transaction.model";
import {
  KODE_REFERENSI_PREFIX,
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";
import { CreateTransactionDetailForServiceType } from "../models/transactionDetail.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  PaymentMethod,
  Prisma,
  TransactionStatus,
} from "../../generated/prisma/client";
import { Decimal } from "../../generated/prisma/internal/prismaNamespace";

export class TransactionServices {
  private static select = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
    pelanggan: {
      select: {
        id: true,
        nama: true,
        noWa: true,
      },
    },
    kasir: {
      select: {
        id: true,
        nama: true,
      },
    },
    details: {
      select: {
        id: true,
        produk: {
          select: {
            id: true,
            img: true,
          },
        },
        namaProduk: true,
        kodeProduk: true,
        hargaJual: true,
        quantity: true,
        totalHarga: true,
        diskon: true,
        subtotal: true,
      },
    },
    totalItem: true,
    totalBayar: true,
    diBayar: true,
    totalDiskon: true,
    metodePembayaran: true,
    createdAt: true,
    updatedAt: true,
    status: true,
    tempo: {
      select: {
        id: true,
      },
    },
  };

  private static selectFull = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
    pelanggan: {
      select: {
        id: true,
        nama: true,
        noWa: true,
      },
    },
    kasir: {
      select: {
        id: true,
        nama: true,
      },
    },
    details: {
      select: {
        id: true,
        produk: {
          select: {
            id: true,
            img: true,
          },
        },
        namaProduk: true,
        kodeProduk: true,
        hargaJual: true,
        quantity: true,
        totalHarga: true,
        diskon: true,
        subtotal: true,
      },
    },
    totalItem: true,
    totalBayar: true,
    diBayar: true,
    totalDiskon: true,
    metodePembayaran: true,
    createdAt: true,
    updatedAt: true,
    status: true,
    tempo: {
      select: {
        id: true,
        jumlahCicilan: true,
        totalTagihan: true,
        uangMuka: true,
        installments: {
          select: {
            id: true,
            cicilanKe: true,
            jatuhTempo: true,
            nominal: true,
          },
        },
      },
    },
  };

  // create
  static async create(params: {
    req: CreateTransactionForServiceType;
  }): Promise<ResponseTransactionType | null> {
    // get params
    const {
      req: {
        details,
        metodePembayaran,
        nomorTransaksi,
        pelangganId,
        totalBayar,
        totalDiskon,
        totalItem,
        diBayar,
        kasirId,
        id,
      },
    } = params;

    // today
    const today = dayjs().format("YYYYMMDD");

    let finalResult = null;

    if (id) {
      const result = await prisma.transaction.update({
        where: {
          id,
        },
        data: {
          pelangganId,
          kasirId,
          nomorTransaksi: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}-${nomorTransaksi}`,
          totalItem,
          totalBayar,
          totalDiskon,
          diBayar,
          details: {
            deleteMany: {},
            createMany: {
              data: details.map((item) => ({
                produkId: item.produkId,
                hargaJual: item.hargaJual,
                namaProduk: item.namaProduk,
                kodeProduk: item.kodeProduk,
                quantity: item.quantity,
                totalHarga: item.totalHarga,
                diskon: item.diskon,
                subtotal: item.subtotal,
              })),
            },
          },
          metodePembayaran,
          status: TRANSACTION_STATUS_TYPE.COMPLETED,
        },
        select: this.selectFull,
      });

      finalResult = result ?? null;
    } else {
      const result = await prisma.transaction.create({
        data: {
          pelangganId,
          kasirId,
          nomorTransaksi: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}-${nomorTransaksi}`,
          totalItem,
          totalBayar,
          totalDiskon,
          diBayar,
          details: {
            createMany: {
              data: details.map((item) => ({
                produkId: item.produkId,
                hargaJual: item.hargaJual,
                namaProduk: item.namaProduk,
                kodeProduk: item.kodeProduk,
                quantity: item.quantity,
                totalHarga: item.totalHarga,
                diskon: item.diskon,
                subtotal: item.subtotal,
              })),
            },
          },
          metodePembayaran,
          status: TRANSACTION_STATUS_TYPE.COMPLETED,
        },
        select: this.selectFull,
      });

      finalResult = result ?? null;
    }

    if (!finalResult) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = finalResult;

    const responseDetails = _details.map((item) => ({
      ...item,
      produk: {
        ...item.produk,
        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),
        nama: item.namaProduk,
        kode: item.kodeProduk,
      },
      quantity: Number(item.quantity),
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
    }));

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    const responseTempo: ResponseFieldTempo | null = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          uangMuka: Number(_tempo.uangMuka),
          totalTagihan: Number(_tempo.totalTagihan),
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
          })),
        }
      : null;

    return toResponseTransaction({
      ...rest,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: finalResult.metodePembayaran as PAYMENT_METHOD_TYPE,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: finalResult.status as TRANSACTION_STATUS_TYPE,
      diBayar: Number(finalResult.diBayar),
    });
  }

  // update
  static async update(params: {
    idForDelete: number[];
    id: number;
    req: UpdateTransactionForServiceType;
  }): Promise<ResponseTransactionType | null> {
    // get params
    const {
      idForDelete,
      id,
      req: {
        details,
        metodePembayaran,
        pelangganId,
        totalBayar,
        totalDiskon,
        totalItem,
      },
    } = params;

    // details new
    const detailsNew: CreateTransactionDetailForServiceType[] | undefined =
      details && details.length > 0
        ? details.filter((item) => item.id === undefined)
        : undefined;

    // details old
    const detailsOld:
      | (CreateTransactionDetailForServiceType & { id?: number })[]
      | undefined =
      details && details.length > 0
        ? details.filter((item) => item.id !== undefined)
        : undefined;

    // call db
    const result = await prisma.transaction.update({
      where: {
        id,
      },
      data: {
        ...(pelangganId !== undefined && {
          pelanggan: {
            connect: {
              id: pelangganId,
            },
          },
        }),
        ...(totalItem !== undefined && { totalItem }),
        ...(totalBayar !== undefined && { totalBayar }),
        ...(totalDiskon !== undefined && { totalDiskon }),
        details: {
          ...(detailsOld &&
            detailsOld.length > 0 && {
              update: detailsOld.map((item) => ({
                where: {
                  id: item.id,
                },
                data: {
                  produkId: item.produkId,
                  hargaJual: item.hargaJual,
                  namaProduk: item.namaProduk,
                  kodeProduk: item.kodeProduk,
                  quantity: item.quantity,
                  totalHarga: item.totalHarga,
                  diskon: item.diskon,
                  subtotal: item.subtotal,
                },
              })),
            }),

          ...(detailsNew &&
            detailsNew.length > 0 && {
              create: detailsNew.map((item) => ({
                produkId: item.produkId,
                hargaJual: item.hargaJual,
                namaProduk: item.namaProduk,
                kodeProduk: item.kodeProduk,
                quantity: item.quantity,
                totalHarga: item.totalHarga,
                diskon: item.diskon,
                subtotal: item.subtotal,
              })),
            }),

          ...(idForDelete &&
            idForDelete.length > 0 && {
              deleteMany: {
                id: {
                  in: idForDelete,
                },
              },
            }),
        },
        ...(metodePembayaran !== undefined && { metodePembayaran }),
      },
      select: this.selectFull,
    });

    if (!result) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = result;

    const responseDetails = _details.map((item) => ({
      ...item,
      produk: {
        ...item.produk,
        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),
        nama: item.namaProduk,
        kode: item.kodeProduk,
      },
      quantity: Number(item.quantity),
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
    }));

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    const responseTempo: ResponseFieldTempo | null = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          totalTagihan: Number(_tempo.totalTagihan),
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
          })),
        }
      : null;

    return toResponseTransaction({
      id: result.id,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      nomorTransaksi: result.nomorTransaksi ? result.nomorTransaksi : null,
      kasir: result.kasir
        ? {
            id: result.kasir.id,
            nama: result.kasir.nama,
          }
        : null,
      totalItem: Number(result.totalItem),
      completedAt: result.completedAt,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE | null,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: result.status as TRANSACTION_STATUS_TYPE,
      diBayar: result.diBayar ? Number(result.diBayar) : null,
    });
  }

  static async findLastTodayTransaction(): Promise<{
    lastNumber: number;
  } | null> {
    // call db
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.transaction.findFirst({
      where: {
        nomorTransaksi: {
          startsWith: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}`,
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        nomorTransaksi: true,
      },
    });

    if (!result)
      return {
        lastNumber: 0,
      };

    const lastKodeReferensi = result.nomorTransaksi;
    const getLasNumber = lastKodeReferensi?.split("-").pop();

    return {
      lastNumber: Number(getLasNumber),
    };
  }

  //   find transaction by id
  static async findById(id: number): Promise<ResponseTransactionType | null> {
    // call db
    const result = await prisma.transaction.findUnique({
      where: {
        id,
      },
      select: this.selectFull,
    });

    if (!result) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = result;

    const responseDetails = _details.map((item) => ({
      ...item,
      produk: {
        ...item.produk,
        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),
        nama: item.namaProduk,
        kode: item.kodeProduk,
      },
      quantity: Number(item.quantity),
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
    }));

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    const responseTempo: ResponseFieldTempo | null = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          totalTagihan: Number(_tempo.totalTagihan),
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
          })),
        }
      : null;

    return toResponseTransaction({
      ...rest,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: result.status as TRANSACTION_STATUS_TYPE,
      diBayar: Number(result.diBayar),
    });
  }

  //   update status
  static async completed(id: number): Promise<ResponseTransactionType | null> {
    // call db
    const result = await prisma.transaction.update({
      where: {
        id,
      },
      data: {
        status: TRANSACTION_STATUS_TYPE.COMPLETED,
        completedAt: new Date(),
      },
      select: this.selectFull,
    });

    if (!result) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      tempo: _tempo,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      ...rest
    } = result;

    const responseDetails = _details.map((item) => ({
      ...item,
      produk: {
        ...item.produk,
        img: generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        }),
        nama: item.namaProduk,
        kode: item.kodeProduk,
      },
      quantity: item.quantity,
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
    }));

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    const responseTempo = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          totalTagihan: Number(_tempo.totalTagihan),
          installments: _tempo.installments.map((item) => ({
            id: item.id,
            cicilanKe: item.cicilanKe,
            jatuhTempo: item.jatuhTempo,
            nominal: Number(item.nominal),
          })),
        }
      : null;

    return toResponseTransaction({
      ...rest,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      metodePembayaran: result.metodePembayaran as PAYMENT_METHOD_TYPE,
      details: responseDetails,
      pelanggan,
      tempo: responseTempo,
      status: result.status as TRANSACTION_STATUS_TYPE,
      diBayar: Number(result.diBayar),
    });
  }

  // find all with pagination
  static async findAll(
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: TRANSACTION_STATUS_TYPE;
    },
  ): Promise<ResponseTransactionWithMetaType | null> {
    // get query
    const {
      limit = 8,
      page = 1,
      search,
      sort,
      endDate,
      startDate,
      status,
    } = query;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    // conditional
    const conditional: Prisma.TransactionWhereInput = {
      ...(search && {
        nomorTransaksi: {
          startsWith: search,
        },
      }),
      ...(status && {
        status,
      }),
      ...((startDateTime || endDateTime) && {
        createdAt: {
          ...(startDateTime && {
            gte: startDateTime,
          }),
          ...(endDateTime && {
            lte: endDateTime,
          }),
        },
      }),
    };

    // get total data
    const totalData = await prisma.transaction.count({
      where: conditional,
    });

    // total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.transaction.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: this.select,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        totalDiskon: Number(item.totalDiskon),
        totalBayar: Number(item.totalBayar),
        metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
        details: item.details.map((detail) => ({
          ...detail,
          produk: {
            ...detail.produk,
            img: generateImgUrl({
              filename: detail.produk.img,
              folderPath: "produk",
            }),
            nama: detail.namaProduk,
            kode: detail.kodeProduk,
          },
          quantity: detail.quantity,
          harga: Number(detail.hargaJual),
          hargaJual: Number(detail.hargaJual),
          totalHarga: Number(detail.totalHarga),
          diskon: Number(detail.diskon),
          subtotal: Number(detail.subtotal),
        })),
        pelanggan: {
          ...item.pelanggan,
          noWa: item.pelanggan.noWa,
        },
        tempo: item.tempo?.id ?? null,
        status: item.status as TRANSACTION_STATUS_TYPE,
        diBayar: Number(item.diBayar),
      })),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // find transaksi by pelanggan id
  static async findAllByPelanggan(params: {
    pelangganId: number;
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
      status?: TRANSACTION_STATUS_TYPE;
    };
  }): Promise<ResponseTransactionWithMetaType | null> {
    // get query
    const {
      pelangganId,
      query: { limit = 8, page = 1, search, sort, endDate, startDate, status },
    } = params;

    // get current page
    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    // conditional
    const conditional: Prisma.TransactionWhereInput = {
      pelangganId,
      ...(search && {
        nomorTransaksi: {
          startsWith: search,
        },
      }),
      ...(status && {
        status,
      }),
      ...((startDateTime || endDateTime) && {
        createdAt: {
          ...(startDateTime && {
            gte: startDateTime,
          }),
          ...(endDateTime && {
            lte: endDateTime,
          }),
        },
      }),
    };

    // get total data
    const totalData = await prisma.transaction.count({
      where: conditional,
    });

    // total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.transaction.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: this.select,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        totalDiskon: Number(item.totalDiskon),
        totalBayar: Number(item.totalBayar),
        metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,
        details: item.details.map((detail) => ({
          ...detail,
          produk: {
            ...detail.produk,
            img: generateImgUrl({
              filename: detail.produk.img,
              folderPath: "produk",
            }),
            nama: detail.namaProduk,
            kode: detail.kodeProduk,
          },
          quantity: detail.quantity,
          harga: Number(detail.hargaJual),
          hargaJual: Number(detail.hargaJual),
          totalHarga: Number(detail.totalHarga),
          diskon: Number(detail.diskon),
          subtotal: Number(detail.subtotal),
        })),
        pelanggan: {
          ...item.pelanggan,
          noWa: item.pelanggan.noWa,
        },
        tempo: item.tempo?.id ?? null,
        status: item.status as TRANSACTION_STATUS_TYPE,
        diBayar: Number(item.diBayar),
      })),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // check existing by id
  static async checkExistingById(id: number): Promise<boolean> {
    // call api
    const result = await prisma.transaction.count({
      where: {
        id,
      },
    });

    return result > 0 ? true : false;
  }
}
