import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  KODE_REFERENSI_PREFIX,
  STATUS_BARANG_MASUK_TYPE,
} from "../types/constant.types";
import {
  CreateBarangMasukType,
  ResponseBarangMasukWithDetailType,
  ResponseBarangMasukType,
  ResponseBarangMasukWithMetaType,
  toResponseBarangMasuk,
  UpdateBarangMasukType,
  toResponseBarangMasukWithDetail,
  PostedForServiceType,
} from "../models/barangMasuk.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { generateImgUrl } from "../utils/utils";
import { Response } from "express";

export class BarangMasukServices {
  private static select = {
    id: true,
    kodeReferensi: true,
    tanggalMasuk: true,
    keterangan: true,
    createdAt: true,
    status: true,
    updatedAt: true,
  };

  // find barang masuk last
  static async findLastTodayBarangMasuk(): Promise<{
    lastNumber: number;
  } | null> {
    // call db
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.barangMasuk.findFirst({
      where: {
        kodeReferensi: {
          startsWith: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.BARANG_MASUK}-${today}`,
        },
      },
      orderBy: {
        id: "desc",
      },
      select: {
        kodeReferensi: true,
      },
    });

    if (!result)
      return {
        lastNumber: 0,
      };

    const lastKodeReferensi = result.kodeReferensi;
    const getLasNumber = lastKodeReferensi.split("-").pop();

    return {
      lastNumber: Number(getLasNumber),
    };
  }

  // get status by id
  static async getStatusById(
    id: number,
  ): Promise<STATUS_BARANG_MASUK_TYPE | null> {
    const result = await prisma.barangMasuk.findUnique({
      where: {
        id,
      },
      select: {
        status: true,
      },
    });

    if (!result) return null;

    return result.status as STATUS_BARANG_MASUK_TYPE;
  }

  //   create barang masuk
  static async create(
    req: CreateBarangMasukType,
  ): Promise<ResponseBarangMasukType | null> {
    // call db

    // today
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.barangMasuk.create({
      data: {
        ...req,
        kodeReferensi: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.BARANG_MASUK}-${today}-${req.kodeReferensi}`,
      },
      select: this.select,
    });

    return toResponseBarangMasuk({
      ...result,
      status: result.status as STATUS_BARANG_MASUK_TYPE,
    });
  }

  //   update data barang masuk
  static async update(params: {
    id: number;
    req: UpdateBarangMasukType;
  }): Promise<ResponseBarangMasukType | null> {
    const { id, req } = params;

    // call db
    const result = await prisma.barangMasuk.update({
      where: {
        id,
      },
      data: {
        ...req,
      },
      select: this.select,
    });

    return toResponseBarangMasuk({
      ...result,
      status: result.status as STATUS_BARANG_MASUK_TYPE,
    });
  }

  // find all
  static async findAll(
    query: PaginationType,
  ): Promise<ResponseBarangMasukWithMetaType | null> {
    const { page = 1, limit = 10, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.BarangMasukWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),
    };

    const totalData = await prisma.barangMasuk.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.barangMasuk.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: this.select,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    // get count detailBarangMasuk by barangMasukId
    const getCountDetailBarangMasuk = await prisma.detailBarangMasuk.count({
      where: {
        barangMasukId: {
          in: result.map((item) => item.id),
        },
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        countDetailBarangMasuk: getCountDetailBarangMasuk,
        status: item.status as STATUS_BARANG_MASUK_TYPE,
      })),
      meta: {
        totalData,
        currentPage,
        totalPage,
        limit,
      },
    };
  }

  // find by id
  static async findDetail(
    id: number,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    // call db
    const result = await prisma.barangMasuk.findUnique({
      where: {
        id,
      },
      select: {
        ...this.select,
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

    // check result
    if (!result) return null;

    // generate img urls
    result.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    return toResponseBarangMasukWithDetail({
      ...result,
      status: result.status as STATUS_BARANG_MASUK_TYPE,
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

  // posted
  static async posted(
    req: PostedForServiceType,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    // get request
    const { barangMasukId, produks } = req;

    // call transaction
    const result = await prisma.$transaction(async (tx) => {
      // update status barang masuk
      await tx.barangMasuk.update({
        where: {
          id: barangMasukId,
        },
        data: {
          status: STATUS_BARANG_MASUK_TYPE.POSTED,
        },
      });

      // update stok produk
      await Promise.all(
        produks.map((item) =>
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

      // find barang masuk with detail
      const findBarangMasuk = await tx.barangMasuk.findUnique({
        where: {
          id: barangMasukId,
        },
        select: {
          ...this.select,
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

      // check result
      if (!findBarangMasuk) return null;

      return findBarangMasuk;
    });

    // check result
    if (!result) return null;

    // generate img urls
    result.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    return toResponseBarangMasukWithDetail({
      ...result,
      status: result.status as STATUS_BARANG_MASUK_TYPE,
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

  // delete barang masuk
  static async delete(id: number): Promise<boolean> {
    // call db
    const result = await prisma.barangMasuk.delete({
      where: {
        id,
      },
    });

    // check result
    if (!result) return false;

    return true;
  }
}
