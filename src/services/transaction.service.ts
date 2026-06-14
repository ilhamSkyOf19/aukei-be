import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  CreateTransactionForServiceType,
  ResponseTransactionType,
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

export class TransactionServices {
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
      },
    } = params;

    // today
    const today = dayjs().format("YYYYMMDD");

    // call db
    const result = await prisma.transaction.create({
      data: {
        pelangganId,
        nomorTransaksi: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}-${nomorTransaksi}`,
        totalItem,
        totalBayar,
        totalDiskon,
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
      },
      select: {
        id: true,
        nomorTransaksi: true,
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
      },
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
      select: {
        id: true,
        nomorTransaksi: true,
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
      },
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
    const getLasNumber = lastKodeReferensi.split("-").pop();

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
      select: {
        id: true,
        nomorTransaksi: true,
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
      },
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
      },
      select: {
        id: true,
        nomorTransaksi: true,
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
      },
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
    });
  }
}
