import prisma from "../libs/prisma";
import {
  CreateNotifikasiProdukType,
  ResponseNotifikasiProdukType,
  toResponseNotifikasiProdukType,
} from "../models/notifikasiProduk.model";
import { JENIS_NOTIFIKASI_PRODUK_TYPE } from "../types/constant.types";

export class NotifikasiProdukServices {
  // create
  static async create(
    req: CreateNotifikasiProdukType,
  ): Promise<ResponseNotifikasiProdukType | null> {
    const { jenisNotifikasiProduk, produkId, stok } = req;

    const result = await prisma.notifikasiProduk.create({
      data: {
        jenisNotifikasiProduk,
        produkId,
        stok,
      },
      select: {
        id: true,
        jenisNotifikasiProduk: true,
        stok: true,
        createdAt: true,
        updatedAt: true,
        produk: {
          select: {
            id: true,
            nama: true,
            kode: true,
          },
        },
      },
    });

    return toResponseNotifikasiProdukType({
      ...result,
      jenisNotifikasiProduk:
        result.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE,
      produk: result.produk,
    });
  }

  // create many
  static async createMany(req: CreateNotifikasiProdukType[]) {
    await prisma.notifikasiProduk.createMany({
      data: req,
    });
  }
}
