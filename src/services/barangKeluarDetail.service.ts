import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";

import {
  RequestCreateBarangKeluarDetailType,
  ResponseBarangKeluarDetailType,
  RequestUpdateBarangKeluarDetailType,
  ResponseBarangKeluarDetailWithMetaType,
} from "../models/barangKeluarDetail.model";
import { PaginationType } from "../models/pagination.model";

import { STATUS_INVENTORI_TYPE } from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";

export class BarangKeluarDetailServices {
  // SELECT
  private static select = {
    id: true,
    jumlahStok: true,
    barangKeluarId: true,
    createdAt: true,
    updatedAt: true,
    hargaModalSatuan: true,

    produk: {
      select: {
        id: true,
        nama: true,
        kode: true,
        stok: true,
        isActive: true,
        isiPerBox: true,
        hargaModalRataRata: true,
        stokMinimum: true,

        kategori: {
          select: {
            id: true,
            nama: true,
            keterangan: true,
          },
        },

        img: true,
      },
    },
  };

  static mapDetailResponse<
    T extends {
      id: number;
      jumlahStok: number;
      createdAt: Date;
      updatedAt: Date;
      hargaModalSatuan: unknown;
      produk: {
        id: number;
        nama: string;
        img: string;
        kode?: string | null;
        stok: number;
        stokMinimum: number;
        isiPerBox: number;
        isActive: boolean;
        hargaModalRataRata: unknown;
        kategori: {
          id: number;
          nama: string;
          keterangan: string | null;
        };
      };
    },
  >(items: T[]) {
    return items.map((item) => ({
      ...item,

      hargaModalSatuan: Number(item.hargaModalSatuan),

      stokMinimum: item.produk.stokMinimum,

      produk: {
        ...item.produk,

        hargaModalRataRata: Number(item.produk.hargaModalRataRata),

        ...(item.produk.img
          ? {
              img: generateImgUrl({
                filename: item.produk.img,
                folderPath: "produk",
              }),
            }
          : {}),
      },
    }));
  }

  // FORMAT RESPONSE
  private static toResponse(
    data: Prisma.DetailBarangKeluarGetPayload<{
      select: typeof BarangKeluarDetailServices.select;
    }>,
  ): ResponseBarangKeluarDetailType {
    return {
      ...data,
      hargaModalSatuan: Number(data.hargaModalSatuan),
      produk: {
        ...data.produk,
        hargaModalRataRata: Number(data.produk.hargaModalRataRata),
      },
    };
  }

