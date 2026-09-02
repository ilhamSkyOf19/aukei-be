import prisma from "../libs/prisma";
import {
  CreateKeranjangForServiceType,
  ResponseKeranjangType,
  toResponseKeranjang,
  UpdateKeranjangForServiceType,
} from "../models/keranjang.model";
import { TRANSACTION_STATUS_TYPE } from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";

export class KeranjangServices {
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
            hargaModalRataRata: true,
            hargaPpn: true,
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
    kasir: {
      select: {
        id: true,
        nama: true,
        username: true,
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
    req: CreateKeranjangForServiceType;
  }): Promise<ResponseKeranjangType | null> {
    // get params
    const {
      req: {
        details,
        pelangganId,
        status,
        totalBayar,
        totalDiskon,
        totalItem,
        kasirId,
      },
    } = params;

    // call db
    const result = await prisma.transaction.create({
      data: {
        pelangganId,
        totalItem,
        totalBayar,
        totalDiskon,
        status,
        kasirId,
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
      kasir: _kasir,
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
        hargaPpn: Number(item.produk.hargaPpn),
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

    return toResponseKeranjang({
      ...result,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      kasir: _kasir,
      details: responseDetails.map((item) => ({
        id: item.id,
        diskon: item.diskon,
        hargaJual: item.hargaJual,
        produk: {
          ...item.produk,
          hargaModalRataRata: Number(item.produk.hargaModalRataRata),
          hargaPpn: item.produk.hargaPpn,
        },
        quantity: item.quantity,
        subtotal: item.subtotal,
        totalHarga: item.totalHarga,
        totalRetur: 0,
      })),
      pelanggan,
      status: result.status as TRANSACTION_STATUS_TYPE,
      totalItem: _totalItem,
    });
  }

  // update
  static async update(params: {
    id: number;
    req: UpdateKeranjangForServiceType;
  }): Promise<ResponseKeranjangType | null> {
    // get params
    const {
      id,
      req: { details, status, totalBayar, totalDiskon, totalItem },
    } = params;

    // call db
    const result = await prisma.transaction.update({
      where: {
        id,
      },
      data: {
        totalItem,
        totalBayar,
        totalDiskon,
        status,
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
        hargaModalRataRata: Number(item.produk.hargaModalRataRata),
        hargaPpn: Number(item.produk.hargaPpn),
      },
      quantity: Number(item.quantity),
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
      totalRetur: 0,
    }));

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    return toResponseKeranjang({
      ...result,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      details: responseDetails,
      pelanggan,
      status: result.status as TRANSACTION_STATUS_TYPE,
      totalItem: _totalItem,
    });
  }

  // find for keranjang by pelanggan id
  static async findForKeranjangById(params: {
    keranjangId: number;
  }): Promise<ResponseKeranjangType | null> {
    // get params
    const { keranjangId } = params;

    // call db
    const result = await prisma.transaction.findFirst({
      where: {
        id: keranjangId,
        status: TRANSACTION_STATUS_TYPE.CART,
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
        hargaModalRataRata: Number(item.produk.hargaModalRataRata),
        hargaPpn: Number(item.produk.hargaPpn),
      },
      quantity: Number(item.quantity),
      harga: Number(item.hargaJual),
      hargaJual: Number(item.hargaJual),
      totalHarga: Number(item.totalHarga),
      diskon: Number(item.diskon),
      subtotal: Number(item.subtotal),
      totalRetur: 0,
    }));

    const pelanggan = {
      ..._pelanggan,
      noWa: _pelanggan.noWa,
    };

    return toResponseKeranjang({
      ...result,
      totalDiskon: Number(_totalDiskon),
      totalBayar: Number(_totalBayar),
      details: responseDetails,
      pelanggan,
      status: result.status as TRANSACTION_STATUS_TYPE,
      totalItem: _totalItem,
    });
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

  // find by id
  static async checkById(id: number): Promise<boolean> {
    // call db
    const result = await prisma.transaction.count({
      where: {
        id,
        status: TRANSACTION_STATUS_TYPE.CART,
      },
    });

    return result > 0;
  }

  // delete by id and pelanggan id
  static async deleteByIdAndPelangganId(params: {
    id: number;
    pelangganId: number;
  }): Promise<boolean> {
    // get params
    const { id, pelangganId } = params;

    // call api
    const result = await prisma.transaction.delete({
      where: {
        id,
        pelangganId,
        status: TRANSACTION_STATUS_TYPE.CART,
      },
    });

    return result ? true : false;
  }

  // delete produk in keranjang by produk id and keranjang id and pelanggan id
  static async deleteProdukInKeranjang(params: {
    id: number;
  }): Promise<boolean> {
    // get params
    const { id } = params;

    // call api
    const result = await prisma.transactionDetail.delete({
      where: {
        id,
      },
    });

    return result ? true : false;
  }
}
