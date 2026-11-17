import dayjs from "dayjs";

// ==================================================
// STOCK OPNAME SERVICES
// ==================================================

import { Prisma } from "../../generated/prisma/client";
import {
  ServiceCreateStockOpnameType,
  ResponseStockOpnameType,
  ResponseStockOpnameWithDetailType,
  ResponseStockOpnameWithMetaType,
  ServiceUpdateStockOpnameType,
  ResponseDaftarProdukStockOpnameType,
  ResponseStockOpnameWithDetailAndStatistikType,
} from "../models/stockOpname.model";
import {
  JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE,
  KODE_REFERENSI_PREFIX,
  ROLE_INTERNAL_TYPE,
  STATUS_DETAIL_STOCK_OPNAME_TYPE,
  STATUS_STOCK_OPNAME_TYPE,
} from "../types/constant.types";
import prisma from "../libs/prisma";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { AppError } from "../types/response.type";
import { NotifikasiProdukServices } from "./notifikasiProduk.service";
import { generateImgUrl } from "../utils/utils";
import { ResponseDaftarLaporanProdukDetailByKategoriType } from "../models/statistik.model";

export class StockOpnameServices {
  static select = {
    id: true,
    kodeReferensi: true,

    tanggalOpname: true,
    keterangan: true,

    status: true,

    adminOpnameId: true,

    verifiedById: true,
    verifiedAt: true,

    alasanReject: true,

    createdAt: true,
    updatedAt: true,

    adminOpname: {
      select: {
        id: true,
        nama: true,
        username: true,
      },
    },

    verifiedBy: {
      select: {
        id: true,
        nama: true,
        username: true,
      },
    },
  } satisfies Prisma.StockOpnameSelect;

  static calculateWeightedAverageAfterCancel({
    currentStock,
    currentAverageCost,
    cancelledQuantity,
    cancelledUnitCost,
  }: {
    currentStock: number;
    currentAverageCost: number;
    cancelledQuantity: number;
    cancelledUnitCost: number;
  }): {
    stock: number;
    averageCost: number;
  } {
    const previousStock = currentStock - cancelledQuantity;

    if (previousStock <= 0) {
      return {
        stock: 0,
        averageCost: 0,
      };
    }

    const currentTotalValue = currentStock * currentAverageCost;

    const cancelledValue = cancelledQuantity * cancelledUnitCost;

    const previousTotalValue = currentTotalValue - cancelledValue;

    const averageCost = previousTotalValue / previousStock;

    return {
      stock: previousStock,

      averageCost: averageCost > 0 ? averageCost : 0,
    };
  }

  // ==================================================
  // CREATE
  // ==================================================

  static async create(
    req: ServiceCreateStockOpnameType & {
      customKodeReferensi?: string;
      status?: STATUS_STOCK_OPNAME_TYPE;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseStockOpnameType | null> {
    const { customKodeReferensi, ...data } = req;

    const today = dayjs().format("YYYYMMDD");

    const result = await (tx ?? prisma).stockOpname.create({
      data: {
        ...data,

        kodeReferensi:
          customKodeReferensi ??
          `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.STOCK_OPNAME}-${today}-${req.kodeReferensi}`,
      },

      select: this.select,
    });

    return {
      ...result,

      status: result.status as STATUS_STOCK_OPNAME_TYPE,
    };
  }

  static async update(params: {
    id: number;
    req: ServiceUpdateStockOpnameType;
  }): Promise<ResponseStockOpnameType | null> {
    const { id, req } = params;

    const result = await prisma.stockOpname.update({
      where: {
        id,
      },
      data: {
        ...req,
      },
      select: this.select,
    });

    return {
      ...result,
      status: result.status as STATUS_STOCK_OPNAME_TYPE,
    };
  }

  /**
   * ============================================================
   * FIND ALL
   * ============================================================
   */
  static async findAll(
    query: PaginationType & {
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<ResponseStockOpnameWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, endDate, startDate } = query;

    const currentPage = page < 1 ? 1 : page;

    // ==================== CONDITIONAL ====================

    const conditional: Prisma.StockOpnameWhereInput = {
      status: {
        notIn: [STATUS_STOCK_OPNAME_TYPE.PENDING],
      },

      adminOpname: {
        role: {
          notIn: [ROLE_INTERNAL_TYPE.KASIR],
        },
      },

      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDate || endDate) && {
        tanggalOpname: {
          ...(startDate && {
            gte: startDate,
          }),

          ...(endDate && {
            lte: endDate,
          }),
        },
      }),
    };

    // ==================== TOTAL DATA ====================

    const totalData = await prisma.stockOpname.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // ==================== FIND ALL ====================

    const result = await prisma.stockOpname.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        ...this.select,

        details: {
          select: {
            id: true,
          },
        },
      },

