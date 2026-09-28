import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import {
  CreateBarangMasukDetailType,
  ResponseBarangMasukDetailType,
  toResponseBarangMasukDetail,
  UpdateBarangMasukDetailType,
} from "../models/barangMasukDetail.model";
import { STATUS_INVENTORI_TYPE } from "../types/constant.types";

export class BarangMasukDetailServices {
  // ============================================================
  // ADD BARANG MASUK DETAIL
  // ============================================================

  static async addBarangMasuk(params: {
    req: Array<
      Omit<CreateBarangMasukDetailType, "produkId"> & {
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

  // ============================================================
  // UPDATE BARANG MASUK DETAIL
  // ============================================================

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

    // ============================================================
    // UPDATE DATA
    // ============================================================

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

    // ============================================================
    // UPDATE DATABASE
    // ============================================================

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

    // ============================================================
    // RESPONSE
    // ============================================================

    return toResponseBarangMasukDetail({
      ...result,

      /**
       * jumlahStok adalah stok aktual.
       * Jangan hitung dari jumlahBox karena
       * jumlahBox = 0 adalah mode stok langsung.
       */
      jumlahStok: result.totalItem,

      produk: {
        ...result.produk,

        hargaBeli: result.hargaBeli,

        isiPerBox: result.isiPerBox,
      },
    });
  }

  // ============================================================
  // FIND MANY BY IDS
  // ============================================================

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

    return result.map((item) =>
      toResponseBarangMasukDetail({
        ...item,

        jumlahStok: item.jumlahBox * item.isiPerBox,

        produk: {
          ...item.produk,

          hargaBeli: item.hargaBeli,

          isiPerBox: item.isiPerBox,
        },
      }),
    );
  }

  // ============================================================
  // FIND BY ID
  // ============================================================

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

    return toResponseBarangMasukDetail({
      ...result,

      jumlahStok: result.jumlahBox * result.isiPerBox,

      produk: {
        ...result.produk,

        hargaBeli: result.hargaBeli,

        isiPerBox: result.isiPerBox,
      },
    });
  }

  // ============================================================
  // DELETE BY ID
  // ============================================================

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
