import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";

import {
  RequestCreateBarangMasukDetailType,
  ResponseBarangMasukDaftarProdukWithMetaType,
  ResponseBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { PaginationType } from "../models/pagination.model";

import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";

export class BarangMasukDetailServices {
  static async findByBarangMasukId(params: {
    id: number;
    tx?: Prisma.TransactionClient;
    query: PaginationType;
  }): Promise<ResponseBarangMasukDaftarProdukWithMetaType | null> {
    const {
      id,
      query: { limit = 8, page = 1, sort, search },
      tx,
    } = params;

    const db = tx ?? prisma;

    const currentPage = page;
    const currentLimit = limit;
    const skip = (currentPage - 1) * currentLimit;

    const conditional: Prisma.DetailBarangMasukWhereInput = {
      barangMasukId: id,
    };

    const sortDirection = sort === "desc" ? "DESC" : "ASC";

    const [totalData, orderedIds] = await Promise.all([
      db.detailBarangMasuk.count({
        where: conditional,
      }),

      db.$queryRaw<{ id: number }[]>`
              SELECT dbm.id
              FROM detail_barang_masuk AS dbm
              INNER JOIN produk AS p
              ON p.id = dbm.produkId
              WHERE dbm.barangMasukId = ${id}
                 ${
                   search
                     ? Prisma.sql`AND p.nama LIKE ${`%${search}%`}`
                     : Prisma.empty
                 }
              ORDER BY
              REGEXP_REPLACE(p.nama, '[0-9]+', '')
              ${Prisma.raw(sortDirection)},
              CAST(
                COALESCE(
                  REGEXP_SUBSTR(p.nama, '[^0-9]+'),
                  '0'
                ) AS UNSIGNED
              ) ${Prisma.raw(sortDirection)},
              p.nama ${Prisma.raw(sortDirection)},
              dbm.id ASC
              LIMIT ${currentLimit}
              OFFSET ${skip}
              `,
    ]);

    const totalPage = Math.ceil(totalData / currentLimit);

    if (orderedIds.length === 0) {
      return {
        detailBarangMasuks: [],
        meta: {
          totalData,
          totalPage,
          currentPage,
          limit: currentLimit,
        },
      };
    }

    const result = await db.detailBarangMasuk.findMany({
      where: {
        ...conditional,
        id: {
          in: orderedIds.map((item) => item.id),
        },
      },
      select: {
        id: true,
        jumlahBox: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
        isiPerBox: true,
        totalItem: true,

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
            isActive: true,
            stok: true,
          },
        },
      },
    });

    const resultMap = new Map(result.map((item) => [item.id, item]));

    const resultSorted = orderedIds
      .map((item) => resultMap.get(item.id))
      .filter((item) => item !== undefined);

    return {
      detailBarangMasuks: resultSorted.map((item) => ({
        ...item,

        jumlahStok: item.totalItem,

        produk: {
          ...item.produk,

          img: generateImgUrl({
            filename: item.produk.img,
            folderPath: "produk",
          }),

          kode:
            item.produk.kode && item.produk.kode !== "undefined"
              ? item.produk.kode
              : "-",

          hargaBeli: item.hargaBeli,

          isiPerBox: item.isiPerBox,

          kategori: {
            ...item.produk.kategori,
          },
        },
      })),

      meta: {
        currentPage,
        limit,
        totalData,
        totalPage,
      },
    };
  }

  // ADD BARANG MASUK DETAIL
  static async addBarangMasuk(params: {
    req: Array<
      Omit<RequestCreateBarangMasukDetailType, "produkId"> & {
        produkId: number;
        hargaBeli: number;
        isiPerBox: number;
        hargaBeliSebelumnya: number;
      }
    >;
    tx?: Prisma.TransactionClient;
  }): Promise<number> {
    const { req, tx } = params;

    if (!req.length) {
      return 0;
    }

    const db = tx ?? prisma;

    const result = await db.detailBarangMasuk.createMany({
      data: req.map((item) => ({
        barangMasukId: item.barangMasukId,
        produkId: item.produkId,
        jumlahBox: item.jumlahBox,
        hargaBeli: item.hargaBeli,
        isiPerBox: item.isiPerBox,
        hargaBeliSebelumnya: item.hargaBeliSebelumnya,
        totalItem: item.jumlahStok
          ? item.jumlahStok
          : item.jumlahBox
            ? item.jumlahBox * item.isiPerBox
            : 0,
      })),
    });

    return result.count;
  }

  // UPDATE BARANG MASUK DETAIL
  static async updateBarangMasuk(params: {
    id: number;
    req: {
      jumlahBox?: number;
      totalItem?: number;
      produkId?: number;
      hargaBeli?: number;
      isiPerBox?: number;
      hargaBeliSebelumnya?: number;
    };
  }): Promise<ResponseBarangMasukDetailType | null> {
    const {
      id,
      req: {
        jumlahBox,
        totalItem,
        produkId,
        hargaBeli,
        isiPerBox,
        hargaBeliSebelumnya,
      },
    } = params;

    // UPDATE DATA
    const data: Prisma.DetailBarangMasukUncheckedUpdateInput = {
      ...(produkId !== undefined && {
        produkId,
      }),

      ...(jumlahBox !== undefined && {
        jumlahBox,
      }),

      ...(totalItem !== undefined && {
        totalItem,
      }),

      ...(hargaBeli !== undefined && {
        hargaBeli,
      }),

      ...(isiPerBox !== undefined && {
        isiPerBox,
      }),

      ...(hargaBeliSebelumnya !== undefined && {
        hargaBeliSebelumnya,
      }),
    };

    // UPDATE DATABASE
    const result = await prisma.detailBarangMasuk.update({
      where: {
        id,
        barangMasuk: {
          status: {
            in: [STATUS_INVENTORI_TYPE.DRAFT, STATUS_INVENTORI_TYPE.REJECTED],
          },
        },
      },
      data,
      select: {
        id: true,
        jumlahBox: true,
        totalItem: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
        isiPerBox: true,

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
            isActive: true,
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    // RESPONSE
    return {
      ...result,
      jumlahStok: result.totalItem,
      produk: {
        ...result.produk,
        hargaBeli: result.hargaBeli,
        isiPerBox: result.isiPerBox,
      },
    };
  }

  // FIND MANY BY IDS
  static async findManyByIds(
    ids: number[],
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukDetailType[] | null> {
    if (!ids.length) {
      return [];
    }

    const result = await (tx ?? prisma).detailBarangMasuk.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
        isiPerBox: true,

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
            isActive: true,
            stok: true,
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    return result.map((item) => ({
      ...item,
      jumlahStok: item.jumlahBox * item.isiPerBox,
      produk: {
        ...item.produk,
        hargaBeli: item.hargaBeli,
        isiPerBox: item.isiPerBox,
      },
    }));
  }

  // FIND BY ID
  static async findById(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukDetailType | null> {
    const result = await (tx ?? prisma).detailBarangMasuk.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        jumlahBox: true,
        barangMasukId: true,
        createdAt: true,
        updatedAt: true,
        hargaBeli: true,
        isiPerBox: true,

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
            isActive: true,
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    return {
      ...result,
      jumlahStok: result.jumlahBox * result.isiPerBox,
      produk: {
        ...result.produk,
        hargaBeli: result.hargaBeli,
        isiPerBox: result.isiPerBox,
      },
    };
  }

  // DELETE BY ID
  static async deleteById(params: { id: number }): Promise<boolean> {
    const { id } = params;

    const result = await prisma.detailBarangMasuk.delete({
      where: {
        id,
      },
    });

    return Boolean(result);
  }
}
