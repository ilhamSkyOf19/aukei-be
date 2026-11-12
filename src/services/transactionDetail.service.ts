import prisma from "../libs/prisma";
import {
  ResponseTransactionDetailType,
  ServiceUpdateTransactionDetailType,
  RequestUpdateTransactionDetailOldType,
} from "../models/transactionDetail.model";
import {
  RETURN_STATUS,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";

export class TransactionDetailServices {
  // update
  static async findById(params: {
    id: number;
  }): Promise<
    (ResponseTransactionDetailType & { transactionId: number }) | null
  > {
    // update
    const result = await prisma.transactionDetail.findUnique({
      where: {
        id: params.id,
      },
      select: {
        transactionId: true,
        id: true,
        diskon: true,
        hargaJual: true,
        hpp: true,
        kodeProduk: true,
        laba: true,
        namaProduk: true,
        quantity: true,
        totalHarga: true,
        subtotal: true,
        returnDetails: {
          where: {
            returnTransaction: {
              status: RETURN_STATUS.APPROVED,
            },
          },
          select: {
            quantityReturn: true,
          },
        },
        produk: {
          select: {
            id: true,
            img: true,
            hargaModalRataRata: true,
            hargaPpn: true,
          },
        },
      },
    });

    if (!result) return null;

    return {
      id: result.id,
      diskon: Number(result.diskon),
      hpp: Number(result.hpp),
      laba: Number(result.laba),
      quantity: result.quantity,
      subtotal: Number(result.subtotal),
      totalHarga: Number(result.totalHarga),
      hargaJual: Number(result.hargaJual),
      transactionId: result.transactionId,
      totalRetur: result.returnDetails.reduce(
        (prev, curr) => prev + curr.quantityReturn,
        0,
      ),
      produk: {
        id: result.produk.id,
        img: result.produk.img,
        kode: result.kodeProduk,
        nama: result.namaProduk,
        hargaModalRataRata: Number(result.produk.hargaModalRataRata),
        hargaPpn: Number(result.produk.hargaPpn),
      },
    };
  }

  // update

  static async update(
    req: ServiceUpdateTransactionDetailType,
  ): Promise<ResponseTransactionDetailType | null> {
    const {
      laba,
      totalHarga,
      transactionDetailId,
      diskon,
      hargaJual,
      subtotal,
      quantity,
      produkId,
      hpp,
    } = req;

    // Cari produk baru jika produkId dikirim
    const produk =
      produkId !== undefined
        ? await prisma.produk.findUnique({
            where: {
              id: produkId,
            },
            select: {
              id: true,
              nama: true,
              kode: true,
              isActive: true,
            },
          })
        : null;

    if (produkId !== undefined && !produk) {
      return null;
    }

    // Update detail transaksi
    const result = await prisma.transactionDetail.update({
      where: {
        id: transactionDetailId,
        transaction: {
          status: TRANSACTION_STATUS_TYPE.BOOKING,
        },
      },
      data: {
        laba,
        hpp,
        totalHarga,
        diskon,
        hargaJual,
        subtotal,
        quantity,

        ...(produk && {
          produkId: produk.id,
          namaProduk: produk.nama,
          kodeProduk: produk.kode,
        }),
      },
      select: {
        id: true,
        diskon: true,
        hargaJual: true,
        hpp: true,
        kodeProduk: true,
        laba: true,
        namaProduk: true,
        quantity: true,
        totalHarga: true,
        subtotal: true,
        returnDetails: {
          where: {
            returnTransaction: {
              status: RETURN_STATUS.APPROVED,
            },
          },
          select: {
            quantityReturn: true,
          },
        },
        produk: {
          select: {
            id: true,
            img: true,
            hargaModalRataRata: true,
            hargaPpn: true,
          },
        },
      },
    });

    if (!result) return null;

    return {
      id: result.id,
      diskon: Number(result.diskon),
      hpp: Number(result.hpp),
      laba: Number(result.laba),
      quantity: result.quantity,
      subtotal: Number(result.subtotal),
      totalHarga: Number(result.totalHarga),
      hargaJual: Number(result.hargaJual),
      totalRetur: result.returnDetails.reduce(
        (prev, curr) => prev + curr.quantityReturn,
        0,
      ),
      produk: {
        id: result.produk.id,
        img: result.produk.img,
        kode: result.kodeProduk,
        nama: result.namaProduk,
        hargaModalRataRata: Number(result.produk.hargaModalRataRata),
        hargaPpn: Number(result.produk.hargaPpn),
      },
    };
  }

  //   get many transaction detail by transaction id
  static async findManyByTransactionId(params: {
    transactionId: number;
  }): Promise<ResponseTransactionDetailType[] | null> {
    // update
    const result = await prisma.transactionDetail.findMany({
      where: {
        transactionId: params.transactionId,
      },
      select: {
        id: true,
        diskon: true,
        hargaJual: true,
        hpp: true,
        kodeProduk: true,
        laba: true,
        namaProduk: true,
        quantity: true,
        totalHarga: true,
        subtotal: true,
        returnDetails: {
          where: {
            returnTransaction: {
              status: RETURN_STATUS.APPROVED,
            },
          },
          select: {
            quantityReturn: true,
          },
        },
        produk: {
          select: {
            id: true,
            img: true,
            hargaModalRataRata: true,
            hargaPpn: true,
          },
        },
      },
    });

    if (!result) return null;

    return result.map((item) => ({
      id: item.id,
      diskon: Number(item.diskon),
      hpp: Number(item.hpp),
      laba: Number(item.laba),
      quantity: item.quantity,
      subtotal: Number(item.subtotal),
      totalHarga: Number(item.totalHarga),
      hargaJual: Number(item.hargaJual),
      totalRetur: item.returnDetails.reduce(
        (prev, curr) => prev + curr.quantityReturn,
        0,
      ),
      produk: {
        id: item.produk.id,
        img: item.produk.img,
        kode: item.kodeProduk,
        nama: item.namaProduk,
        hargaModalRataRata: Number(item.produk.hargaModalRataRata),
        hargaPpn: Number(item.produk.hargaPpn),
      },
    }));
  }

  //   check for return
  static async checkForReturn(params: {
    transactionDetailIds: number[];
    transactionId: number;
  }): Promise<{ transactionDetailId: number; hargaJual: number }[] | null> {
    // update
    const result = await prisma.transactionDetail.findMany({
      where: {
        id: {
          in: params.transactionDetailIds,
        },
        transaction: {
          id: params.transactionId,
          status: TRANSACTION_STATUS_TYPE.COMPLETED,
        },
      },
      select: {
        id: true,
        hargaJual: true,
      },
    });

    if (result.length !== params.transactionDetailIds.length) return null;

    return result.map((item) => ({
      transactionDetailId: item.id,
      hargaJual: Number(item.hargaJual),
    }));
  }

  static async getQuantityByIds(params: { ids: number[] }): Promise<
    {
      transactionDetailId: number;
      quantity: number;
    }[]
  > {
    const { ids } = params;

    const result = await prisma.transactionDetail.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        quantity: true,
      },
    });

    return result.map((item) => ({
      transactionDetailId: item.id,
      quantity: item.quantity,
    }));
  }

  // UPDATE OLD
  static async updateOld(
    req: RequestUpdateTransactionDetailOldType,
  ): Promise<ResponseTransactionDetailType[]> {
    const { transactionId } = req;

    const result = await prisma.$transaction(async (tx) => {
      const oldDetails = await tx.transactionDetailOld.findMany({
        where: {
          transactionId,
        },
      });

      if (!oldDetails.length) {
        return [];
      }

      const transactionDetails = [];

      for (const oldDetail of oldDetails) {
        const existingDetail = await tx.transactionDetail.findUnique({
          where: {
            id: oldDetail.transactionDetailId,
          },
        });

        let transactionDetail;

        if (existingDetail) {
          // UPDATE jika detail lama masih ada
          transactionDetail = await tx.transactionDetail.update({
            where: {
              id: oldDetail.transactionDetailId,
            },
            data: {
              namaProduk: oldDetail.namaProduk,
              kodeProduk: oldDetail.kodeProduk,
              quantity: oldDetail.quantity,
              hargaJual: oldDetail.hargaJual,
              totalHarga: oldDetail.totalHarga,
              diskon: oldDetail.diskon,
              subtotal: oldDetail.subtotal,
              hpp: oldDetail.hpp,
              laba: oldDetail.laba,
            },
            select: {
              id: true,
              diskon: true,
              hargaJual: true,
              hpp: true,
              kodeProduk: true,
              laba: true,
              namaProduk: true,
              quantity: true,
              totalHarga: true,
              subtotal: true,
              returnDetails: {
                where: {
                  returnTransaction: {
                    status: RETURN_STATUS.APPROVED,
                  },
                },
                select: {
                  quantityReturn: true,
                },
              },
              produk: {
                select: {
                  id: true,
                  img: true,
                  hargaModalRataRata: true,
                  hargaPpn: true,
                },
              },
            },
          });
        } else {
          // CREATE jika detail lama sudah dihapus user
          transactionDetail = await tx.transactionDetail.create({
            data: {
              transactionId: oldDetail.transactionId,
              produkId: oldDetail.produkId,
              namaProduk: oldDetail.namaProduk,
              kodeProduk: oldDetail.kodeProduk,
              quantity: oldDetail.quantity,
              hargaJual: oldDetail.hargaJual,
              totalHarga: oldDetail.totalHarga,
              diskon: oldDetail.diskon,
              subtotal: oldDetail.subtotal,
              hpp: oldDetail.hpp,
              laba: oldDetail.laba,
            },
            select: {
              id: true,
              diskon: true,
              hargaJual: true,
              hpp: true,
              kodeProduk: true,
              laba: true,
              namaProduk: true,
              quantity: true,
              totalHarga: true,
              subtotal: true,
              returnDetails: {
                where: {
                  returnTransaction: {
                    status: RETURN_STATUS.APPROVED,
                  },
                },
                select: {
                  quantityReturn: true,
                },
              },
              produk: {
                select: {
                  id: true,
                  img: true,
                  hargaModalRataRata: true,
                  hargaPpn: true,
                },
              },
            },
          });
        }

        transactionDetails.push(transactionDetail);
      }

      // get current transaction details
      // Digunakan untuk menghitung ulang total transaksi
      const currentDetails = await tx.transactionDetail.findMany({
        where: {
          transactionId,
        },
        select: {
          quantity: true,
          diskon: true,
          subtotal: true,
        },
      });

      // calculate transaction total
      let totalItem = 0;
      let totalDiskon = 0;
      let totalBayar = 0;

      for (const item of currentDetails) {
        totalItem += item.quantity;
        totalDiskon += Number(item.diskon);
        totalBayar += Number(item.subtotal);
      }

      // update transaction
      await tx.transaction.update({
        where: {
          id: transactionId,
        },
        data: {
          totalItem,
          totalDiskon,
          totalBayar,
        },
      });

      // Snapshot hanya sementara.
      // Hapus setelah seluruh proses restore dan update transaction berhasil.
      await tx.transactionDetailOld.deleteMany({
        where: {
          transactionId,
        },
      });

      return transactionDetails;
    });

    return result.map((item) => ({
      id: item.id,
      diskon: Number(item.diskon),
      hpp: item.hpp !== null ? Number(item.hpp) : null,
      laba: item.laba !== null ? Number(item.laba) : null,
      quantity: item.quantity,
      subtotal: Number(item.subtotal),
      totalHarga: Number(item.totalHarga),
      hargaJual: Number(item.hargaJual),
      totalRetur: item.returnDetails.reduce(
        (prev, curr) => prev + curr.quantityReturn,
        0,
      ),
      produk: {
        id: item.produk.id,
        img: item.produk.img,
        kode: item.kodeProduk,
        nama: item.namaProduk,
        hargaModalRataRata: Number(item.produk.hargaModalRataRata),
        hargaPpn: Number(item.produk.hargaPpn),
      },
    }));
  }

  static async delete(params: { id: number }): Promise<boolean> {
    return await prisma.$transaction(async (tx) => {
      // ==============================================
      // CEK DETAIL TRANSAKSI
      // ==============================================

      const findDetail = await tx.transactionDetail.findFirst({
        where: {
          id: params.id,
          transaction: {
            status: TRANSACTION_STATUS_TYPE.BOOKING,
          },
        },
        select: {
          id: true,
          transactionId: true,
        },
      });

      if (!findDetail) return false;

      // ==============================================
      // HAPUS DETAIL TRANSAKSI
      // ==============================================

      await tx.transactionDetail.delete({
        where: {
          id: findDetail.id,
        },
      });

      // ==============================================
      // HITUNG ULANG TOTAL TRANSAKSI
      // ==============================================

      const aggregate = await tx.transactionDetail.aggregate({
        where: {
          transactionId: findDetail.transactionId,
        },
        _sum: {
          quantity: true,
          diskon: true,
          subtotal: true,
        },
      });

      const totalItem = aggregate._sum.quantity ?? 0;
      const totalDiskon = Number(aggregate._sum.diskon ?? 0);
      const totalBayar = Number(aggregate._sum.subtotal ?? 0);

      // ==============================================
      // UPDATE TRANSAKSI
      // ==============================================

      await tx.transaction.update({
        where: {
          id: findDetail.transactionId,
        },
        data: {
          totalItem,
          totalDiskon,
          totalBayar,
        },
      });

      return true;
    });
  }

  // get count details by transaction id
  static async getCountDetailsByTransactionId(params: {
    transactionId: number;
  }): Promise<{ count: number }> {
    const { transactionId } = params;

    const result = await prisma.transactionDetail.count({
      where: {
        transactionId,
      },
    });

    return { count: result };
  }
}
