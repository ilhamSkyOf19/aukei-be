import dayjs from "dayjs";

// ==================================================
// STOCK OPNAME SERVICES
// ==================================================

import { Prisma } from "../../generated/prisma/client";
import {
  CreateStockOpnameType,
  PostedStockOpnameForServiceType,
  ResponseStockOpnameType,
  ResponseStockOpnameWithDetailType,
  ResponseStockOpnameWithMetaType,
  UpdateStockOpnameType,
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
import { FindStockOpnameDetailType } from "../models/stokOpnameDetail.model";
import { AppError } from "../types/response.type";
import { NotifikasiProdukServices } from "./notifikasiProduk.service";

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

  // ==================================================
  // CREATE
  // ==================================================

  static async create(
    req: CreateStockOpnameType & {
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
    req: UpdateStockOpnameType;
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
    };

    const totalData = await prisma.stockOpname.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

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

    return {
      data: result.map((item) => ({
        ...item,

        countDetailStockOpname: item.details.length,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,
      })),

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

    const totalData = await prisma.stockOpname.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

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
        some: {
          authorId,
        },
      },
    };

    const totalData = await prisma.stockOpname.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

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

    return {
      data: result.map((item) => ({
        ...item,

        countDetailStockOpname: item.details.length,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,
      })),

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
  ): Promise<ResponseStockOpnameWithDetailType | null> {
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
              },
            },
          },

          orderBy: {
            createdAt: "asc",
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

    return {
      ...result,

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

      details: result.details.map((item) => ({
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
        },
      })),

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

  // ============================================================
  // POSTED STOCK OPNAME
  // ============================================================

  static async posted(params: {
    stockOpnameId: number;
    verifiedById: number;
  }): Promise<ResponseStockOpnameWithDetailType | null> {
    const { stockOpnameId, verifiedById } = params;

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

      if (!stockOpname) {
        throw new AppError("Stock opname tidak ditemukan.", 404, [
          "stock_opname_tidak_ditemukan",
        ]);
      }

      /**
       * --------------------------------------------------------
       * 2. VALIDASI STATUS
       * --------------------------------------------------------
       *
       * Hanya DRAFT atau REJECTED
       * yang dapat diposting.
       *
       * --------------------------------------------------------
       */
      if (
        ![
          STATUS_STOCK_OPNAME_TYPE.DRAFT,
          STATUS_STOCK_OPNAME_TYPE.REJECTED,
        ].includes(stockOpname.status as STATUS_STOCK_OPNAME_TYPE)
      ) {
        throw new AppError(
          "Stock opname tidak dapat diposting pada status saat ini.",
          400,
          ["status_stock_opname_tidak_valid"],
        );
      }

      /**
       * --------------------------------------------------------
       * 3. VALIDASI DETAIL
       * --------------------------------------------------------
       */
      if (!stockOpname.details.length) {
        throw new AppError("Detail stock opname belum tersedia.", 400, [
          "detail_stock_opname_kosong",
        ]);
      }

      /**
       * --------------------------------------------------------
       * 4. UPDATE PRODUK + DETAIL STOCK OPNAME
       * --------------------------------------------------------
       */
      for (const detail of stockOpname.details) {
        /**
         * Pastikan stok fisik sudah diisi.
         */
        if (detail.stokFisik === null) {
          throw new AppError(
            `Stok fisik produk ID ${detail.produkId} belum diisi.`,
            400,
            ["stok_fisik_belum_diisi"],
          );
        }

        /**
         * ------------------------------------------------------
         * HITUNG SELISIH ULANG
         * ------------------------------------------------------
         *
         * Jangan terlalu percaya data lama.
         * Karena data bisa saja pernah berubah.
         *
         * selisih = stokFisik - stokSistem
         *
         * ------------------------------------------------------
         */
        const selisih = detail.stokFisik - detail.stokSistem;

        const jumlahPenyesuaian = Math.abs(selisih);

        /**
         * ------------------------------------------------------
         * AMBIL HARGA MODAL SAAT POSTING
         * ------------------------------------------------------
         *
         * Ini disimpan sebagai snapshot.
         *
         * ------------------------------------------------------
         */
        const hargaModalSatuan = Number(detail.produk.hargaModalRataRata);

        /**
         * ------------------------------------------------------
         * DEFAULT DATA DETAIL
         * ------------------------------------------------------
         */
        let jenisPenyesuaian: JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null = null;

        let totalKerugian = 0;

        /**
         * ------------------------------------------------------
         * SELISIH POSITIF
         * ------------------------------------------------------
         *
         * stokFisik > stokSistem
         *
         * Contoh:
         *
         * Sistem : 10
         * Fisik  : 15
         *
         * Selisih: +5
         *
         * Produk:
         * stok +5
         *
         * ------------------------------------------------------
         */
        if (selisih > 0) {
          await tx.produk.update({
            where: {
              id: detail.produkId,
            },

            data: {
              stok: {
                increment: jumlahPenyesuaian,
              },
            },
          });

          /**
           * Penambahan stok bukan kerugian.
           *
           * Sesuaikan enum ini dengan enum
           * JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE kamu.
           */
          jenisPenyesuaian =
            JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.TIDAK_MASUK_KERUGIAN;
        }

        /**
         * ------------------------------------------------------
         * SELISIH NEGATIF
         * ------------------------------------------------------
         *
         * stokFisik < stokSistem
         *
         * Contoh:
         *
         * Sistem : 10
         * Fisik  : 7
         *
         * Selisih: -3
         *
         * Produk:
         * stok -3
         *
         * ------------------------------------------------------
         */
        if (selisih < 0) {
          /**
           * ----------------------------------------------------
           * VALIDASI STOK PRODUK
           * ----------------------------------------------------
           *
           * Stok saat ini mungkin sudah berubah
           * sejak opname dibuat.
           *
           * ----------------------------------------------------
           */
          if (detail.produk.stok < jumlahPenyesuaian) {
            throw new AppError(
              `Stok produk ID ${detail.produkId} tidak mencukupi untuk penyesuaian stock opname.`,
              400,
              ["stok_tidak_mencukupi"],
            );
          }

          await tx.produk.update({
            where: {
              id: detail.produkId,
            },

            data: {
              stok: {
                decrement: jumlahPenyesuaian,
              },
            },
          });

          /**
           * Selisih stok berkurang
           * dicatat sebagai kerugian persediaan.
           */
          jenisPenyesuaian = JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE.MASUK_KERUGIAN;

          totalKerugian = jumlahPenyesuaian * hargaModalSatuan;
        }

        /**
         * ------------------------------------------------------
         * SELISIH SESUAI
         * ------------------------------------------------------
         *
         * Tidak ada perubahan stok.
         *
         * ------------------------------------------------------
         */
        if (selisih === 0) {
          jenisPenyesuaian = null;

          totalKerugian = 0;
        }

        /**
         * ------------------------------------------------------
         * UPDATE DETAIL
         * ------------------------------------------------------
         */
        await tx.stockOpnameDetail.update({
          where: {
            id: detail.id,
          },

          data: {
            selisih,

            status:
              selisih === 0
                ? STATUS_DETAIL_STOCK_OPNAME_TYPE.SESUAI
                : STATUS_DETAIL_STOCK_OPNAME_TYPE.SELISIH,

            jenisPenyesuaian,

            hargaModalSatuan: hargaModalSatuan,

            totalKerugian,
          },
        });
      }

      /**
       * --------------------------------------------------------
       * 5. UPDATE STATUS STOCK OPNAME
       * --------------------------------------------------------
       */
      await tx.stockOpname.update({
        where: {
          id: stockOpnameId,
        },

        data: {
          status: STATUS_STOCK_OPNAME_TYPE.APPROVED,

          verifiedById,

          verifiedAt: new Date(),

          alasanReject: null,
        },
      });

      /**
       * --------------------------------------------------------
       * 6. AMBIL DATA TERBARU
       * --------------------------------------------------------
       */
      const findStockOpname = await tx.stockOpname.findUnique({
        where: {
          id: stockOpnameId,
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
       * 4. AMBIL STOK PRODUK TERBARU
       * --------------------------------------------------------
       *
       * Setelah rollback selesai, ambil stok aktual
       * untuk sinkronisasi notifikasi produk.
       * --------------------------------------------------------
       */
      const produkIds = [
        ...new Set(stockOpname.details.map((item) => item.produkId)),
      ];

      const produkTerbaru = await tx.produk.findMany({
        where: {
          id: {
            in: produkIds,
          },
        },

        select: {
          id: true,
          stok: true,
          stokMinimum: true,
        },
      });

      /**
       * --------------------------------------------------------
       * 5. PUSH NOTIFIKASI PRODUK
       * --------------------------------------------------------
       */
      await NotifikasiProdukServices.pushNotifikasiRaw(
        produkTerbaru.map((item) => ({
          produkId: item.id,
          stokCurrent: item.stok,
          stokMinimum: item.stokMinimum,
        })),
        tx,
      );

      return findStockOpname;
    });

    if (!result) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 7. RESPONSE MAPPING
     * --------------------------------------------------------
     */
    return {
      ...result,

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

      details: result.details.map((item) => ({
        ...item,

        status: item.status as STATUS_DETAIL_STOCK_OPNAME_TYPE,

        jenisPenyesuaian:
          item.jenisPenyesuaian as JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null,

        hargaModalSatuan:
          item.hargaModalSatuan !== null ? Number(item.hargaModalSatuan) : null,

        totalKerugian: Number(item.totalKerugian),
      })),

      riwayat: result.riwayat.map((item) => ({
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
                },
              },
            },
          },
        },
      });

      if (!stockOpname) {
        return null;
      }

      /**
       * --------------------------------------------------------
       * 2. VALIDASI STATUS
       * --------------------------------------------------------
       */
      if (stockOpname.status !== STATUS_STOCK_OPNAME_TYPE.APPROVED) {
        throw new AppError("Stock opname belum diposting.", 400, [
          "stock_opname_belum_posted",
        ]);
      }

      /**
       * --------------------------------------------------------
       * 3. ROLLBACK STOK PRODUK
       * --------------------------------------------------------
       */
      for (const detail of stockOpname.details) {
        if (
          detail.stokFisik === null ||
          detail.selisih === null ||
          detail.selisih === 0
        ) {
          continue;
        }

        const jumlahPenyesuaian = Math.abs(detail.selisih);

        /**
         * ------------------------------------------------------
         * SELISIH POSITIF
         *
         * Saat posted:
         * stok bertambah
         *
         * Saat cancel:
         * stok dikurangi
         * ------------------------------------------------------
         */
        if (detail.selisih > 0) {
          if (detail.produk.stok < jumlahPenyesuaian) {
            throw new AppError(
              `Stok produk ID ${detail.produkId} tidak mencukupi untuk membatalkan stock opname.`,
              400,
              ["stok_tidak_mencukupi"],
            );
          }

          await tx.produk.update({
            where: {
              id: detail.produkId,
            },

            data: {
              stok: {
                decrement: jumlahPenyesuaian,
              },
            },
          });

          continue;
        }

        /**
         * ------------------------------------------------------
         * SELISIH NEGATIF
         *
         * Saat posted:
         * stok berkurang
         *
         * Saat cancel:
         * stok ditambahkan kembali
         * ------------------------------------------------------
         */
        if (detail.selisih < 0) {
          await tx.produk.update({
            where: {
              id: detail.produkId,
            },

            data: {
              stok: {
                increment: jumlahPenyesuaian,
              },
            },
          });
        }
      }

      /**
       * --------------------------------------------------------
       * 4. RESET DATA HASIL POSTING
       * --------------------------------------------------------
       */
      await tx.stockOpnameDetail.updateMany({
        where: {
          stockOpnameId,
        },

        data: {
          jenisPenyesuaian: null,

          hargaModalSatuan: null,

          totalKerugian: 0,
        },
      });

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
       * 4. AMBIL STOK PRODUK TERBARU
       * --------------------------------------------------------
       *
       * Setelah rollback selesai, ambil stok aktual
       * untuk sinkronisasi notifikasi produk.
       * --------------------------------------------------------
       */
      const produkIds = [
        ...new Set(stockOpname.details.map((item) => item.produkId)),
      ];

      const produkTerbaru = await tx.produk.findMany({
        where: {
          id: {
            in: produkIds,
          },
        },

        select: {
          id: true,
          stok: true,
          stokMinimum: true,
        },
      });

      /**
       * --------------------------------------------------------
       * 5. PUSH NOTIFIKASI PRODUK
       * --------------------------------------------------------
       */
      await NotifikasiProdukServices.pushNotifikasiRaw(
        produkTerbaru.map((item) => ({
          produkId: item.id,
          stokCurrent: item.stok,
          stokMinimum: item.stokMinimum,
        })),
        tx,
      );

      return stockOpnameResult;
    });

    /**
     * --------------------------------------------------------
     * 6. VALIDASI RESULT
     * --------------------------------------------------------
     */
    if (!result) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 7. RESPONSE MAPPING
     * --------------------------------------------------------
     */
    return {
      ...result,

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

      status: result.status as STATUS_STOCK_OPNAME_TYPE,

      riwayat: result.riwayat.map((item) => ({
        ...item,

        status: item.status as STATUS_STOCK_OPNAME_TYPE,

        author: {
          ...item.author,

          role: item.author.role as ROLE_INTERNAL_TYPE,
        },
      })),

      details: result.details.map((item) => ({
        ...item,

        status: item.status as STATUS_DETAIL_STOCK_OPNAME_TYPE,

        jenisPenyesuaian:
          item.jenisPenyesuaian as JENIS_PENYESUAIAN_STOCK_OPNAME_TYPE | null,

        hargaModalSatuan:
          item.hargaModalSatuan !== null ? Number(item.hargaModalSatuan) : null,

        totalKerugian: Number(item.totalKerugian),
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
