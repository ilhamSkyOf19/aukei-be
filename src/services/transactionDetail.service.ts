import prisma from "../libs/prisma";
import {
  ResponseTransactionDetailType,
  toResponseTransactionDetail,
  UpdateHargaAndDiskonForServiceType,
} from "../models/transactionDetail.model";
import {
  RETURN_STATUS,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";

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
    req: UpdateHargaAndDiskonForServiceType,
  ): Promise<ResponseTransactionDetailType | null> {
    const {
      laba,
      totalHarga,
      transactionDetailId,
      diskon,
      hargaJual,
      subtotal,
    } = req;

    // update
    const result = await prisma.transactionDetail.update({
      where: {
        id: transactionDetailId,
        transaction: {
          status: TRANSACTION_STATUS_TYPE.BOOKING,
        },
      },
      data: {
        laba,
        totalHarga,
        diskon,
        hargaJual,
        subtotal,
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

    return toResponseTransactionDetail({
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
    });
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

    return result.map((item) =>
      toResponseTransactionDetail({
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
      }),
    );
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
}