  // ADD BARANG KELUAR
  static async addBarangKeluar(params: {
    req: RequestCreateBarangKeluarDetailType & { hargaModal: number };
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const { barangKeluarId, produkId, jumlahStok, hargaModal } = params.req;

    if (jumlahStok <= 0) {
      throw new Error("Jumlah stok harus lebih dari 0");
    }

    const db = params.tx ?? prisma;

    const result = await db.detailBarangKeluar.create({
      data: {
        barangKeluarId,
        produkId,
        jumlahStok,
        hargaModalSatuan: hargaModal,
      },
      select: this.select,
    });

    return this.toResponse(result);
  }

  // ADD MANY BARANG KELUAR
  static async addManyBarangKeluar(params: {
    req: RequestCreateBarangKeluarDetailType[];
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType[]> {
    const { req, tx } = params;

    if (!req.length) {
      return [];
    }

    const db = tx ?? prisma;

    const response: ResponseBarangKeluarDetailType[] = [];

    for (const item of req) {
      if (item.jumlahStok <= 0) {
        throw new Error("Jumlah stok harus lebih dari 0");
      }

      const result = await db.detailBarangKeluar.create({
        data: {
          barangKeluarId: item.barangKeluarId,
          produkId: item.produkId,
          jumlahStok: item.jumlahStok,
          hargaModalSatuan: 0,
        },
        select: this.select,
      });

      response.push(this.toResponse(result));
    }

    return response;
  }

  // GET STATUS BY ID
  static async getStatusById(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<STATUS_INVENTORI_TYPE | null> {
    const result = await (tx ?? prisma).barangKeluar.findUnique({
      where: {
        id,
      },
      select: {
        status: true,
      },
    });

    if (!result) {
      return null;
    }

    return result.status as STATUS_INVENTORI_TYPE;
  }

  // UPDATE BARANG KELUAR DETAIL
  static async updateBarangKeluar(params: {
    id: number;
    req: RequestUpdateBarangKeluarDetailType & {
      hargaModalRataRata?: number;
    };
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const { id, req } = params;

    if (req.jumlahStok !== undefined && req.jumlahStok <= 0) {
      throw new Error("Jumlah stok harus lebih dari 0");
    }

    const { produkId, jumlahStok, hargaModalRataRata } = req;

    const result = await prisma.detailBarangKeluar.update({
      where: {
        id,
        barangKeluar: {
          status: {
            in: [STATUS_INVENTORI_TYPE.DRAFT, STATUS_INVENTORI_TYPE.REJECTED],
          },
        },
      },
      data: {
        ...(produkId !== undefined && {
          produkId,
          hargaModalSatuan: hargaModalRataRata,
        }),

        ...(jumlahStok !== undefined && {
          jumlahStok,
        }),
      },
      select: this.select,
    });

    if (!result) {
      return null;
    }

    return this.toResponse(result);
  }

  // UPDATE HPP SAAT POSTED
  static async updateHargaModalSatuan(params: {
    id: number;
    hargaModalSatuan: number;
    tx: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarDetailType | null> {
    const { id, hargaModalSatuan, tx } = params;

    const result = await tx.detailBarangKeluar.update({
      where: {
        id,
      },
      data: {
        hargaModalSatuan,
      },
      select: this.select,
    });

    if (!result) {
      return null;
    }

    return this.toResponse(result);
  }

  // FIND BY ID
  static async findById(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarDetailType | null> {
    const result = await (tx ?? prisma).detailBarangKeluar.findUnique({
      where: {
        id,
      },
      select: this.select,
    });

    if (!result) {
      return null;
    }

    return this.toResponse(result);
  }

  // FIND MANY BY IDS
  static async findManyByIds(
    ids: number[],
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarDetailType[] | null> {
    if (!ids.length) {
      return [];
    }

    const result = await (tx ?? prisma).detailBarangKeluar.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: this.select,
    });

    if (!result) {
      return null;
    }

    return result.map((item) => this.toResponse(item));
  }

  // FIND BY BARANG KELUAR
  static async findByBarangKeluarId(
    barangKeluarId: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarDetailType[]> {
    const result = await (tx ?? prisma).detailBarangKeluar.findMany({
      where: {
        barangKeluarId,
      },
      select: this.select,
      orderBy: {
        id: "asc",
      },
    });

    return result.map((item) => this.toResponse(item));
  }

  static async findByBarangKeluarIdWithMeta(params: {
    barangKeluarId: number;
    tx?: Prisma.TransactionClient;
    query: PaginationType;
  }): Promise<ResponseBarangKeluarDetailWithMetaType | null> {
    const {
      barangKeluarId,
      query: { limit = 8, page = 1, sort, search },
      tx,
    } = params;

    const db = tx ?? prisma;

    const currentPage = page;
    const currentLimit = limit;
    const skip = (currentPage - 1) * currentLimit;

    const sortDirection = sort === "desc" ? "DESC" : "ASC";

    const conditional: Prisma.DetailBarangKeluarWhereInput = {
      barangKeluarId,
    };

    const [totalData, orderedIds] = await Promise.all([
      db.detailBarangKeluar.count({
        where: conditional,
      }),

      db.$queryRaw<{ id: number }[]>`
              SELECT dbk.id
              FROM detail_barang_keluar AS dbk
              INNER JOIN produk AS p
              ON p.id = dbk.produkId
              WHERE dbk.barangKeluarId = ${barangKeluarId}
              ${search ? Prisma.sql`AND p.nama LIKE ${`%${search}%`}` : Prisma.empty}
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
                dbk.id ASC
                LIMIT ${currentLimit}
                OFFSET ${skip}
              `,
    ]);
    const totalPage = Math.ceil(totalData / currentLimit);

    if (orderedIds.length === 0) {
      return {
        detailBarangKeluars: [],
        meta: {
          totalData,
          totalPage,
          currentPage,
          limit: currentLimit,
        },
      };
    }

    const result = await db.detailBarangKeluar.findMany({
      where: {
        ...conditional,
        id: {
          in: orderedIds.map((item) => item.id),
        },
      },
      select: this.select,
    });
    if (!result) {
      return null;
    }

    const resultMap = new Map(result.map((item) => [item.id, item]));

    const resultSorted = orderedIds
      .map((item) => resultMap.get(item.id))
      .filter((item) => item !== undefined);

    return {
      detailBarangKeluars: this.mapDetailResponse(resultSorted),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit: currentLimit,
      },
    };
  }

  // DELETE BY ID
  static async deleteById(params: {
    id: number;
    tx?: Prisma.TransactionClient;
  }): Promise<boolean> {
    const { id, tx } = params;

    const db = tx ?? prisma;

    const result = await db.detailBarangKeluar.delete({
      where: {
        id,
      },
    });

    return Boolean(result);
  }
}
