import prisma from "../libs/prisma";
import {
  ResponseBarangMasukWithDetailType,
  toResponseBarangMasukDetail,
} from "../models/barangMasuk.model";
import { CreateBarangMasukDetailType } from "../models/barangMasukDetail.model";

export class BarangMasukDetailServices {
  // add barang masuk
  static async addBarangMasuk(params: {
    req: CreateBarangMasukDetailType;
    finalStock: {
      id: number;
      stok: number;
    }[];
  }): Promise<ResponseBarangMasukWithDetailType | null> {
    const { finalStock, req } = params;

    const result = await prisma.$transaction(async (tx) => {
      const resultCreate = await tx.detailBarangMasuk.createMany({
        data: req.produks.map((item) => ({
          barangMasukId: req.barangMasukId,
          jumlahBox: item.jumlahBox,
          produkId: item.id,
        })),
      });

      if (resultCreate.count !== req.produks.length) return null;

      // update stock produk
      await Promise.all(
        finalStock.map((item) =>
          tx.produk.update({
            where: {
              id: item.id,
            },
            data: {
              stok: item.stok,
            },
          }),
        ),
      );

      return await tx.barangMasuk.findUnique({
        where: {
          id: req.barangMasukId,
        },
        select: {
          id: true,
          kodeReferensi: true,
          tanggalMasuk: true,
          keterangan: true,
          createdAt: true,
          updatedAt: true,
          detailBarangMasuks: {
            select: {
              id: true,
              jumlahBox: true,
              createdAt: true,
              updatedAt: true,
              produk: {
                select: {
                  id: true,
                  nama: true,
                  kategori: {
                    select: {
                      id: true,
                      nama: true,
                      keterangan: true,
                    },
                  },
                  img: true,
                  kode: true,
                  hargaBeli: true,
                  stok: true,
                  isiPerBox: true,
                  isActive: true,
                },
              },
            },
          },
        },
      });
    });

    // check result
    if (!result) return null;

    return toResponseBarangMasukDetail({
      ...result,
      detailBarangMasuks: result.detailBarangMasuks.map((item) => ({
        ...item,
        produk: {
          ...item.produk,
          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }
}
