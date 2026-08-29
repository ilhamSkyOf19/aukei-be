import { Prisma } from "@prisma/client";
import prisma from "../libs/prisma";
import {
  CreateStockOpnameDetailType,
  FindStockOpnameDetailType,
  ResponseStockOpnameDetailType,
  UpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";
import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  STATUS_DETAIL_STOCK_OPNAME_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";

// Sesuaikan lokasi helper dengan struktur project kamu

export class StockOpnameDetailServices {
  // ============================================================
  // ADD STOCK OPNAME DETAIL
  // ============================================================

  static async addStockOpname(params: {
    req: Array<
      Omit<CreateStockOpnameDetailType, "produkId"> & {
        produkId: number;
        stokSistem: number;
      }
    >;

    tx?: Prisma.TransactionClient;
  }): Promise<number> {
    const { req, tx } = params;

    if (!req.length) {
      return 0;
    }

    const db = tx ?? prisma;

    const result = await db.stockOpnameDetail.createMany({
      data: req.map((item) => {
        // --------------------------------------------------------
        // HITUNG SELISIH
        //
        // stokFisik - stokSistem
        // --------------------------------------------------------

        const selisih = item.stokFisik - item.stokSistem;

        // --------------------------------------------------------
        // TENTUKAN STATUS
        // --------------------------------------------------------

        const status =
          selisih === 0
            ? STATUS_DETAIL_STOCK_OPNAME_TYPE.SESUAI
            : STATUS_DETAIL_STOCK_OPNAME_TYPE.SELISIH;

        return {
          stockOpnameId: item.stockOpnameId,

          produkId: item.produkId,

          // Snapshot stok ketika opname dilakukan
          stokSistem: item.stokSistem,

          // Hasil stok fisik
          stokFisik: item.stokFisik,

          // stokFisik - stokSistem
          selisih,

          status,
        };
      }),
    });

    return result.count;
  }

  // ============================================================
  // UPDATE STOCK OPNAME DETAIL
  // ============================================================

  static async updateStockOpname(params: {
    id: number;

    req: UpdateStockOpnameDetailType;
  }): Promise<ResponseStockOpnameDetailType | null> {
    const {
      id,

      req: { produkId, stokFisik },
    } = params;

    const currentDetail = await prisma.stockOpnameDetail.findUnique({
      where: {
        id,
      },

      select: {
        stokSistem: true,

        stockOpname: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!currentDetail) {
      return null;
    }

    if (!["DRAFT", "REJECTED"].includes(currentDetail.stockOpname.status)) {
      return null;
    }

    const selisih =
      stokFisik !== undefined
        ? stokFisik - currentDetail.stokSistem
        : undefined;

    const status =
      selisih !== undefined
        ? selisih === 0
          ? STATUS_DETAIL_STOCK_OPNAME_TYPE.SESUAI
          : STATUS_DETAIL_STOCK_OPNAME_TYPE.SELISIH
        : undefined;

    const result = await prisma.stockOpnameDetail.update({
      where: {
        id,
      },

      data: {
        ...(produkId !== undefined && {
          produkId,
        }),

        ...(stokFisik !== undefined && {
          stokFisik,
        }),

        ...(selisih !== undefined && {
          selisih,
        }),

        ...(status !== undefined && {
          status,
        }),
      },

      select: {
        id: true,

        stockOpnameId: true,

        stokSistem: true,

        stokFisik: true,

        selisih: true,

        status: true,

        jenisPenyesuaian: true,

        hargaModalSatuan: true,

        totalKerugian: true,

        keteranganPenyesuaian: true,

        createdAt: true,

        updatedAt: true,

        produk: {
          select: {
            id: true,
            kode: true,
            nama: true,
          },
        },
      },
    });

    return {
      ...result,

      status: result.status as STATUS_DETAIL_STOCK_OPNAME_TYPE,

      jenisPenyesuaian:
        result.jenisPenyesuaian as JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null,

      hargaModalSatuan:
        result.hargaModalSatuan !== null
          ? Number(result.hargaModalSatuan)
          : null,

      totalKerugian: Number(result.totalKerugian),
    };
  }

  // ============================================================
  // FIND BY STOCK OPNAME AND PRODUK
  // ============================================================

  static async findByStockOpnameAndProduk(params: {
    stockOpnameId: number;

    produkId: number;
  }): Promise<FindStockOpnameDetailType | null> {
    const { stockOpnameId, produkId } = params;

    const result = await prisma.stockOpnameDetail.findUnique({
      where: {
        stockOpnameId_produkId: {
          stockOpnameId,
          produkId,
        },
      },

      select: {
        id: true,
      },
    });

    return result;
  }

  // ============================================================
  // FIND BY ID
  // ============================================================

  static async findById(
    id: number,
  ): Promise<ResponseStockOpnameDetailType | null> {
    const result = await prisma.stockOpnameDetail.findUnique({
      where: {
        id,
      },

      select: {
        id: true,

        stockOpnameId: true,

        stokSistem: true,

        stokFisik: true,

        selisih: true,

        status: true,

        jenisPenyesuaian: true,

        hargaModalSatuan: true,

        totalKerugian: true,

        keteranganPenyesuaian: true,

        createdAt: true,

        updatedAt: true,

        produk: {
          select: {
            id: true,
            kode: true,
            nama: true,
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    return {
      ...result,

      status: result.status as STATUS_DETAIL_STOCK_OPNAME_TYPE,

      jenisPenyesuaian:
        result.jenisPenyesuaian as JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null,

      hargaModalSatuan:
        result.hargaModalSatuan !== null
          ? Number(result.hargaModalSatuan)
          : null,

      totalKerugian: Number(result.totalKerugian),
    };
  }

  // ============================================================
  // DELETE BY ID
  // ============================================================

  static async deleteById(params: { id: number }): Promise<boolean> {
    const { id } = params;

    const result = await prisma.stockOpnameDetail.delete({
      where: {
        id,

        stockOpname: {
          status: {
            in: [
              STATUS_STOCK_OPNAME_TYPE.DRAFT,
              STATUS_STOCK_OPNAME_TYPE.REJECTED,
            ],
          },
        },
      },
    });

    return Boolean(result);
  }
}
