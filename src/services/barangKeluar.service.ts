import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  KODE_REFERENSI_PREFIX,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { generateImgUrl } from "../utils/utils";
import {
  CreateBarangKeluarType,
  PostedBarangKeluarForServiceType,
  ResponseBarangKeluarType,
  ResponseBarangKeluarWithDetailType,
  ResponseBarangKeluarWithMetaType,
  toResponseBarangKeluar,
  toResponseBarangKeluarWithDetail,
  UpdateBarangKeluarType,
} from "../models/barangKeluar.model";

export class BarangKeluarServices {
  private static select = {
    id: true,
    kodeReferensi: true,
    tanggalKeluar: true,
    keterangan: true,
    createdAt: true,
    updatedAt: true,
    status: true,
    jenisKeluar: {
      select: {
        id: true,
        nama: true,
      },
    },
  };

  // find barang keluar last
  static async findLastTodayBarangKeluar(): Promise<{
    lastNumber: number;
  } | null> {
    // call db
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.barangKeluar.findFirst({
      where: {
        kodeReferensi: {
          startsWith: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.BARANG_KELUAR}-${today}`,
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

  //   create barang keluar
  static async create(
    req: CreateBarangKeluarType,
  ): Promise<ResponseBarangKeluarType | null> {
    // call db

    // today
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.barangKeluar.create({
      data: {
        ...req,

        kodeReferensi: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.BARANG_KELUAR}-${today}-${req.kodeReferensi}`,
      },
      select: this.select,
    });

    return toResponseBarangKeluar({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
    });
  }

  //   update data barang masuk
  static async update(params: {
    id: number;
    req: UpdateBarangKeluarType;
  }): Promise<ResponseBarangKeluarType | null> {
    const { id, req } = params;

    // call db
    const result = await prisma.barangKeluar.update({
      where: {
        id,
      },
      data: {
        ...req,
      },
      select: this.select,
    });

    return toResponseBarangKeluar({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
    });
  }

  // find all
  static async findAll(
    query: PaginationType,
  ): Promise<ResponseBarangKeluarWithMetaType | null> {
    const { page = 1, limit = 10, search, sort } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.BarangKeluarWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),
    };

    const totalData = await prisma.barangKeluar.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.barangKeluar.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: this.select,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    // get count detailBarangMasuk by barangMasukId
    const getCountDetailBarangKeluar = await prisma.detailBarangKeluar.count({
      where: {
        barangKeluarId: {
          in: result.map((item) => item.id),
        },
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        status: item.status as STATUS_INVENTORI_TYPE,
        countDetailBarangKeluar: getCountDetailBarangKeluar,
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
  ): Promise<ResponseBarangKeluarWithDetailType | null> {
    // call db
    const result = await prisma.barangKeluar.findUnique({
      where: {
        id,
      },
      select: {
        ...this.select,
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

    // check result
    if (!result) return null;

    // generate img urls
    result.detailBarangKeluars.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    return toResponseBarangKeluarWithDetail({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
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

  // posted
  static async posted(
    req: PostedBarangKeluarForServiceType,
  ): Promise<ResponseBarangKeluarWithDetailType | null> {
    // get request
    const { barangKeluarId, produks } = req;

    // call transaction
    const result = await prisma.$transaction(async (tx) => {
      // update status barang masuk
      await tx.barangKeluar.update({
        where: {
          id: barangKeluarId,
        },
        data: {
          status: STATUS_INVENTORI_TYPE.POSTED,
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
              stok: {
                decrement: item.stok,
              },
            },
          }),
        ),
      );

      // find barang keluar with detail
      const findBarangKeluar = await tx.barangKeluar.findUnique({
        where: {
          id: barangKeluarId,
        },
        select: {
          ...this.select,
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

      // check result
      if (!findBarangKeluar) return null;

      return findBarangKeluar;
    });

    // check result
    if (!result) return null;

    // generate img urls
    result.detailBarangKeluars.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    return toResponseBarangKeluarWithDetail({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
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

  static async delete(id: number): Promise<boolean> {
    // call db
    const result = await prisma.barangKeluar.delete({
      where: {
        id,
      },
    });

    // check result
    if (!result) return false;

    return true;
  }
}
