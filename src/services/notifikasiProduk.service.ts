import {
  generateJenisNotifikasiProduk,
  PRIORITY_NOTIFIKASI_PRODUK,
} from "../helpers/helpers";
import prisma from "../libs/prisma";
import {
  PushNotifikasiProdukType,
  ResponseNotifikasiProdukType,
  toResponseNotifikasiProdukType,
} from "../models/notifikasiProduk.model";
import { JENIS_NOTIFIKASI_PRODUK_TYPE } from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";

export class NotifikasiProdukServices {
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

  static async pushNotifikasi(req: PushNotifikasiProdukType[]): Promise<void> {
    const produkIdForDelete: number[] = [];

    const dataUpsert: {
      produkId: number;
      jenisNotifikasiProduk: JENIS_NOTIFIKASI_PRODUK_TYPE;
    }[] = [];

    console.log(produkIdForDelete);
    console.log(JSON.stringify(dataUpsert, null, 2));
    console.log("req", JSON.stringify(req, null, 2));

    for (const item of req) {
      const jenisNotifikasiProduk = generateJenisNotifikasiProduk({
        stokCurrent: item.stokCurrent,
        stokMinimum: item.stokMinimum,
      });

      if (!jenisNotifikasiProduk) {
        produkIdForDelete.push(item.produkId);
        continue;
      }

      dataUpsert.push({
        produkId: item.produkId,
        jenisNotifikasiProduk,
      });
    }

    await prisma.$transaction(async (tx) => {
      if (produkIdForDelete.length) {
        await tx.notifikasiProduk.deleteMany({
          where: {
            produkId: {
              in: produkIdForDelete,
            },
          },
        });
      }

      if (dataUpsert.length) {
        await Promise.all(
          dataUpsert.map((item) =>
            tx.notifikasiProduk.upsert({
              where: {
                produkId: item.produkId,
              },
              create: {
                produkId: item.produkId,
                jenisNotifikasiProduk: item.jenisNotifikasiProduk,
              },
              update: {
                jenisNotifikasiProduk: item.jenisNotifikasiProduk,
              },
            }),
          ),
        );
      }
    });
  }

  // find all
  static async findAll(): Promise<ResponseNotifikasiProdukType[] | null> {
    const result = await prisma.notifikasiProduk.findMany({
      select: {
        id: true,
        jenisNotifikasiProduk: true,
        createdAt: true,
        updatedAt: true,
        produk: {
          select: {
            id: true,
            nama: true,
            kode: true,
            img: true,
          },
        },
      },
    });

    // generate img url
    result.forEach((item) => {
      item.produk.img = generateImgUrl({
        filename: item.produk.img,
        folderPath: "produk",
      });
    });

    return result
      .sort(
        (a, b) =>
          PRIORITY_NOTIFIKASI_PRODUK[
            a.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE
          ] -
          PRIORITY_NOTIFIKASI_PRODUK[
            b.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE
          ],
      )
      .map((item) =>
        toResponseNotifikasiProdukType({
          ...item,
          jenisNotifikasiProduk:
            item.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE,
        }),
      );
  }
}
