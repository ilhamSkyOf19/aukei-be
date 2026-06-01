import prisma from "../libs/prisma";
import {
  ResponseBarangKeluarWithDetailType,
  toResponseBarangKeluarDetail,
} from "../models/barangKeluar.model";
import { CreateBarangKeluarDetailType } from "../models/barangKeluarDetail.model";

export class BarangKeluarDetailServices {
  // add barang keluar
  static async addBarangKeluar(params: {
    req: CreateBarangKeluarDetailType;
  }): Promise<ResponseBarangKeluarWithDetailType | null> {
    const { req } = params;

    const result = await prisma.$transaction(async (tx) => {
      const resultCreate = await tx.detailBarangKeluar.createMany({
        data: req.produks.map((item) => ({
          barangKeluarId: req.barangKeluarId,
          jumlahStok: item.jumlahStok,
          produkId: item.id,
        })),
      });

      if (resultCreate.count !== req.produks.length) return null;

      // update stock produk
      await Promise.all(
        req.produks.map((item) =>
          tx.produk.update({
            where: {
              id: item.id,
            },
            data: {
              stok: {
                decrement: item.jumlahStok,
              },
            },
          }),
        ),
      );

      return await tx.barangKeluar.findUnique({
        where: {
          id: req.barangKeluarId,
        },
        select: {
          id: true,
          kodeReferensi: true,
          tanggalKeluar: true,
          keterangan: true,
          createdAt: true,
          updatedAt: true,
          jenisKeluar: {
            select: {
              id: true,
              nama: true,
            },
          },
          detailBarangKeluars: {
            select: {
              id: true,
              jumlahStok: true,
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

    return toResponseBarangKeluarDetail({
      ...result,
      detailBarangKeluars: result.detailBarangKeluars.map((item) => ({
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
