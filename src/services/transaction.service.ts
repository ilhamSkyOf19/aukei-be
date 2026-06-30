import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  CreateTransactionForKeranjangForServiceType,
  CreateTransactionForKeranjangType,
  CreateTransactionForServiceType,
  ResponseTransactionForKeranjangType,
  ResponseTransactionType,
  ResponseTransactionWithMetaType,
  toResponseTransaction,
  toResponseTransactionForKeranjang,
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
import { Prisma } from "../../generated/prisma/client";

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
        jumlahCicilan: true,
        totalTagihan: true,
      },
    },
  };

  // select for keranjang
  private static selectForKeranjang = {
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
    totalDiskon: true,
    createdAt: true,
    updatedAt: true,
    status: true,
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
        tempo,
        diBayar,
        kasirId,
      },
    } = params;

    // today
    const today = dayjs().format("YYYYMMDD");

    // call db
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
      select: this.select,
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

    const responseTempo = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          totalTagihan: Number(_tempo.totalTagihan),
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

  static async createForKeranjang(params: {
    req: CreateTransactionForKeranjangForServiceType;
  }): Promise<ResponseTransactionForKeranjangType | null> {
    // get params
    const {
      req: { details, pelangganId, status, totalBayar, totalDiskon, totalItem },
    } = params;

    // call db
    const result = await prisma.transaction.create({
      data: {
        pelangganId,
        totalItem,
        totalBayar,
        totalDiskon,
        status,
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
      },
      select: this.selectForKeranjang,
    });

    if (!result) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      totalItem: _totalItem,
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

    return toResponseTransactionForKeranjang({
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      details: responseDetails,
      pelanggan,
      status: result.status as TRANSACTION_STATUS_TYPE,
      totalItem: _totalItem,
    });
  }

  // find for keranjang by pelanggan id
  static async findForKeranjangByPelangganId(params: {
    pelangganId: number;
  }): Promise<ResponseTransactionForKeranjangType | null> {
    // get params
    const { pelangganId } = params;

    // call db
    const result = await prisma.transaction.findFirst({
      where: {
        pelangganId,
      },
      select: this.selectForKeranjang,
    });

    if (!result) return null;

    const {
      details: _details,
      pelanggan: _pelanggan,
      totalDiskon: _totalDiskon,
      totalBayar: _totalBayar,
      totalItem: _totalItem,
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

    return toResponseTransactionForKeranjang({
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      details: responseDetails,
      pelanggan,
      status: result.status as TRANSACTION_STATUS_TYPE,
      totalItem: _totalItem,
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
        tempo,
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
      select: this.select,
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

    const responseTempo = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          totalTagihan: Number(_tempo.totalTagihan),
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
        id: "desc",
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

  // check transaction keranjang by pelanggan id
  static async checkTransactionKeranjangByPelangganId(
    pelangganId: number,
  ): Promise<boolean> {
    // call db
    const result = await prisma.transaction.count({
      where: {
        pelangganId,
        status: TRANSACTION_STATUS_TYPE.CART,
      },
    });

    return result > 0;
  }

  //   find transaction by id
  static async findById(id: number): Promise<ResponseTransactionType | null> {
    // call db
    const result = await prisma.transaction.findUnique({
      where: {
        id,
      },
      select: this.select,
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

    const responseTempo = _tempo
      ? {
          id: _tempo.id,
          jumlahCicilan: _tempo.jumlahCicilan,
          totalTagihan: Number(_tempo.totalTagihan),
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
      select: this.select,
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
        tempo: item.tempo
          ? {
              id: item.tempo.id,
              jumlahCicilan: item.tempo.jumlahCicilan,
              totalTagihan: Number(item.tempo.totalTagihan),
            }
          : null,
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
        tempo: item.tempo
          ? {
              id: item.tempo.id,
              jumlahCicilan: item.tempo.jumlahCicilan,
              totalTagihan: Number(item.tempo.totalTagihan),
            }
          : null,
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
}