      orderBy: {
        tanggalOpname: (sort ?? "desc") as SORT_ORDER,
      },
    });

    // ==================== STATISTIK ====================

    const resultStockOpname = await prisma.stockOpname.findMany({
      where: conditional,

      select: {
        details: {
          select: {
            selisih: true,
            totalKerugian: true,

            produk: {
              select: {
                hargaModalRataRata: true,
              },
            },
          },
        },
      },
    });

    let totalKerugianStockOpname = 0;
    let totalNilaiSurplusStockOpname = 0;

    for (const stockOpname of resultStockOpname) {
      for (const detail of stockOpname.details) {
        const selisih = Number(detail.selisih ?? 0);

        // ==================== KERUGIAN ====================

        if (selisih < 0) {
          totalKerugianStockOpname += Math.abs(
            Number(detail.totalKerugian ?? 0),
          );
        }

        // ==================== SURPLUS ====================

        if (selisih > 0) {
          const hargaModalRataRata = Number(
            detail.produk?.hargaModalRataRata ?? 0,
          );

          totalNilaiSurplusStockOpname += selisih * hargaModalRataRata;
        }
      }
    }

    // kerugian bersih = total kerugian dikurangi total surplus (jika surplus > kerugian, maka 0)
    const kerugianStockOpnameBersih =
      totalKerugianStockOpname - totalNilaiSurplusStockOpname;

    // surplus bersih = total surplus dikurangi total kerugian (jika kerugian > surplus, maka 0)
    const totalSurplusBersih =
      totalNilaiSurplusStockOpname - totalKerugianStockOpname;

    // ==================== RESPONSE ====================

    return {
      data: result.map((item) => ({
        ...item,

        countDetailStockOpname: item.details.length,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,
      })),

      statistik: {
        totalSurplusBersih: totalSurplusBersih < 0 ? 0 : totalSurplusBersih,

        totalKerugianStockOpname,

        totalNilaiSurplusStockOpname,

        kerugianStockOpnameBersih:
          kerugianStockOpnameBersih < 0 ? 0 : kerugianStockOpnameBersih,
      },

      meta: {
        totalData,
        currentPage,
        totalPage,
        limit,
      },
    };
  }

  /**
   * ============================================================
   * FIND ALL WITH AUTHOR
   * ============================================================
   */
  static async findAllWithAuthor(
    query: PaginationType & {
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<ResponseStockOpnameWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, endDate, startDate } = query;

    const currentPage = page < 1 ? 1 : page;

    // ==================== CONDITIONAL ====================

    const conditional: Prisma.StockOpnameWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDate || endDate) && {
        tanggalOpname: {
          ...(startDate && {
            gte: startDate,
          }),

          ...(endDate && {
            lte: endDate,
          }),
        },
      }),

      riwayat: {
        some: {},
      },
    };

    // ==================== TOTAL DATA ====================

    const totalData = await prisma.stockOpname.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // ==================== FIND ALL ====================

    const result = await prisma.stockOpname.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        ...this.select,

        details: {
          select: {
            id: true,
          },
        },

        riwayat: {
          select: {
            createdAt: true,

            status: true,

            author: {
              select: {
                id: true,
                nama: true,
                username: true,
                isActive: true,
                role: true,
              },
            },
          },

          orderBy: {
            createdAt: "asc",
          },
        },
      },

      orderBy: {
        tanggalOpname: (sort ?? "desc") as SORT_ORDER,
      },
    });

    // ==================== STATISTIK ====================

    const resultStockOpname = await prisma.stockOpname.findMany({
      where: conditional,

      select: {
        details: {
          select: {
            selisih: true,
            totalKerugian: true,

            produk: {
              select: {
                hargaModalRataRata: true,
              },
            },
          },
        },
      },
    });

    let totalKerugianStockOpname = 0;
    let totalNilaiSurplusStockOpname = 0;

    for (const stockOpname of resultStockOpname) {
      for (const detail of stockOpname.details) {
        const selisih = Number(detail.selisih ?? 0);

        // ==================== KERUGIAN ====================

        if (selisih < 0) {
          totalKerugianStockOpname += Math.abs(
            Number(detail.totalKerugian ?? 0),
          );
        }

        // ==================== SURPLUS ====================

        if (selisih > 0) {
          const hargaModalRataRata = Number(
            detail.produk?.hargaModalRataRata ?? 0,
          );

          totalNilaiSurplusStockOpname += selisih * hargaModalRataRata;
        }
      }
    }

    const kerugianStockOpnameBersih =
      totalKerugianStockOpname - totalNilaiSurplusStockOpname;

    const totalSurplusBersih =
      totalNilaiSurplusStockOpname - totalKerugianStockOpname;

    // ==================== RESPONSE ====================

    return {
      data: result.map((item) => {
        const riwayatPengajuan = item.riwayat.find(
          (riwayat) => riwayat.status === STATUS_STOCK_OPNAME_TYPE.PENDING,
        );

        const author = riwayatPengajuan?.author;

        return {
          ...item,

          tanggalDiajukan: riwayatPengajuan?.createdAt ?? undefined,

          countDetailStockOpname: item.details.length,

          status: item.status as STATUS_STOCK_OPNAME_TYPE,

          author: author
            ? {
                id: author.id,
                nama: author.nama,
                isActive: author.isActive,
                username: author.username,
              }
            : null,
        };
      }),

      statistik: {
        totalKerugianStockOpname,

        totalNilaiSurplusStockOpname,

        totalSurplusBersih: totalSurplusBersih < 0 ? 0 : totalSurplusBersih,

        kerugianStockOpnameBersih:
          kerugianStockOpnameBersih < 0 ? 0 : kerugianStockOpnameBersih,
      },

      meta: {
        totalData,
        currentPage,
        totalPage,
        limit,
      },
    };
  }

  /**
   * ============================================================
   * FIND ALL BY AUTHOR
   * ============================================================
   */
  static async findAllByAuthor(params: {
    authorId: number;

    query: PaginationType & {
      startDate?: Date;
      endDate?: Date;
    };
  }): Promise<ResponseStockOpnameWithMetaType | null> {
    const {
      authorId,
      query: { page = 1, limit = 8, search, sort, endDate, startDate },
    } = params;

    const currentPage = page < 1 ? 1 : page;

    // ==================== CONDITIONAL ====================

    const conditional: Prisma.StockOpnameWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDate || endDate) && {
        tanggalOpname: {
          ...(startDate && {
            gte: startDate,
          }),

          ...(endDate && {
            lte: endDate,
          }),
        },
      }),

      adminOpnameId: authorId,
    };

    // ==================== TOTAL DATA ====================

    const totalData = await prisma.stockOpname.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    // ==================== FIND ALL ====================

    const result = await prisma.stockOpname.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        ...this.select,

        details: {
          select: {
            id: true,
          },
        },

        riwayat: {
          select: {
            createdAt: true,

            status: true,

            author: {
              select: {
                id: true,
                nama: true,
                username: true,
                isActive: true,
                role: true,
              },
            },
          },

          orderBy: {
            createdAt: "asc",
          },
        },
      },

      orderBy: {
        tanggalOpname: (sort ?? "desc") as SORT_ORDER,
      },
    });

    // ==================== STATISTIK ====================

    const resultStockOpname = await prisma.stockOpname.findMany({
      where: conditional,

      select: {
        details: {
          select: {
            selisih: true,

            totalKerugian: true,

            produk: {
              select: {
                hargaModalRataRata: true,
              },
            },
          },
        },
      },
    });

    let totalKerugianStockOpname = 0;

    let totalNilaiSurplusStockOpname = 0;

    for (const stockOpname of resultStockOpname) {
      for (const detail of stockOpname.details) {
        const selisih = Number(detail.selisih ?? 0);

        // ==================== KERUGIAN ====================

        if (selisih < 0) {
          totalKerugianStockOpname += Math.abs(
            Number(detail.totalKerugian ?? 0),
          );
        }

        // ==================== SURPLUS ====================

        if (selisih > 0) {
          const hargaModalRataRata = Number(
            detail.produk?.hargaModalRataRata ?? 0,
          );

          totalNilaiSurplusStockOpname += selisih * hargaModalRataRata;
        }
      }
    }

    const kerugianStockOpnameBersih =
      totalKerugianStockOpname - totalNilaiSurplusStockOpname;

    const totalSurplusBersih =
      totalNilaiSurplusStockOpname - totalKerugianStockOpname;

    // ==================== RESPONSE ====================

    return {
      data: result.map((item) => {
        const riwayatPengajuan = item.riwayat.find(
          (riwayat) => riwayat.status === STATUS_STOCK_OPNAME_TYPE.PENDING,
        );

        const author = riwayatPengajuan?.author;

        return {
          ...item,

          tanggalDiajukan: riwayatPengajuan?.createdAt ?? undefined,

          countDetailStockOpname: item.details.length,

          status: item.status as STATUS_STOCK_OPNAME_TYPE,

          author: author
            ? {
                id: author.id,

                nama: author.nama,

                isActive: author.isActive,

                username: author.username,
              }
            : null,
        };
      }),

      statistik: {
        totalKerugianStockOpname,

        totalNilaiSurplusStockOpname,

        totalSurplusBersih: totalSurplusBersih < 0 ? 0 : totalSurplusBersih,

        kerugianStockOpnameBersih:
          kerugianStockOpnameBersih < 0 ? 0 : kerugianStockOpnameBersih,
      },

      meta: {
        totalData,

        currentPage,

        totalPage,

        limit,
      },
    };
  }

  /**
   * ============================================================
   * FIND LAST TODAY STOCK OPNAME
   * ============================================================
   */
  static async findLastTodayStockOpname(): Promise<{
    lastNumber: number;
  } | null> {
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.stockOpname.findFirst({
      where: {
        kodeReferensi: {
          startsWith: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.STOCK_OPNAME}-${today}`,
        },
      },

      orderBy: {
        id: "desc",
      },

      select: {
        kodeReferensi: true,
      },
    });

    if (!result) {
      return {
        lastNumber: 0,
      };
    }

    const lastKodeReferensi = result.kodeReferensi;

    const getLastNumber = lastKodeReferensi.split("-").pop();

    return {
      lastNumber: Number(getLastNumber),
    };
  }

  // ============================================================
  // GET STATUS BY ID
  // ============================================================

  static async getStatusById(
    id: number,
  ): Promise<STATUS_STOCK_OPNAME_TYPE | null> {
    const result = await prisma.stockOpname.findUnique({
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

    return result.status as STATUS_STOCK_OPNAME_TYPE;
  }

  /**
   * ============================================================
   * DELETE
   * ============================================================
   */
  static async delete(id: number): Promise<boolean> {
    const result = await prisma.stockOpname.delete({
      where: {
        id,
      },
    });

    if (!result) {
      return false;
    }

    return true;
  }

  /**
   * ============================================================
   * FIND DETAIL
   * ============================================================
   */
  static async findDetail(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseStockOpnameWithDetailAndStatistikType | null> {
    const result = await (tx ?? prisma).stockOpname.findUnique({
      where: {
        id,
      },

      select: {
        ...this.select,

        // ======================================================
        // ADMIN OPNAME
        // ======================================================

        adminOpname: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
            isActive: true,
          },
        },

        // ======================================================
        // OWNER VERIFIKASI
        // ======================================================

        verifiedBy: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
            isActive: true,
          },
        },

        // ======================================================
        // DETAIL PRODUK
        // ======================================================
        details: {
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

                hargaModalRataRata: true,

                img: true,
              },
            },
          },

          orderBy: {
            createdAt: "desc",
          },
        },

        // ======================================================
        // RIWAYAT
        // ======================================================

        riwayat: {
          select: {
            id: true,

            stockOpnameId: true,

            authorId: true,

            status: true,

            keterangan: true,

            createdAt: true,

            updatedAt: true,

            author: {
              select: {
                id: true,

                nama: true,

                username: true,

                role: true,

                isActive: true,
              },
            },
          },

          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    // ==========================================================
    // DATA TIDAK DITEMUKAN
    // ==========================================================

    if (!result) {
      return null;
    }

    // ==========================================================
    // RESPONSE
    // ==========================================================

    let totalProduk: number = 0;
    let totalItem: number = 0;
    let totalItemMinus: number = 0;
    let totalItemSurplus: number = 0;
    let totalNilaiMinus: number = 0;
    let totalNilaiSurplus: number = 0;
    const produkIdChooses: number[] = [];

    for (const detail of result.details) {
      totalProduk += 1;

      totalItem += detail.stokFisik ?? 0;

      totalItemMinus +=
        (detail.selisih ?? 0) < 0 ? Math.abs(detail.selisih ?? 0) : 0;

      totalItemSurplus += (detail.selisih ?? 0) > 0 ? (detail.selisih ?? 0) : 0;

      totalNilaiMinus +=
        (detail.selisih ?? 0) < 0
          ? Math.abs(detail.selisih ?? 0) *
            (Number(detail.hargaModalSatuan) ?? 0)
          : 0;

      totalNilaiSurplus +=
        (detail.selisih ?? 0) > 0
          ? (detail.selisih ?? 0) * (Number(detail.hargaModalSatuan) ?? 0)
          : 0;

      produkIdChooses.push(detail.produk.id);
    }

    return {
      ...result,

      totalProduk,
      totalItem,
      totalItemMinus,
      totalItemSurplus,
      totalNilaiMinus,
      totalNilaiSurplus,
      produkIdChooses,

      status: result.status as STATUS_STOCK_OPNAME_TYPE,

      adminOpname: {
        ...result.adminOpname,

        role: result.adminOpname.role as ROLE_INTERNAL_TYPE,
      },

      verifiedBy: result.verifiedBy
        ? {
            ...result.verifiedBy,

            role: result.verifiedBy.role as ROLE_INTERNAL_TYPE,
          }
        : null,

      riwayat: result.riwayat.map((item) => ({
        id: item.id,

        stockOpnameId: item.stockOpnameId,

        authorId: item.authorId,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,

        keterangan: item.keterangan,

        createdAt: item.createdAt,

        updatedAt: item.updatedAt,

        author: {
          id: item.author.id,

          nama: item.author.nama,

          username: item.author.username,

          isActive: item.author.isActive,

          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
      })),
    };
  }

  static async findDetailGetDaftarProduk(params: {
    query: PaginationType;
    id: number;
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseDaftarProdukStockOpnameType | null> {
    const {
      id,
      query: { limit = 8, page = 1, sort },
      tx,
    } = params;

    const db = tx ?? prisma;

    const currentPage = page;
    const currentLimit = limit;
    const skip = (currentPage - 1) * currentLimit;

    // ==========================================================
    // CONDITIONAL
    // ==========================================================

    const conditional: Prisma.StockOpnameDetailWhereInput = {
      stockOpnameId: id,
    };

    // ==========================================================
    // SORT DIRECTION
    // ==========================================================

    const sortDirection = sort === "desc" ? "DESC" : "ASC";

    // ==========================================================
    // TOTAL DATA & ORDERED IDS
    // ==========================================================

    const [totalData, orderedIds] = await Promise.all([
      db.stockOpnameDetail.count({
        where: conditional,
      }),

      db.$queryRaw<{ id: number }[]>`
      SELECT sod.id
      FROM stock_opname_detail AS sod
      INNER JOIN produk AS p
        ON p.id = sod.produkId
      WHERE sod.stockOpnameId = ${id}
      ORDER BY
        REGEXP_REPLACE(p.nama, '[0-9]+', '')
          ${Prisma.raw(sortDirection)},
        CAST(
          COALESCE(
            REGEXP_SUBSTR(p.nama, '[0-9]+'),
            '0'
          ) AS UNSIGNED
        ) ${Prisma.raw(sortDirection)},
        p.nama ${Prisma.raw(sortDirection)},
        sod.id ASC
      LIMIT ${currentLimit}
      OFFSET ${skip}
    `,
    ]);

    const totalPage = Math.ceil(totalData / currentLimit);

    // ==========================================================
    // DATA TIDAK DITEMUKAN
    // ==========================================================

    if (orderedIds.length === 0) {
      return {
        details: [],
        meta: {
          totalData,
          totalPage,
          currentPage,
          limit: currentLimit,
        },
      };
    }

    // ==========================================================
    // GET DETAIL
    // ==========================================================

    const result = await db.stockOpnameDetail.findMany({
      where: {
        ...conditional,
        id: {
          in: orderedIds.map(({ id }) => id),
        },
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
            hargaModalRataRata: true,
            img: true,
          },
        },
      },
    });

    // ==========================================================
    // RESTORE SORTING ORDER
    // ==========================================================

    const resultMap = new Map(result.map((item) => [item.id, item]));

    const resultSorted = orderedIds
      .map(({ id }) => resultMap.get(id))
      .filter((item) => item !== undefined);

    // ==========================================================
    // RESPONSE
    // ==========================================================

    return {
      details: resultSorted.map((item) => ({
        id: item.id,

        stockOpnameId: item.stockOpnameId,

        stokSistem: item.stokSistem,

        stokFisik: item.stokFisik,

        selisih: item.selisih,

        status: item.status as STATUS_DETAIL_STOCK_OPNAME_TYPE,

        jenisPenyesuaian: item.jenisPenyesuaian
          ? (item.jenisPenyesuaian as JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE)
          : null,

        hargaModalSatuan: item.hargaModalSatuan
          ? Number(item.hargaModalSatuan)
          : null,

        totalKerugian: Number(item.totalKerugian),

        keteranganPenyesuaian: item.keteranganPenyesuaian,

        createdAt: item.createdAt,

        updatedAt: item.updatedAt,

        produk: {
          id: item.produk.id,

          kode: item.produk.kode,

          nama: item.produk.nama,

          img: generateImgUrl({
            filename: item.produk.img,
            folderPath: "produk",
          }),

          hargaModalRataRata: Number(item.produk.hargaModalRataRata),
        },
      })),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit: currentLimit,
      },
    };
  }

  /**
   * ========================================================
   * CALCULATE WEIGHTED AVERAGE COST AFTER REDUCTION
   * ========================================================
   */
  static calculateWeightedAverageCostAfterReduction({
    currentStock,
    currentAverageCost,
    outgoingQuantity,
  }: {
    currentStock: number;
    currentAverageCost: number;
    outgoingQuantity: number;
  }): number {
    /**
     * --------------------------------------------------------
     * 1. VALIDASI STOK
     * --------------------------------------------------------
     */
    if (currentStock <= 0) {
      return 0;
    }

    /**
     * --------------------------------------------------------
     * 2. VALIDASI JUMLAH KELUAR
     * --------------------------------------------------------
     */
    if (outgoingQuantity <= 0) {
      return currentAverageCost;
    }

    /**
     * --------------------------------------------------------
     * 3. HITUNG STOK TERSISA
     * --------------------------------------------------------
     */
    const remainingStock = currentStock - outgoingQuantity;

    /**
     * --------------------------------------------------------
     * 4. JIKA STOK HABIS
     * --------------------------------------------------------
     */
    if (remainingStock <= 0) {
      return 0;
    }

    /**
     * --------------------------------------------------------
     * 5. HITUNG NILAI PERSEDIAAN SAAT INI
     * --------------------------------------------------------
     */
    const currentTotalValue = currentStock * currentAverageCost;

    /**
     * --------------------------------------------------------
     * 6. HITUNG NILAI STOK YANG KELUAR
     * --------------------------------------------------------
     */
    const outgoingValue = outgoingQuantity * currentAverageCost;

    /**
     * --------------------------------------------------------
     * 7. HITUNG NILAI PERSEDIAAN TERSISA
     * --------------------------------------------------------
     */
    const remainingValue = currentTotalValue - outgoingValue;

    /**
     * --------------------------------------------------------
     * 8. HITUNG HARGA MODAL RATA-RATA BARU
     * --------------------------------------------------------
     */
    return remainingValue / remainingStock;
  }

  /**
   * ========================================================
   * CALCULATE WEIGHTED AVERAGE COST
   * ========================================================
   */
  static calculateWeightedAverageCost({
    currentStock,
    currentAverageCost,
    incomingQuantity,
    incomingUnitCost,
  }: {
    currentStock: number;
    currentAverageCost: number;
    incomingQuantity: number;
    incomingUnitCost: number;
  }): number {
    /**
     * --------------------------------------------------------
     * 1. VALIDASI JUMLAH MASUK
     * --------------------------------------------------------
     */
    if (incomingQuantity <= 0) {
      return currentAverageCost;
    }

    /**
     * --------------------------------------------------------
     * 2. HITUNG NILAI STOK SAAT INI
     * --------------------------------------------------------
     */
    const currentTotalValue =
      currentStock > 0 ? currentStock * currentAverageCost : 0;

    /**
     * --------------------------------------------------------
     * 3. HITUNG NILAI STOK MASUK
     * --------------------------------------------------------
     *
     * incomingUnitCost harus menggunakan
     * harga beli stok yang masuk.
     */
    const incomingTotalValue = incomingQuantity * incomingUnitCost;

    /**
     * --------------------------------------------------------
     * 4. HITUNG TOTAL STOK
     * --------------------------------------------------------
     */
    const totalStock = currentStock + incomingQuantity;

    /**
     * --------------------------------------------------------
     * 5. VALIDASI TOTAL STOK
     * --------------------------------------------------------
     */
    if (totalStock <= 0) {
      return 0;
    }

    /**
     * --------------------------------------------------------
     * 6. HITUNG HARGA MODAL RATA-RATA BARU
     * --------------------------------------------------------
     */
    return (currentTotalValue + incomingTotalValue) / totalStock;
  }

  /**
   * ========================================================
   * POSTED
   * ========================================================
   */
  static async posted(params: {
    stockOpnameId: number;
    verifiedById: number;
  }): Promise<ResponseStockOpnameWithDetailType | null> {
    const { stockOpnameId, verifiedById } = params;

    const result = await prisma.$transaction(async (tx) => {
      /**
       * --------------------------------------------------------
       * 1. AMBIL STOCK OPNAME
       * --------------------------------------------------------
       */
      const stockOpname = await tx.stockOpname.findUnique({
        where: {
          id: stockOpnameId,
        },

        select: {
          id: true,

          status: true,

          details: {
            select: {
              id: true,

              produkId: true,

              stokSistem: true,

              stokFisik: true,

              selisih: true,

              status: true,

              jenisPenyesuaian: true,

              hargaModalSatuan: true,

              totalKerugian: true,

              keteranganPenyesuaian: true,

              produk: {
                select: {
                  id: true,

                  stok: true,

                  hargaModalRataRata: true,

                  img: true,

                  hargaBeliTerakhir: true,
                },
              },
            },
          },
        },
      });

      /**
       * --------------------------------------------------------
       * 2. VALIDASI DATA
       * --------------------------------------------------------
       */
      if (!stockOpname) {
        return null;
      }

      /**
       * --------------------------------------------------------
       * 3. VALIDASI STATUS
       * --------------------------------------------------------
       */
      if (stockOpname.status === STATUS_STOCK_OPNAME_TYPE.APPROVED) {
        throw new AppError("Stock opname tidak dapat diposting.", 400, [
          "stock_opname_tidak_dapat_diposting",
        ]);
      }

      /**
       * --------------------------------------------------------
       * 4. PROSES DETAIL STOCK OPNAME
       * --------------------------------------------------------
       */
      for (const detail of stockOpname.details) {
        /**
         * ------------------------------------------------------
         * VALIDASI STOK FISIK
         * ------------------------------------------------------
         */
        if (
          detail.stokFisik === null ||
          detail.selisih === null ||
          detail.selisih === 0
        ) {
          continue;
        }

        const selisih = detail.selisih;

        const jumlahPenyesuaian = Math.abs(selisih);

        /**
         * ------------------------------------------------------
         * DATA PRODUK SAAT INI
         * ------------------------------------------------------
         */
        const currentStock = detail.produk.stok;

        const currentAverageCost = Number(detail.produk.hargaModalRataRata);

        /**
         * ------------------------------------------------------
         * HARGA BELI TERAKHIR
         * ------------------------------------------------------
         *
         * Digunakan sebagai harga modal stok
         * tambahan saat stock opname PLUS.
         */
        const hargaBeliTerakhir = Number(detail.produk.hargaBeliTerakhir ?? 0);

        /**
         * ======================================================
         * A. STOK PLUS
         * ======================================================
         *
         * Selisih positif berarti:
         *
         * Stok Fisik > Stok Sistem
         *
         * Stok bertambah.
         */
        if (selisih > 0) {
          /**
           * ----------------------------------------------------
           * HARGA MODAL STOK TAMBAHAN
           * ----------------------------------------------------
           *
           * Prioritas menggunakan harga beli terakhir.
           */
          const incomingUnitCost = hargaBeliTerakhir;

          /**
           * ----------------------------------------------------
           * HITUNG HARGA MODAL RATA-RATA BARU
           * ----------------------------------------------------
           *
           * Contoh:
           *
           * Stok lama = 0
           * Modal lama = 0
           *
           * Stok masuk = 100
           * Harga beli = 5.000
           *
           * Hasil:
           *
           * (0 + 500.000) / 100
           * = 5.000
           */
          const hargaModalRataRata = this.calculateWeightedAverageCost({
            currentStock,

            currentAverageCost,

            incomingQuantity: jumlahPenyesuaian,

            incomingUnitCost,
          });

          /**
           * ----------------------------------------------------
           * UPDATE PRODUK
           * ----------------------------------------------------
           */
          await tx.produk.update({
            where: {
              id: detail.produkId,
            },

            data: {
              stok: {
                increment: jumlahPenyesuaian,
              },

              hargaModalRataRata,
            },
          });

          /**
           * ----------------------------------------------------
           * UPDATE DETAIL
           * ----------------------------------------------------
           *
           * Stok plus otomatis tidak masuk kerugian.
           */
          await tx.stockOpnameDetail.update({
            where: {
              id: detail.id,
            },

            data: {
              jenisPenyesuaian:
                JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.TIDAK_MASUK_KERUGIAN,

              hargaModalSatuan: incomingUnitCost,

              totalKerugian: 0,
            },
          });

          continue;
        }

        /**
         * ======================================================
         * B. STOK MINUS
         * ======================================================
         *
         * Selisih negatif berarti:
         *
         * Stok Fisik < Stok Sistem
         *
         * Stok berkurang.
         */
        if (selisih < 0) {
          /**
           * ----------------------------------------------------
           * VALIDASI STOK
           * ----------------------------------------------------
           */
          if (currentStock < jumlahPenyesuaian) {
            throw new AppError(
              `Stok produk ID ${detail.produkId} tidak mencukupi.`,
              400,
              ["stok_tidak_mencukupi"],
            );
          }

          /**
           * ----------------------------------------------------
           * HITUNG HARGA MODAL RATA-RATA SETELAH PENGURANGAN
           * ----------------------------------------------------
           */
          const hargaModalRataRata =
            this.calculateWeightedAverageCostAfterReduction({
              currentStock,

              currentAverageCost,

              outgoingQuantity: jumlahPenyesuaian,
            });

          /**
           * ----------------------------------------------------
           * HARGA MODAL SATUAN
           * ----------------------------------------------------
           *
           * Kerugian menggunakan harga modal
           * rata-rata saat stok dikurangi.
           */
          const hargaModalSatuan = currentAverageCost;

          /**
           * ----------------------------------------------------
           * TENTUKAN KERUGIAN
           * ----------------------------------------------------
           */
          const masukKerugian =
            detail.jenisPenyesuaian ===
            JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.MASUK_KERUGIAN;

          const totalKerugian = masukKerugian
            ? jumlahPenyesuaian * hargaModalSatuan
            : 0;

          /**
           * ----------------------------------------------------
           * UPDATE PRODUK
           * ----------------------------------------------------
           */
          await tx.produk.update({
            where: {
              id: detail.produkId,
            },

            data: {
              stok: {
                decrement: jumlahPenyesuaian,
              },

              hargaModalRataRata,
            },
          });

          /**
           * ----------------------------------------------------
           * UPDATE DETAIL
           * ----------------------------------------------------
           */
          await tx.stockOpnameDetail.update({
            where: {
              id: detail.id,
            },

            data: {
              hargaModalSatuan,

              totalKerugian,
            },
          });
        }
      }

      /**
       * --------------------------------------------------------
       * 5. UPDATE STATUS STOCK OPNAME
       * --------------------------------------------------------
       */
      const stockOpnameResult = await tx.stockOpname.update({
        where: {
          id: stockOpnameId,
        },

        data: {
          status: STATUS_STOCK_OPNAME_TYPE.APPROVED,

          verifiedById,

          verifiedAt: new Date(),

          alasanReject: null,
        },

        select: {
          ...this.select,

          adminOpname: {
            select: {
              id: true,
              nama: true,
              username: true,
              role: true,
              isActive: true,
            },
          },

          verifiedBy: {
            select: {
              id: true,
              nama: true,
              username: true,
              role: true,
              isActive: true,
            },
          },

          details: {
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
          },

          riwayat: {
            select: {
              id: true,

              stockOpnameId: true,

              authorId: true,

              status: true,

              keterangan: true,

              createdAt: true,

              updatedAt: true,

              author: {
                select: {
                  id: true,
                  nama: true,
                  username: true,
                  role: true,
                  isActive: true,
                },
              },
            },

            orderBy: {
              createdAt: "desc",
            },
          },
        },
      });

      /**
       * --------------------------------------------------------
       * 6. AMBIL PRODUK TERBARU
       * --------------------------------------------------------
       */
      const produkIds = [
        ...new Set(stockOpname.details.map((item) => item.produkId)),
      ];

      return {
        stockOpnameResult,
        produkIds,
      };
    });

    /**
     * --------------------------------------------------------
     * 8. VALIDASI RESULT
     * --------------------------------------------------------
     */
    if (!result) {
      return null;
    }

    if (result.produkIds.length > 0) {
      const produkTerbaru = await prisma.produk.findMany({
        where: {
          id: {
            in: result.produkIds,
          },
        },

        select: {
          id: true,
          stok: true,
          stokMinimum: true,
        },
      });

      await NotifikasiProdukServices.pushNotifikasiRaw(
        produkTerbaru.map((item) => ({
          produkId: item.id,
          stokCurrent: item.stok,
          stokMinimum: item.stokMinimum,
        })),
      );
    }

    /**
     * --------------------------------------------------------
     * 9. RESPONSE MAPPING
     * --------------------------------------------------------
     */
    return {
      ...result.stockOpnameResult,

      adminOpname: {
        ...result.stockOpnameResult.adminOpname,

        role: result.stockOpnameResult.adminOpname.role as ROLE_INTERNAL_TYPE,
      },

      verifiedBy: result.stockOpnameResult.verifiedBy
        ? {
            ...result.stockOpnameResult.verifiedBy,

            role: result.stockOpnameResult.verifiedBy
              .role as ROLE_INTERNAL_TYPE,
          }
        : null,

      status: result.stockOpnameResult.status as STATUS_STOCK_OPNAME_TYPE,

      riwayat: result.stockOpnameResult.riwayat.map((item) => ({
        ...item,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,

        author: {
          ...item.author,

          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
      })),
    };
  }

  static async cancelPosted(
    stockOpnameId: number,
    status?: STATUS_STOCK_OPNAME_TYPE.PENDING | STATUS_STOCK_OPNAME_TYPE.DRAFT,
  ): Promise<ResponseStockOpnameWithDetailType | null> {
    /**
     * ============================================================
     * TRANSACTION
     * ============================================================
     *
     * Seluruh perubahan data utama dilakukan di dalam transaction:
     *
     * - rollback stok
     * - rollback harga modal
     * - reset hasil posting
     * - update status stock opname
     *
     * Notifikasi sengaja dilakukan setelah transaction selesai
     * agar transaction tidak terlalu lama.
     *
     * ============================================================
     */
    const result = await prisma.$transaction(async (tx) => {
      /**
       * --------------------------------------------------------
       * 1. AMBIL STOCK OPNAME + DETAIL
       * --------------------------------------------------------
       */
      const stockOpname = await tx.stockOpname.findUnique({
        where: {
          id: stockOpnameId,
        },

        select: {
          id: true,

          status: true,

          details: {
            select: {
              id: true,

              produkId: true,

              stokSistem: true,

              stokFisik: true,

              selisih: true,

              status: true,

              jenisPenyesuaian: true,

              hargaModalSatuan: true,

              totalKerugian: true,

              produk: {
                select: {
                  id: true,

                  stok: true,

                  hargaModalRataRata: true,
                },
              },
            },
          },
        },
      });

      /**
       * --------------------------------------------------------
       * 2. VALIDASI DATA
       * --------------------------------------------------------
       */
      if (!stockOpname) {
        return null;
      }

      /**
       * --------------------------------------------------------
       * 3. VALIDASI STATUS
       * --------------------------------------------------------
       */
      if (stockOpname.status !== STATUS_STOCK_OPNAME_TYPE.APPROVED) {
        throw new AppError("Stock opname belum diposting.", 400, [
          "stock_opname_belum_posted",
        ]);
      }

      /**
       * --------------------------------------------------------
       * 4. GROUP PRODUK
       * --------------------------------------------------------
       *
       * Group dilakukan untuk menghindari masalah jika
       * terdapat lebih dari satu detail dengan produk yang sama.
       *
       * Setiap produk hanya akan di-update satu kali.
       */
      const produkMap = new Map<
        number,
        {
          produkId: number;

          /**
           * Stok produk saat cancel dimulai.
           */
          stokSekarang: number;

          /**
           * Harga modal rata-rata produk saat cancel.
           */
          hargaModalRataRata: number;

          /**
           * Total stok yang sebelumnya ditambahkan
           * melalui stock opname.
           */
          totalPlus: number;

          /**
           * Total stok yang sebelumnya dikurangi
           * melalui stock opname.
           */
          totalMinus: number;

          /**
           * Total nilai stok plus.
           *
           * Digunakan untuk reverse weighted average.
           */
          totalNilaiPlus: number;
        }
      >();

      for (const detail of stockOpname.details) {
        /**
         * ------------------------------------------------------
         * SKIP JIKA TIDAK ADA PENYESUAIAN
         * ------------------------------------------------------
         */
        if (
          detail.stokFisik === null ||
          detail.selisih === null ||
          detail.selisih === 0
        ) {
          continue;
        }

        const jumlahPenyesuaian = Math.abs(detail.selisih);

        const existing = produkMap.get(detail.produkId);

        /**
         * ------------------------------------------------------
         * JIKA PRODUK SUDAH ADA
         * ------------------------------------------------------
         */
        if (existing) {
          /**
           * SELISIH PLUS
           */
          if (detail.selisih > 0) {
            existing.totalPlus += jumlahPenyesuaian;

            existing.totalNilaiPlus +=
              jumlahPenyesuaian * Number(detail.hargaModalSatuan ?? 0);
          }

          /**
           * SELISIH MINUS
           */
          if (detail.selisih < 0) {
            existing.totalMinus += jumlahPenyesuaian;
          }

          continue;
        }

        /**
         * ------------------------------------------------------
         * DATA AWAL PRODUK
         * ------------------------------------------------------
         */
        produkMap.set(detail.produkId, {
          produkId: detail.produkId,

          stokSekarang: detail.produk.stok,

          hargaModalRataRata: Number(detail.produk.hargaModalRataRata),

          totalPlus: detail.selisih > 0 ? jumlahPenyesuaian : 0,

          totalMinus: detail.selisih < 0 ? jumlahPenyesuaian : 0,

          totalNilaiPlus:
            detail.selisih > 0
              ? jumlahPenyesuaian * Number(detail.hargaModalSatuan ?? 0)
              : 0,
        });
      }

      /**
       * --------------------------------------------------------
       * 5. ROLLBACK STOK + HARGA MODAL
       * --------------------------------------------------------
       *
       * OPTIMASI:
       *
       * Sebelumnya satu produk dapat melakukan:
       *
       * UPDATE
       * ↓
       * SELECT
       * ↓
       * UPDATE
       *
       * Sekarang:
       *
       * HITUNG HASIL AKHIR
       * ↓
       * UPDATE SEKALI
       *
       * Alur bisnis tetap sama:
       *
       * 1. Rollback plus terlebih dahulu.
       * 2. Kemudian rollback minus.
       */
      for (const item of produkMap.values()) {
        /**
         * ------------------------------------------------------
         * DATA HASIL AKHIR
         * ------------------------------------------------------
         */
        let finalStock = item.stokSekarang;

        let finalAverageCost = item.hargaModalRataRata;

        /**
         * ======================================================
         * A. ROLLBACK STOK PLUS
         * ======================================================
         *
         * Saat posted:
         *
         * stok bertambah
         * harga modal dihitung weighted average
         *
         * Saat cancel:
         *
         * stok dikurangi kembali
         * harga modal dihitung mundur
         */
        if (item.totalPlus > 0) {
          /**
           * ----------------------------------------------------
           * VALIDASI STOK
           * ----------------------------------------------------
           */
          if (finalStock < item.totalPlus) {
            throw new AppError(
              `Stok produk ID ${item.produkId} tidak mencukupi untuk membatalkan stock opname.`,
              400,
              ["stok_tidak_mencukupi"],
            );
          }

          /**
           * ----------------------------------------------------
           * HARGA SATUAN PENYESUAIAN
           * ----------------------------------------------------
           *
           * Menggunakan rata-rata dari seluruh nilai
           * stok plus yang sebelumnya ditambahkan.
           */
          const cancelledUnitCost = item.totalNilaiPlus / item.totalPlus;

          /**
           * ----------------------------------------------------
           * REVERSE WEIGHTED AVERAGE
           * ----------------------------------------------------
           */
          const rollbackResult = this.calculateWeightedAverageAfterCancel({
            currentStock: finalStock,

            currentAverageCost: finalAverageCost,

            cancelledQuantity: item.totalPlus,

            cancelledUnitCost,
          });

          /**
           * ----------------------------------------------------
           * SIMPAN HASIL ROLLBACK PLUS
           * ----------------------------------------------------
           */
          finalStock = rollbackResult.stock;

          finalAverageCost = rollbackResult.averageCost;
        }

        /**
         * ======================================================
         * B. ROLLBACK STOK MINUS
         * ======================================================
         *
         * Saat posted:
         *
         * stok berkurang
         *
         * Saat cancel:
         *
         * stok ditambahkan kembali.
         *
         * Harga modal rata-rata tetap menggunakan hasil
         * setelah rollback plus.
         *
         * Jika tidak ada rollback plus, nilainya tetap
         * menggunakan harga modal awal.
         */
        if (item.totalMinus > 0) {
          finalStock += item.totalMinus;
        }

        /**
         * ----------------------------------------------------
         * UPDATE PRODUK SEKALI
         * ----------------------------------------------------
         */
        await tx.produk.update({
          where: {
            id: item.produkId,
          },

          data: {
            stok: finalStock,

            hargaModalRataRata: finalAverageCost,
          },
        });
      }

      /**
       * --------------------------------------------------------
       * 6. RESET DATA HASIL POSTING
       * --------------------------------------------------------
       *
       * Harga modal satuan dan total kerugian adalah
       * hasil dari proses posting sebelumnya.
       */
      await tx.stockOpnameDetail.updateMany({
        where: {
          stockOpnameId,
        },

        data: {
          hargaModalSatuan: null,

          totalKerugian: 0,
        },
      });

      /**
       * --------------------------------------------------------
       * 7. UPDATE STATUS STOCK OPNAME
       * --------------------------------------------------------
       *
       * Select tetap dipertahankan agar struktur response
       * service tidak berubah.
       */
      const stockOpnameResult = await tx.stockOpname.update({
        where: {
          id: stockOpnameId,
        },

        data: {
          status: status ?? STATUS_STOCK_OPNAME_TYPE.DRAFT,

          verifiedById: null,

          verifiedAt: null,

          alasanReject: null,
        },

        select: {
          ...this.select,

          adminOpname: {
            select: {
              id: true,

              nama: true,

              username: true,

              role: true,

              isActive: true,
            },
          },

          verifiedBy: {
            select: {
              id: true,

              nama: true,

              username: true,

              role: true,

              isActive: true,
            },
          },

          details: {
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
          },

          riwayat: {
            select: {
              id: true,

              stockOpnameId: true,

              authorId: true,

              status: true,

              keterangan: true,

              createdAt: true,

              updatedAt: true,

              author: {
                select: {
                  id: true,

                  nama: true,

                  username: true,

                  role: true,

                  isActive: true,
                },
              },
            },

            orderBy: {
              createdAt: "desc",
            },
          },
        },
      });

      /**
       * --------------------------------------------------------
       * 8. RETURN DATA MINIMAL UNTUK PROSES SETELAH COMMIT
       * --------------------------------------------------------
       *
       * produkIds dikembalikan agar query stok terbaru
       * dan notifikasi dapat dilakukan di luar transaction.
       */
      return {
        stockOpnameResult,

        produkIds: [...produkMap.keys()],
      };
    });

    /**
     * ============================================================
     * 9. VALIDASI RESULT
     * ============================================================
     */
    if (!result) {
      return null;
    }

    /**
     * ============================================================
     * 10. AMBIL STOK PRODUK TERBARU
     * ============================================================
     *
     * Dilakukan SETELAH transaction berhasil commit.
     *
     * Tidak perlu menahan transaction hanya untuk
     * mengambil data notifikasi.
     */
    if (result.produkIds.length > 0) {
      const produkTerbaru = await prisma.produk.findMany({
        where: {
          id: {
            in: result.produkIds,
          },
        },

        select: {
          id: true,

          stok: true,

          stokMinimum: true,
        },
      });

      /**
       * ==========================================================
       * 11. PUSH NOTIFIKASI PRODUK
       * ==========================================================
       *
       * Dilakukan setelah transaction selesai.
       */
      await NotifikasiProdukServices.pushNotifikasiRaw(
        produkTerbaru.map((item) => ({
          produkId: item.id,

          stokCurrent: item.stok,

          stokMinimum: item.stokMinimum,
        })),
      );
    }

    /**
     * ============================================================
     * 12. RESPONSE MAPPING
     * ============================================================
     */
    const stockOpnameResult = result.stockOpnameResult;

    return {
      ...stockOpnameResult,

      adminOpname: {
        ...stockOpnameResult.adminOpname,

        role: stockOpnameResult.adminOpname.role as ROLE_INTERNAL_TYPE,
      },

      verifiedBy: stockOpnameResult.verifiedBy
        ? {
            ...stockOpnameResult.verifiedBy,

            role: stockOpnameResult.verifiedBy.role as ROLE_INTERNAL_TYPE,
          }
        : null,

      status: stockOpnameResult.status as STATUS_STOCK_OPNAME_TYPE,

      riwayat: stockOpnameResult.riwayat.map((item) => ({
        ...item,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,

        author: {
          ...item.author,

          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
      })),
    };
  }

  // ============================================================
  // UPDATE STATUS
  // ============================================================

  static async updateStatus(params: {
    id: number;

    status: STATUS_STOCK_OPNAME_TYPE;

    verifiedById?: number | null;

    alasanReject?: string | null;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseStockOpnameType | null> {
    const { id, status, verifiedById, alasanReject, tx } = params;

    const db = tx ?? prisma;

    const result = await db.stockOpname.update({
      where: {
        id,
      },

      data: {
        status,

        /**
         * APPROVED memiliki data verifier.
         */
        ...(status === STATUS_STOCK_OPNAME_TYPE.APPROVED &&
          verifiedById && {
            verifiedById,
            verifiedAt: new Date(),
            alasanReject: null,
          }),

        /**
         * REJECTED menyimpan alasan reject.
         */
        ...(status === STATUS_STOCK_OPNAME_TYPE.REJECTED && {
          verifiedById: null,
          verifiedAt: null,
          alasanReject: alasanReject ?? null,
        }),

        /**
         * DRAFT / PENDING tidak memiliki verifier.
         */
        ...(status === STATUS_STOCK_OPNAME_TYPE.DRAFT ||
        status === STATUS_STOCK_OPNAME_TYPE.PENDING
          ? {
              verifiedById: null,
              verifiedAt: null,
              alasanReject: null,
            }
          : {}),
      },

      select: {
        ...this.select,

        adminOpname: {
          select: {
            id: true,
            nama: true,
            username: true,
          },
        },

        verifiedBy: {
          select: {
            id: true,
            nama: true,
            username: true,
          },
        },
      },
    });

    return {
      ...result,

      status: result.status as STATUS_STOCK_OPNAME_TYPE,
    };
  }
}
