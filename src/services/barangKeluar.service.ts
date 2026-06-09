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
  CreateBarangKeluarForServiceType,
  PostedBarangKeluarForServiceType,
  ResponseBarangKeluarType,
  ResponseBarangKeluarWithDetailType,
  ResponseBarangKeluarWithMetaType,
  toResponseBarangKeluar,
  toResponseBarangKeluarWithDetail,
  UpdateBarangKeluarForServiceType,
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
    totalNilai: true,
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
    req: CreateBarangKeluarForServiceType,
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
      totalNilai: result.totalNilai.toString(),
    });
  }

  //   update data barang keluar
  static async update(params: {
    id: number;
    req: UpdateBarangKeluarForServiceType;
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
      totalNilai: result.totalNilai.toString(),
    });
  }

  // find all
  static async findAll(
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
    },
  ): Promise<ResponseBarangKeluarWithMetaType | null> {
    const { page = 1, limit = 10, search, sort, endDate, startDate } = query;

    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    const conditional: Prisma.BarangKeluarWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDateTime || endDateTime) && {
        tanggalKeluar: {
          ...(startDateTime && {
            gte: startDateTime,
          }),
          ...(endDateTime && {
            lte: endDateTime,
          }),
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

      select: {
        ...this.select,
        detailBarangKeluars: {
          select: {
            id: true,
          },
        },
      },

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        status: item.status as STATUS_INVENTORI_TYPE,
        countDetailBarangKeluar: item.detailBarangKeluars.length,
        totalNilai: item.totalNilai.toString(),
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
            hargaModalSatuan: true,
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
      totalNilai: result.totalNilai.toString(),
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

  // find by many id
  static async findManyByIds(
    ids: number[],
  ): Promise<ResponseBarangKeluarType[] | null> {
    const result = await prisma.barangKeluar.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: this.select,
    });

    if (!result) return null;

    return result.map((item) =>
      toResponseBarangKeluar({
        ...item,
        totalNilai: item.totalNilai.toString(),
        status: item.status as STATUS_INVENTORI_TYPE,
      }),
    );
  }

  // posted
  static async posted(
    req: PostedBarangKeluarForServiceType,
  ): Promise<ResponseBarangKeluarWithDetailType | null> {
    // get request
    const { barangKeluarId, produks, status } = req;

    // call transaction
    const result = await prisma.$transaction(async (tx) => {
      // update status barang keluar
      await tx.barangKeluar.update({
        where: {
          id: barangKeluarId,
        },
        data: {
          status,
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
                ...(status === STATUS_INVENTORI_TYPE.DRAFT
                  ? { increment: item.stok }
                  : { decrement: item.stok }),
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
              hargaModalSatuan: true,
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
                  stok: true,
                  stokMinimum: true,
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
      totalNilai: result.totalNilai.toString(),
      detailBarangKeluars: result.detailBarangKeluars.map((item) => ({
        ...item,
        stokMinimum: item.produk.stokMinimum,
        produk: {
          ...item.produk,
          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  // increment total nilai
  static async incrementTotalNilai(params: {
    id: number;
    totalNilai: number;
  }): Promise<ResponseBarangKeluarType | null> {
    const { id, totalNilai } = params;
    const result = await prisma.barangKeluar.update({
      where: {
        id,
      },
      data: {
        totalNilai: {
          increment: totalNilai,
        },
      },
      select: this.select,
    });

    if (!result) return null;

    return toResponseBarangKeluar({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: result.totalNilai.toString(),
    });
  }

  // decrement total nilai
  static async decrementTotalNilai(params: {
    id: number;
    totalNilai: number;
  }): Promise<ResponseBarangKeluarType | null> {
    const { id, totalNilai } = params;
    const result = await prisma.$transaction(async (tx) => {
      // find
      const findBarangKeluar = await tx.barangKeluar.findUnique({
        where: {
          id,
        },
        select: {
          totalNilai: true,
        },
      });

      if (!findBarangKeluar) throw new Error("Barang keluar tidak ditemukan");

      // decrement if total nilai === 0
      const result = await tx.barangKeluar.update({
        where: {
          id,
        },
        data: {
          totalNilai: {
            decrement: totalNilai,
          },
        },
        select: this.select,
      });
      return result;
    });

    if (!result) return null;

    return toResponseBarangKeluar({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: result.totalNilai.toString(),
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

  static async deleteMany(ids: number[]): Promise<boolean> {
    // call db
    const result = await prisma.barangKeluar.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    });

    // check result
    if (!result) return false;

    return true;
  }
}
