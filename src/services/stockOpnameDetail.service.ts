import prisma from "../libs/prisma";
import { Prisma } from "../../generated/prisma/client";
import {
  CreateStockOpnameDetailItemType,
  FindStockOpnameDetailType,
  ResponseStockOpnameDetailType,
  UpdateStockOpnameDetailType,
} from "../models/stokOpnameDetail.model";
import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  STATUS_DETAIL_STOCK_OPNAME_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";
import { AppError } from "../types/response.type";
import { generateImgUrl } from "../utils/utils";

// Sesuaikan lokasi helper dengan struktur project kamu

export class StockOpnameDetailServices {
  // ============================================================
  // SELECT
  // ============================================================

  static select = {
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
        img: true,
        hargaModalRataRata: true,
      },
    },
  } satisfies Prisma.StockOpnameDetailSelect;

  // ============================================================
  // HELPER
  // ============================================================

  // private static calculateAdjustment(params: {
  //   stokFisik: number;
  //   stokSistem: number;
  //   jenisPenyesuaian?: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null;
  //   hargaModalSatuan?: number | null;
  // }) {
  //   const { stokFisik, stokSistem, jenisPenyesuaian, hargaModalSatuan } =
  //     params;

  //   // ----------------------------------------------------------
  //   // HITUNG SELISIH
  //   //
  //   // stokFisik - stokSistem
  //   // ----------------------------------------------------------

  //   const selisih = stokFisik - stokSistem;

  //   // ----------------------------------------------------------
  //   // STATUS DETAIL
  //   // ----------------------------------------------------------

  //   const status =
  //     selisih === 0
  //       ? STATUS_DETAIL_STOCK_OPNAME_TYPE.SESUAI
  //       : STATUS_DETAIL_STOCK_OPNAME_TYPE.SELISIH;

  //   // ----------------------------------------------------------
  //   // TIDAK ADA KEKURANGAN STOK
  //   //
  //   // Jika selisih 0 atau positif:
  //   //
  //   // - tidak ada kerugian
  //   // - jenis penyesuaian tidak diperlukan
  //   // - harga modal tidak diperlukan
  //   // ----------------------------------------------------------

  //   if (selisih >= 0) {
  //     return {
  //       selisih,
  //       status,

  //       jenisPenyesuaian: null,

  //       hargaModalSatuan: null,

  //       totalKerugian: 0,
  //     };
  //   }

  //   // ----------------------------------------------------------
  //   // SELISIH NEGATIF
  //   // ----------------------------------------------------------

  //   const finalHargaModalSatuan = hargaModalSatuan ?? 0;

  //   // ----------------------------------------------------------
  //   // MASUK KERUGIAN
  //   //
  //   // Total Kerugian =
  //   //
  //   // abs(selisih) × harga modal satuan
  //   // ----------------------------------------------------------

  //   const totalKerugian =
  //     jenisPenyesuaian === JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.MASUK_KERUGIAN
  //       ? Math.abs(selisih) * finalHargaModalSatuan
  //       : 0;

  //   return {
  //     selisih,
  //     status,

  //     jenisPenyesuaian: jenisPenyesuaian ?? null,

  //     hargaModalSatuan: finalHargaModalSatuan,

  //     totalKerugian,
  //   };
  // }

  // ============================================================
  // CALCULATE
  // ============================================================

  static calculate(params: {
    stokSistem: number;

    stokFisik: number;

    hargaModalSatuan: number;

    jenisPenyesuaian?: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE;
  }) {
    /**
     * --------------------------------------------------------
     * 1. DESTRUCTURING PARAMETER
     * --------------------------------------------------------
     */
    const { stokSistem, stokFisik, hargaModalSatuan, jenisPenyesuaian } =
      params;

    /**
     * --------------------------------------------------------
     * 2. HITUNG SELISIH
     * --------------------------------------------------------
     *
     * Contoh:
     *
     * Sistem: 50
     * Fisik : 50
     *
     * Hasil: 0
     */
    const selisih = stokFisik - stokSistem;

    /**
     * --------------------------------------------------------
     * 3. DEFAULT VALUE
     * --------------------------------------------------------
     */
    let status = STATUS_DETAIL_STOCK_OPNAME_TYPE.SESUAI;

    let totalKerugian = 0;

    let finalJenisPenyesuaian: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null =
      null;

    /**
     * --------------------------------------------------------
     * 4. TIDAK ADA SELISIH
     * --------------------------------------------------------
     */
    if (selisih === 0) {
      return {
        selisih: 0,

        status: STATUS_DETAIL_STOCK_OPNAME_TYPE.SESUAI,

        jenisPenyesuaian: null,

        totalKerugian: 0,
      };
    }

    /**
     * --------------------------------------------------------
     * 5. ADA SELISIH
     * --------------------------------------------------------
     */
    status = STATUS_DETAIL_STOCK_OPNAME_TYPE.SELISIH;

    /**
     * --------------------------------------------------------
     * 6. STOK MINUS
     * --------------------------------------------------------
     */
    if (selisih < 0) {
      finalJenisPenyesuaian =
        jenisPenyesuaian ??
        JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.TIDAK_MASUK_KERUGIAN;

      if (
        finalJenisPenyesuaian ===
        JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.MASUK_KERUGIAN
      ) {
        totalKerugian = Math.abs(selisih) * hargaModalSatuan;
      }

      return {
        selisih,

        status,

        jenisPenyesuaian: finalJenisPenyesuaian,

        totalKerugian,
      };
    }

    /**
     * --------------------------------------------------------
     * 7. STOK PLUS
     * --------------------------------------------------------
     *
     * Stok bertambah tidak boleh masuk kerugian.
     */
    return {
      selisih,

      status,

      jenisPenyesuaian:
        JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.TIDAK_MASUK_KERUGIAN,

      totalKerugian: 0,
    };
  }

  // ============================================================
  // FIND DUPLICATE
  // ============================================================

  static async findByStockOpnameAndProduk(params: {
    stockOpnameId: number;
    produkId: number;
  }) {
    return prisma.stockOpnameDetail.findUnique({
      where: {
        stockOpnameId_produkId: {
          stockOpnameId: params.stockOpnameId,

          produkId: params.produkId,
        },
      },
    });
  }

  static async findByStockOpnameAndProduks(params: {
    stockOpnameId: number;
    produkId: number[];
  }): Promise<number[]> {
    const result = await prisma.stockOpnameDetail.findMany({
      where: {
        stockOpnameId: params.stockOpnameId,
        produkId: {
          in: params.produkId,
        },
      },
      select: {
        produkId: true,
      },
    });

    return result.map((item) => item.produkId);
  }

  // ============================================================
  // CREATE
  // ============================================================
  static async createMany(params: {
    req: Array<
      CreateStockOpnameDetailItemType & {
        stockOpnameId: number;
        stokSistem: number;
        hargaModalSatuan: number;
      }
    >;
  }): Promise<ResponseStockOpnameDetailType[]> {
    const results = await prisma.$transaction(
      params.req.map((item) => {
        const {
          stockOpnameId,
          produkId,
          stokFisik,
          stokSistem,
          hargaModalSatuan,
          jenisPenyesuaian,
          keteranganPenyesuaian,
        } = item;

        const calculated = this.calculate({
          stokSistem,
          stokFisik,
          hargaModalSatuan,
          jenisPenyesuaian,
        });

        return prisma.stockOpnameDetail.create({
          data: {
            stockOpnameId,
            produkId,
            stokSistem,
            stokFisik,
            selisih: calculated.selisih,
            status: calculated.status,
            jenisPenyesuaian: calculated.jenisPenyesuaian,
            hargaModalSatuan,
            totalKerugian: calculated.totalKerugian,
            keteranganPenyesuaian: calculated.jenisPenyesuaian
              ? keteranganPenyesuaian
              : null,
          },
          select: this.select,
        });
      }),
    );

    return results.map((result) => ({
      ...result,

      status: result.status as STATUS_DETAIL_STOCK_OPNAME_TYPE,

      jenisPenyesuaian:
        result.jenisPenyesuaian as JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null,

      hargaModalSatuan:
        result.hargaModalSatuan !== null
          ? Number(result.hargaModalSatuan)
          : null,

      totalKerugian: Number(result.totalKerugian),

      produk: {
        ...result.produk,

        img: generateImgUrl({
          filename: result.produk.img,
          folderPath: "produk",
        }),

        hargaModalRataRata: Number(result.produk.hargaModalRataRata),
      },
    }));
  }

  static async update(params: {
    id: number;

    req: UpdateStockOpnameDetailType & {
      stokSistem?: number;
      hargaModalSatuan?: number;
    };
  }): Promise<ResponseStockOpnameDetailType | null> {
    /**
     * --------------------------------------------------------
     * 1. AMBIL DATA LAMA
     * --------------------------------------------------------
     */
    const old = await this.findById(params.id);

    if (!old) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 2. TENTUKAN PRODUK
     * --------------------------------------------------------
     */
    const produkId = params.req.produkId ?? old.produk.id;

    /**
     * --------------------------------------------------------
     * 3. AMBIL PRODUK TERBARU
     * --------------------------------------------------------
     */
    const produk = await prisma.produk.findUnique({
      where: {
        id: produkId,
      },

      select: {
        id: true,
        stok: true,
        hargaModalRataRata: true,
      },
    });

    if (!produk) {
      throw new AppError("Produk tidak ditemukan.", 404, [
        "produk_tidak_ditemukan",
      ]);
    }

    /**
     * --------------------------------------------------------
     * 4. TENTUKAN STOK SISTEM
     * --------------------------------------------------------
     *
     * Gunakan stok produk terbaru.
     */
    const stokSistem = params.req.stokSistem ?? produk.stok;

    /**
     * --------------------------------------------------------
     * 5. TENTUKAN STOK FISIK
     * --------------------------------------------------------
     */
    const stokFisik = params.req.stokFisik ?? old.stokFisik;

    if (stokFisik === null) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 6. HARGA MODAL
     * --------------------------------------------------------
     */
    const hargaModalSatuan =
      params.req.hargaModalSatuan ??
      old.hargaModalSatuan ??
      Number(produk.hargaModalRataRata);

    /**
     * --------------------------------------------------------
     * 7. HITUNG
     * --------------------------------------------------------
     */

    const calculated = this.calculate({
      stokSistem,

      stokFisik,

      hargaModalSatuan,

      jenisPenyesuaian:
        params.req.jenisPenyesuaian ?? old.jenisPenyesuaian ?? undefined,
    });

    /**
     * --------------------------------------------------------
     * 8. UPDATE
     * --------------------------------------------------------
     */

    const result = await prisma.stockOpnameDetail.update({
      where: {
        id: params.id,
      },

      data: {
        produkId,

        stokSistem,

        stokFisik,

        selisih: calculated.selisih,

        status: calculated.status,

        jenisPenyesuaian: calculated.jenisPenyesuaian,

        hargaModalSatuan,

        totalKerugian: calculated.totalKerugian,

        keteranganPenyesuaian: calculated.jenisPenyesuaian
          ? (params.req.keteranganPenyesuaian ?? old.keteranganPenyesuaian)
          : null,
      },

      select: this.select,
    });

    return {
      ...result,

      status: result.status as STATUS_DETAIL_STOCK_OPNAME_TYPE,

      jenisPenyesuaian: null,

      hargaModalSatuan:
        result.hargaModalSatuan !== null
          ? Number(result.hargaModalSatuan)
          : null,

      totalKerugian: Number(result.totalKerugian),

      produk: {
        ...result.produk,

        hargaModalRataRata: Number(result.produk.hargaModalRataRata),
      },
    };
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
            img: true,
            hargaModalRataRata: true,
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
      produk: {
        ...result.produk,
        img: generateImgUrl({
          filename: result.produk.img,
          folderPath: "produk",
        }),
        hargaModalRataRata: Number(result.produk.hargaModalRataRata),
      },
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
