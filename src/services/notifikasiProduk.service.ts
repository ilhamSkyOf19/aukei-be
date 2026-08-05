import { Prisma } from "../../generated/prisma/client";
import {
  generateJenisNotifikasiProduk,
  PRIORITY_NOTIFIKASI_PRODUK,
} from "../helpers/helpers";
import prisma from "../libs/prisma";
import {
  PushNotifikasiProdukType,
  ResponseNotifikasiProdukWithMetaType,
} from "../models/notifikasiProduk.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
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

  // push notifikasi no raw
  static async pushNotifikasiAfterCheck(
    req: (PushNotifikasiProdukType & {
      jenisNotifikasiProduk: JENIS_NOTIFIKASI_PRODUK_TYPE;
    })[],
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      if (req.length) {
        await Promise.all(
          req.map((item) =>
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

  // push notifikasi raw
  static async pushNotifikasiRaw(
    req: PushNotifikasiProdukType[],
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const produkIdForDelete: number[] = [];

    const dataUpsert: {
      produkId: number;
      jenisNotifikasiProduk: JENIS_NOTIFIKASI_PRODUK_TYPE;
    }[] = [];

    const existingNotifications = await (
      tx ?? prisma
    ).notifikasiProduk.findMany({
      where: {
        produkId: {
          in: req.map((item) => item.produkId),
        },
      },
      select: {
        produkId: true,
        jenisNotifikasiProduk: true,
      },
    });

    const existingMap = new Map(
      existingNotifications.map((item) => [item.produkId, item]),
    );

    for (const item of req) {
      const jenisNotifikasiProduk = generateJenisNotifikasiProduk({
        stokCurrent: item.stokCurrent,
        stokMinimum: item.stokMinimum,
      });

      if (!jenisNotifikasiProduk) {
        produkIdForDelete.push(item.produkId);
        continue;
      }

      const existing = existingMap.get(item.produkId);

      // Jika sudah ada dan statusnya sama, skip
      if (
        existing &&
        existing.jenisNotifikasiProduk === jenisNotifikasiProduk
      ) {
        console.log("masuk");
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
  static async findAll(
    query: PaginationType,
  ): Promise<ResponseNotifikasiProdukWithMetaType | null> {
    // get query
    const { limit = 8, page = 1, search, sort } = query;

    // current page
    const currentPage = page < 1 ? 1 : page;

    // conditional
    const conditional: Prisma.NotifikasiProdukWhereInput = {
      ...(search && {
        OR: [
          {
            produk: {
              nama: {
                contains: search,
              },
            },
          },
          {
            produk: {
              kode: {
                contains: search,
              },
            },
          },
          {
            produk: {
              kategori: {
                nama: {
                  contains: search,
                },
              },
            },
          },
        ],
      }),
    };

    // total data
    const totalData = await prisma.notifikasiProduk.count({
      where: conditional,
    });

    // total page
    const totalPage = Math.ceil(totalData / limit);

    // result
    const result = await prisma.notifikasiProduk.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        updatedAt: sort ? (sort as SORT_ORDER) : "desc",
      },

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
            stok: true,

            kategori: {
              select: {
                id: true,
                nama: true,
                keterangan: true,
              },
            },
          },
        },
      },
    });

    // generate image url
    result.forEach((item) => {
      item.produk.img = generateImgUrl({
        filename: item.produk.img,
        folderPath: "produk",
      });
    });

    // sort by notification priority
    const data = result
      .sort(
        (a, b) =>
          PRIORITY_NOTIFIKASI_PRODUK[
            a.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE
          ] -
          PRIORITY_NOTIFIKASI_PRODUK[
            b.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE
          ],
      )
      .map((item) => ({
        ...item,
        produk: {
          ...item.produk,
          kategori: item.produk.kategori,
        },
        jenisNotifikasiProduk:
          item.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE,
      }));

    // return
    return {
      data,
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }
}
