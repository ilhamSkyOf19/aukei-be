import dayjs from "dayjs";
import prisma from "../libs/prisma";
import {
  KODE_REFERENSI_PREFIX,
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import {
  CreateBarangMasukType,
  ResponseBarangMasukWithDetailType,
  ResponseBarangMasukType,
  ResponseBarangMasukWithMetaType,
  toResponseBarangMasuk,
  UpdateBarangMasukType,
  toResponseBarangMasukWithDetail,
  PostedBarangMasukForServiceType,
} from "../models/barangMasuk.model";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { Prisma } from "../../generated/prisma/client";
import { generateImgUrl } from "../utils/utils";
import { AppError } from "../types/response.type";

export class BarangMasukServices {
  private static select = {
    id: true,
    kodeReferensi: true,
    tanggalMasuk: true,
    keterangan: true,
    postedAt: true,
    createdAt: true,
    status: true,
    updatedAt: true,
    totalNilai: true,
  };

  private static isSameNumber(
    a: number,
    b: number,
    tolerance = 0.000001,
  ): boolean {
    return Math.abs(a - b) < tolerance;
  }

  static async recalculateTotalNilai(params: { id: number }): Promise<number> {
    const { id } = params;

    const details = await prisma.detailBarangMasuk.findMany({
      where: {
        barangMasukId: id,
      },
      select: {
        hargaBeli: true,
        totalItem: true,
      },
    });

    const totalNilai = details.reduce(
      (total, detail) => total + detail.hargaBeli * detail.totalItem,
      0,
    );

    await prisma.barangMasuk.update({
      where: {
        id,
      },
      data: {
        totalNilai,
      },
    });

    return totalNilai;
  }

  private static calculateWeightedAverageCost(params: {
    details: Array<{
      hargaBeli: number | Prisma.Decimal;
      totalItem: number;
    }>;
  }): number {
    const { details } = params;

    if (details.length === 0) {
      return 0;
    }

    let totalStock = 0;
    let totalStockValue = 0;

    for (const detail of details) {
      if (detail.totalItem <= 0) {
        continue;
      }

      const hargaBeli = Number(detail.hargaBeli);

      totalStock += detail.totalItem;

      totalStockValue += detail.totalItem * hargaBeli;
    }

    if (totalStock <= 0) {
      return 0;
    }

    return totalStockValue / totalStock;
  }

  /**
   * ============================================================
   * FIND LAST BARANG MASUK TODAY
   * ============================================================
   */
  static async findLastTodayBarangMasuk(): Promise<{
    lastNumber: number;
  } | null> {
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

  /**
   * ============================================================
   * GET STATUS BY ID
   * ============================================================
   */
  static async getStatusById(
    id: number,
  ): Promise<STATUS_INVENTORI_TYPE | null> {
    const result = await prisma.barangMasuk.findUnique({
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

  /**
   * ============================================================
   * CREATE
   * ============================================================
   */
  static async create(
    req: CreateBarangMasukType & {
      customKodeReferensi?: string;
      ownerAuthorId?: number;
      status?: STATUS_INVENTORI_TYPE;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukType | null> {
    const { customKodeReferensi, ...data } = req;

    const today = dayjs().format("YYYYMMDD");

    const result = await (tx ?? prisma).barangMasuk.create({
      data: {
        ...data,
        ownerAuthorId: req.ownerAuthorId ?? null,
        kodeReferensi:
          customKodeReferensi ??
          `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.BARANG_MASUK}-${today}-${req.kodeReferensi}`,
      },
      select: this.select,
    });

    return toResponseBarangMasuk({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
    });
  }

  /**
   * ============================================================
   * UPDATE
   * ============================================================
   */
  static async update(params: {
    id: number;
    req: UpdateBarangMasukType;
  }): Promise<ResponseBarangMasukType | null> {
    const { id, req } = params;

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
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
    });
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
  ): Promise<ResponseBarangMasukWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, endDate, startDate } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.BarangMasukWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDate || endDate) && {
        tanggalMasuk: {
          ...(startDate && {
            gte: startDate,
          }),
          ...(endDate && {
            lte: endDate,
          }),
        },
      }),

      riwayatPengajuanBarangs: {
        none: {},
      },
    };

    const totalData = await prisma.barangMasuk.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.barangMasuk.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        ...this.select,

        detailBarangMasuks: {
          select: {
            id: true,
          },
        },
      },

      orderBy: {
        tanggalMasuk: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        countDetailBarangMasuk: item.detailBarangMasuks.length,
        status: item.status as STATUS_INVENTORI_TYPE,
        totalNilai: Number(item.totalNilai),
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
  ): Promise<ResponseBarangMasukWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, endDate, startDate } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.BarangMasukWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDate || endDate) && {
        tanggalMasuk: {
          ...(startDate && {
            gte: startDate,
          }),
          ...(endDate && {
            lte: endDate,
          }),
        },
      }),

      riwayatPengajuanBarangs: {
        some: {
          status: {
            notIn: [STATUS_INVENTORI_TYPE.DRAFT],
          },
        },
      },
    };

    const totalData = await prisma.barangMasuk.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.barangMasuk.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        ...this.select,

        detailBarangMasuks: {
          select: {
            id: true,
          },
        },

        riwayatPengajuanBarangs: {
          select: {
            createdAt: true,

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
        },
      },

      orderBy: {
        tanggalMasuk: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => {
        const author = item.riwayatPengajuanBarangs.find(
          (riwayat) => riwayat.author.role === ROLE_INTERNAL_TYPE.KASIR,
        )?.author;

        return {
          ...item,

          tanggalDiajukan:
            item.riwayatPengajuanBarangs.find(
              (riwayat) => riwayat.author.role === ROLE_INTERNAL_TYPE.KASIR,
            )?.createdAt ?? undefined,

          countDetailBarangMasuk: item.detailBarangMasuks.length,

          status: item.status as STATUS_INVENTORI_TYPE,

          totalNilai: Number(item.totalNilai),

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
  }): Promise<ResponseBarangMasukWithMetaType | null> {
    const {
      authorId,
      query: { page = 1, limit = 8, search, sort, endDate, startDate },
    } = params;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.BarangMasukWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDate || endDate) && {
        tanggalMasuk: {
          ...(startDate && {
            gte: startDate,
          }),
          ...(endDate && {
            lte: endDate,
          }),
        },
      }),

      riwayatPengajuanBarangs: {
        some: {
          authorId,
        },
      },
    };

    const totalData = await prisma.barangMasuk.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.barangMasuk.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      select: {
        ...this.select,

        detailBarangMasuks: {
          select: {
            id: true,
          },
        },
      },

      orderBy: {
        tanggalMasuk: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,
        countDetailBarangMasuk: item.detailBarangMasuks.length,
        status: item.status as STATUS_INVENTORI_TYPE,
        totalNilai: Number(item.totalNilai),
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
   * FIND DETAIL
   * ============================================================
   */
  static async findDetail(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    const result = await (tx ?? prisma).barangMasuk.findUnique({
      where: {
        id,
      },

      select: {
        ...this.select,

        ownerAuthor: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },

        riwayatPengajuanBarangs: {
          where: {
            status: {
              in: [STATUS_INVENTORI_TYPE.PENDING, STATUS_INVENTORI_TYPE.DRAFT],
            },
          },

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
            createdAt: "desc",
          },

          take: 1,
        },

        detailBarangMasuks: {
          orderBy: {
            createdAt: "desc",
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
        },
      },
    });

    if (!result) {
      return null;
    }

    const author = result.riwayatPengajuanBarangs.find(
      (item) => item.author.role === ROLE_INTERNAL_TYPE.KASIR,
    )?.author;

    const tanggalDiajukan = result.riwayatPengajuanBarangs.find(
      (item) => item.status === STATUS_INVENTORI_TYPE.PENDING,
    )?.createdAt;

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

      ownerAuthor: result.ownerAuthor
        ? {
            ...result.ownerAuthor,
            role: result.ownerAuthor.role as ROLE_INTERNAL_TYPE,
          }
        : null,

      tanggalDiajukan,

      author: author
        ? {
            id: author.id,
            nama: author.nama,
            username: author.username,
            isActive: author.isActive,
          }
        : undefined,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),

      detailBarangMasuks: result.detailBarangMasuks.map((item) => ({
        ...item,

        jumlahStok: item.totalItem,

        produk: {
          ...item.produk,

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
    });
  }

  /**
   * ============================================================
   * FIND MANY BY IDS
   * ============================================================
   */
  static async findManyByIds(
    ids: number[],
  ): Promise<ResponseBarangMasukType[] | null> {
    const result = await prisma.barangMasuk.findMany({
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

    return result.map((item) =>
      toResponseBarangMasuk({
        ...item,
        totalNilai: Number(item.totalNilai),
        status: item.status as STATUS_INVENTORI_TYPE,
      }),
    );
  }

  /**
   * ============================================================
   * UPDATE STATUS
   * ============================================================
   */
  static async updateStatus(params: {
    id: number;
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "CANCELLED">;
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangMasukType | null> {
    const { id, status, tx } = params;

    const result = await (tx ?? prisma).barangMasuk.update({
      where: {
        id,
      },

      data: {
        status,
      },

      select: this.select,
    });

    if (!result) {
      return null;
    }

    return toResponseBarangMasuk({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
    });
  }

  /**
   * ============================================================
   * POSTED
   * ============================================================
   *
   * Flow:
   *
   * 1. Validasi barang masuk.
   * 2. Ambil detail aktual dari database.
   * 3. Hitung quantity barang masuk.
   * 4. Update stok produk.
   * 5. Hitung weighted average cost.
   * 6. Update harga beli terakhir.
   * 7. POSTED barang masuk.
   *
   * Tidak ada:
   * - sisaStok
   * - batch FIFO
   * - TransactionDetailFifo
   */
  static async posted(
    req: PostedBarangMasukForServiceType,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    const { barangMasukId, status } = req;

    const result = await prisma.$transaction(async (tx) => {
      /**
       * --------------------------------------------------------
       * 1. AMBIL BARANG MASUK + DETAIL AKTUAL
       * --------------------------------------------------------
       */
      const barangMasuk = await tx.barangMasuk.findUnique({
        where: {
          id: barangMasukId,
        },

        select: {
          id: true,
          status: true,

          detailBarangMasuks: {
            select: {
              id: true,
              produkId: true,
              hargaBeli: true,
              totalItem: true,
            },
          },
        },
      });

      if (!barangMasuk) {
        throw new AppError("Barang masuk tidak ditemukan.", 404, [
          "barang_masuk_tidak_ditemukan",
        ]);
      }

      /**
       * --------------------------------------------------------
       * 2. UPDATE STATUS BARANG MASUK
       * --------------------------------------------------------
       */
      await tx.barangMasuk.update({
        where: {
          id: barangMasukId,
        },

        data: {
          status,
          postedAt: new Date(),
        },
      });

      /**
       * --------------------------------------------------------
       * 3. UPDATE PRODUK
       * --------------------------------------------------------
       *
       * hargaModalRataRata dihitung ulang berdasarkan seluruh
       * histori BarangMasuk yang sudah POSTED.
       *
       * hargaModalRataRata lama TIDAK digunakan sebagai
       * referensi perhitungan.
       * --------------------------------------------------------
       */
      for (const detail of barangMasuk.detailBarangMasuks) {
        if (detail.totalItem <= 0) {
          continue;
        }

        /**
         * ------------------------------------------------------
         * Ambil produk.
         *
         * hargaModalRataRata lama hanya diambil untuk
         * membandingkan hasil akhir.
         * ------------------------------------------------------
         */
        const produk = await tx.produk.findUnique({
          where: {
            id: detail.produkId,
          },

          select: {
            id: true,
            stok: true,
            hargaModalRataRata: true,
          },
        });

        if (!produk) {
          throw new AppError(
            `Produk dengan ID ${detail.produkId} tidak ditemukan.`,
            404,
            ["produk_tidak_ditemukan"],
          );
        }

        /**
         * ------------------------------------------------------
         * Ambil seluruh histori BarangMasuk yang POSTED.
         *
         * BarangMasuk saat ini sudah diubah menjadi POSTED,
         * sehingga otomatis ikut dihitung.
         * ------------------------------------------------------
         */
        const postedDetails = await tx.detailBarangMasuk.findMany({
          where: {
            produkId: detail.produkId,

            barangMasuk: {
              status: STATUS_INVENTORI_TYPE.POSTED,
            },
          },

          select: {
            hargaBeli: true,
            totalItem: true,
          },
        });

        /**
         * ------------------------------------------------------
         * HITUNG ULANG WEIGHTED AVERAGE
         * ------------------------------------------------------
         */
        const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
          details: postedDetails,
        });

        /**
         * ------------------------------------------------------
         * CEK APAKAH HARGA MODAL BERUBAH
         * ------------------------------------------------------
         *
         * Nilai lama tidak digunakan dalam perhitungan.
         *
         * Hanya digunakan untuk membandingkan hasil.
         * ------------------------------------------------------
         */
        const hargaModalLama = Number(produk.hargaModalRataRata);

        const hargaModalBerubah = !this.isSameNumber(
          hargaModalLama,
          hargaModalRataRataBaru,
        );

        /**
         * ------------------------------------------------------
         * UPDATE PRODUK
         * ------------------------------------------------------
         *
         * Stok dan hargaBeliTerakhir tetap di-update.
         *
         * hargaModalRataRata hanya di-update apabila nilainya
         * benar-benar berubah.
         * ------------------------------------------------------
         */
        await tx.produk.update({
          where: {
            id: produk.id,
          },

          data: {
            stok: {
              increment: detail.totalItem,
            },

            hargaBeliTerakhir: detail.hargaBeli,

            ...(hargaModalBerubah && {
              hargaModalRataRata: hargaModalRataRataBaru,
            }),
          },
        });
      }

      /**
       * --------------------------------------------------------
       * 4. AMBIL BARANG MASUK TERBARU
       * --------------------------------------------------------
       */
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
                  hargaBeliTerakhir: true,
                  hargaModalRataRata: true,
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

      if (!findBarangMasuk) {
        return null;
      }

      /**
       * --------------------------------------------------------
       * 5. GENERATE IMAGE URL
       * --------------------------------------------------------
       */
      findBarangMasuk.detailBarangMasuks.forEach((item) => {
        if (item.produk.img) {
          item.produk.img = generateImgUrl({
            filename: item.produk.img,
            folderPath: "produk",
          });
        }
      });

      return findBarangMasuk;
    });

    if (!result) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 6. TRANSFORM RESPONSE
     * --------------------------------------------------------
     */
    return toResponseBarangMasukWithDetail({
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),

      detailBarangMasuks: result.detailBarangMasuks.map((item) => ({
        ...item,

        stokMinimum: item.produk.stokMinimum,

        jumlahStok: item.jumlahBox * item.isiPerBox,

        produk: {
          ...item.produk,

          hargaBeli: item.hargaBeli,

          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  /**
   * ============================================================
   * POSTED TX
   * ============================================================
   *
   * Versi yang menerima Prisma.TransactionClient.
   *
   * Behavior harus sama dengan posted().
   */
  static async postedTx(
    req: PostedBarangMasukForServiceType,
    tx: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    const { barangMasukId, status } = req;

    /**
     * --------------------------------------------------------
     * 1. AMBIL BARANG MASUK + DETAIL AKTUAL
     * --------------------------------------------------------
     */
    const barangMasuk = await tx.barangMasuk.findUnique({
      where: {
        id: barangMasukId,
      },

      select: {
        id: true,
        status: true,

        detailBarangMasuks: {
          select: {
            id: true,
            produkId: true,
            hargaBeli: true,
            totalItem: true,
          },
        },
      },
    });

    if (!barangMasuk) {
      throw new AppError("Barang masuk tidak ditemukan.", 404, [
        "barang_masuk_tidak_ditemukan",
      ]);
    }

    /**
     * --------------------------------------------------------
     * 2. UPDATE STATUS
     * --------------------------------------------------------
     *
     * BarangMasuk diubah menjadi POSTED terlebih dahulu
     * supaya transaksi ini ikut masuk ke histori perhitungan.
     * --------------------------------------------------------
     */
    await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },

      data: {
        status,
        postedAt: new Date(),
      },
    });

    /**
     * --------------------------------------------------------
     * 3. UPDATE STOK + HITUNG ULANG WEIGHTED AVERAGE
     * --------------------------------------------------------
     */
    for (const detail of barangMasuk.detailBarangMasuks) {
      if (detail.totalItem <= 0) {
        continue;
      }

      /**
       * ------------------------------------------------------
       * Ambil produk.
       *
       * hargaModalRataRata lama hanya digunakan sebagai
       * pembanding, BUKAN sebagai dasar perhitungan.
       * ------------------------------------------------------
       */
      const produk = await tx.produk.findUnique({
        where: {
          id: detail.produkId,
        },

        select: {
          id: true,
          stok: true,
          hargaModalRataRata: true,
        },
      });

      if (!produk) {
        throw new AppError(
          `Produk dengan ID ${detail.produkId} tidak ditemukan.`,
          404,
          ["produk_tidak_ditemukan"],
        );
      }

      /**
       * ------------------------------------------------------
       * 4. AMBIL SELURUH HISTORI POSTED
       * ------------------------------------------------------
       *
       * Karena status BarangMasuk sudah diubah menjadi POSTED,
       * BarangMasuk saat ini otomatis ikut dalam perhitungan.
       * ------------------------------------------------------
       */
      const postedDetails = await tx.detailBarangMasuk.findMany({
        where: {
          produkId: detail.produkId,

          barangMasuk: {
            status: STATUS_INVENTORI_TYPE.POSTED,
          },
        },

        select: {
          hargaBeli: true,
          totalItem: true,
        },
      });

      /**
       * ------------------------------------------------------
       * 5. HITUNG ULANG WEIGHTED AVERAGE
       * ------------------------------------------------------
       *
       * Tidak menggunakan hargaModalRataRata lama.
       * ------------------------------------------------------
       */
      const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
        details: postedDetails,
      });

      /**
       * ------------------------------------------------------
       * 6. CEK APAKAH HARGA MODAL BERUBAH
       * ------------------------------------------------------
       */
      const hargaModalLama = Number(produk.hargaModalRataRata);

      const hargaModalBerubah = !this.isSameNumber(
        hargaModalLama,
        hargaModalRataRataBaru,
      );

      /**
       * ------------------------------------------------------
       * 7. UPDATE PRODUK
       * ------------------------------------------------------
       *
       * Stok tetap bertambah.
       * hargaBeliTerakhir tetap mengikuti barang masuk.
       *
       * hargaModalRataRata hanya di-update apabila hasil
       * perhitungan memang berbeda dari nilai sebelumnya.
       * ------------------------------------------------------
       */
      await tx.produk.update({
        where: {
          id: produk.id,
        },

        data: {
          stok: {
            increment: detail.totalItem,
          },

          hargaBeliTerakhir: detail.hargaBeli,

          ...(hargaModalBerubah && {
            hargaModalRataRata: hargaModalRataRataBaru,
          }),
        },
      });
    }

    /**
     * --------------------------------------------------------
     * 8. AMBIL DATA TERBARU
     * --------------------------------------------------------
     */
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
                hargaBeliTerakhir: true,
                hargaModalRataRata: true,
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

    if (!findBarangMasuk) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 9. GENERATE IMAGE URL
     * --------------------------------------------------------
     */
    findBarangMasuk.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    /**
     * --------------------------------------------------------
     * 10. RESPONSE
     * --------------------------------------------------------
     */
    return toResponseBarangMasukWithDetail({
      ...findBarangMasuk,

      status: findBarangMasuk.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(findBarangMasuk.totalNilai),

      detailBarangMasuks: findBarangMasuk.detailBarangMasuks.map((item) => ({
        ...item,

        stokMinimum: item.produk.stokMinimum,

        jumlahStok: item.jumlahBox * item.isiPerBox,

        produk: {
          ...item.produk,

          hargaBeli: item.hargaBeli,

          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  /**
   * ============================================================
   * CANCEL POSTED
   * ============================================================
   *
   * Tidak menggunakan FIFO.
   *
   * Untuk setiap produk:
   *
   * stok sekarang
   *       ↓
   * nilai inventory sekarang
   *       ↓
   * kurangi nilai barang masuk yang dibatalkan
   *       ↓
   * stok baru
   *       ↓
   * average cost baru
   */
  static async cancelPosted(
    barangMasukId: number,
    tx: Prisma.TransactionClient,
    status?: STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    /**
     * --------------------------------------------------------
     * 1. AMBIL BARANG MASUK + DETAIL
     * --------------------------------------------------------
     */
    const details = await tx.detailBarangMasuk.findMany({
      where: {
        barangMasukId,
      },

      select: {
        id: true,
        produkId: true,
        hargaBeli: true,
        hargaBeliSebelumnya: true,
        totalItem: true,

        produk: {
          select: {
            id: true,
            stok: true,
            hargaModalRataRata: true,
          },
        },
      },
    });

    if (!details.length) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 2. GROUP PRODUK
     * --------------------------------------------------------
     *
     * Satu BarangMasuk dapat mempunyai beberapa detail dengan
     * produk yang sama.
     *
     * Selain quantity, kita simpan hargaBeliSebelumnya untuk
     * menentukan hargaBeliTerakhir setelah cancel.
     * --------------------------------------------------------
     */
    const produkMap = new Map<
      number,
      {
        produkId: number;
        totalQuantity: number;
        stokSekarang: number;
        hargaModalRataRataLama: number;
        hargaBeliSebelumnya: number | null;
      }
    >();

    for (const detail of details) {
      if (detail.totalItem <= 0) {
        continue;
      }

      const existing = produkMap.get(detail.produkId);

      if (existing) {
        existing.totalQuantity += detail.totalItem;

        /**
         * Kalau terdapat beberapa detail dengan produk yang sama,
         * gunakan hargaBeliSebelumnya yang tersedia.
         */
        if (
          existing.hargaBeliSebelumnya === null &&
          detail.hargaBeliSebelumnya !== null
        ) {
          existing.hargaBeliSebelumnya = Number(detail.hargaBeliSebelumnya);
        }
      } else {
        produkMap.set(detail.produkId, {
          produkId: detail.produkId,
          totalQuantity: detail.totalItem,
          stokSekarang: detail.produk.stok,
          hargaModalRataRataLama: Number(detail.produk.hargaModalRataRata),
          hargaBeliSebelumnya:
            detail.hargaBeliSebelumnya !== null
              ? Number(detail.hargaBeliSebelumnya)
              : null,
        });
      }
    }

    /**
     * --------------------------------------------------------
     * 3. VALIDASI STOK
     * --------------------------------------------------------
     */
    for (const item of produkMap.values()) {
      if (item.stokSekarang < item.totalQuantity) {
        throw new AppError(
          `Stok produk ID ${item.produkId} tidak mencukupi untuk membatalkan barang masuk.`,
          400,
          ["stok_tidak_mencukupi"],
        );
      }
    }

    /**
     * --------------------------------------------------------
     * 4. UPDATE STATUS BARANG MASUK
     * --------------------------------------------------------
     *
     * BarangMasuk dikeluarkan dari histori POSTED terlebih dahulu.
     */
    const newStatus = status
      ? STATUS_INVENTORI_TYPE.PENDING
      : STATUS_INVENTORI_TYPE.DRAFT;

    await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },

      data: {
        status: newStatus,
        postedAt: null,
      },
    });

    /**
     * --------------------------------------------------------
     * 5. UPDATE STOK + HITUNG ULANG MODAL
     * --------------------------------------------------------
     */
    for (const item of produkMap.values()) {
      /**
       * ------------------------------------------------------
       * Ambil seluruh histori POSTED yang masih tersisa.
       * ------------------------------------------------------
       */
      const postedDetails = await tx.detailBarangMasuk.findMany({
        where: {
          produkId: item.produkId,

          barangMasuk: {
            status: STATUS_INVENTORI_TYPE.POSTED,
          },
        },

        select: {
          hargaBeli: true,
          totalItem: true,
        },
      });

      /**
       * ------------------------------------------------------
       * Hitung ulang weighted average.
       *
       * Tidak menggunakan hargaModalRataRata lama.
       * ------------------------------------------------------
       */
      const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
        details: postedDetails,
      });

      /**
       * ------------------------------------------------------
       * Cek apakah harga modal berubah.
       * ------------------------------------------------------
       */
      const hargaModalBerubah = !this.isSameNumber(
        item.hargaModalRataRataLama,
        hargaModalRataRataBaru,
      );

      /**
       * ------------------------------------------------------
       * UPDATE PRODUK
       * ------------------------------------------------------
       *
       * Stok selalu dikurangi.
       *
       * hargaModalRataRata hanya di-update jika berubah.
       *
       * hargaBeliTerakhir dikembalikan menggunakan
       * hargaBeliSebelumnya.
       * ------------------------------------------------------
       */
      await tx.produk.update({
        where: {
          id: item.produkId,
        },

        data: {
          stok: {
            decrement: item.totalQuantity,
          },

          hargaBeliTerakhir: item.hargaBeliSebelumnya ?? 0,

          ...(hargaModalBerubah && {
            hargaModalRataRata: hargaModalRataRataBaru,
          }),
        },
      });
    }

    /**
     * --------------------------------------------------------
     * 6. AMBIL DATA BARANG MASUK TERBARU
     * --------------------------------------------------------
     */
    const result = await tx.barangMasuk.findUnique({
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
            hargaBeli: true,
            hargaBeliSebelumnya: true,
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
                hargaBeliTerakhir: true,
                hargaModalRataRata: true,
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

    if (!result) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 7. GENERATE IMAGE URL
     * --------------------------------------------------------
     */
    result.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    /**
     * --------------------------------------------------------
     * 8. RESPONSE
     * --------------------------------------------------------
     */
    return toResponseBarangMasukWithDetail({
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),

      detailBarangMasuks: result.detailBarangMasuks.map((item) => ({
        ...item,

        stokMinimum: item.produk.stokMinimum,

        jumlahStok: item.totalItem,

        produk: {
          ...item.produk,

          hargaBeli: item.hargaBeli,

          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  /**
   * ============================================================
   * CANCEL POSTED TX
   * ============================================================
   */
  static async cancelPostedTx(params: {
    barangMasukId: number;
    status?: STATUS_INVENTORI_TYPE.PENDING | STATUS_INVENTORI_TYPE.DRAFT;
    tx: Prisma.TransactionClient;
  }): Promise<ResponseBarangMasukWithDetailType | null> {
    const { barangMasukId, status, tx } = params;

    /**
     * --------------------------------------------------------
     * 1. AMBIL DETAIL
     * --------------------------------------------------------
     */
    const details = await tx.detailBarangMasuk.findMany({
      where: {
        barangMasukId,
      },

      select: {
        id: true,
        produkId: true,
        hargaBeli: true,
        hargaBeliSebelumnya: true,
        totalItem: true,

        produk: {
          select: {
            id: true,
            stok: true,
            hargaModalRataRata: true,
          },
        },
      },
    });

    if (!details.length) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 2. GROUP PRODUK
     * --------------------------------------------------------
     *
     * Satu BarangMasuk dapat mempunyai beberapa detail
     * dengan produk yang sama.
     *
     * Quantity dijumlahkan berdasarkan produk.
     *
     * hargaBeliSebelumnya digunakan untuk mengembalikan
     * hargaBeliTerakhir produk ke kondisi sebelum BarangMasuk
     * ini diposting.
     * --------------------------------------------------------
     */
    const produkMap = new Map<
      number,
      {
        produkId: number;
        totalQuantity: number;
        stokSekarang: number;
        hargaModalRataRataLama: number;
        hargaBeliSebelumnya: number | null;
      }
    >();

    for (const detail of details) {
      if (detail.totalItem <= 0) {
        continue;
      }

      const existing = produkMap.get(detail.produkId);

      if (existing) {
        existing.totalQuantity += detail.totalItem;

        /**
         * Jika belum mempunyai hargaBeliSebelumnya,
         * ambil dari detail yang tersedia.
         */
        if (
          existing.hargaBeliSebelumnya === null &&
          detail.hargaBeliSebelumnya !== null
        ) {
          existing.hargaBeliSebelumnya = Number(detail.hargaBeliSebelumnya);
        }
      } else {
        produkMap.set(detail.produkId, {
          produkId: detail.produkId,
          totalQuantity: detail.totalItem,
          stokSekarang: detail.produk.stok,
          hargaModalRataRataLama: Number(detail.produk.hargaModalRataRata),
          hargaBeliSebelumnya:
            detail.hargaBeliSebelumnya !== null
              ? Number(detail.hargaBeliSebelumnya)
              : null,
        });
      }
    }

    /**
     * --------------------------------------------------------
     * 3. VALIDASI STOK
     * --------------------------------------------------------
     *
     * Pastikan stok masih cukup untuk mengeluarkan quantity
     * BarangMasuk yang akan dibatalkan.
     * --------------------------------------------------------
     */
    for (const item of produkMap.values()) {
      if (item.stokSekarang < item.totalQuantity) {
        throw new AppError(
          `Stok produk ID ${item.produkId} tidak mencukupi untuk membatalkan barang masuk.`,
          400,
          ["stok_tidak_mencukupi"],
        );
      }
    }

    /**
     * --------------------------------------------------------
     * 4. UPDATE STATUS BARANG MASUK
     * --------------------------------------------------------
     *
     * BarangMasuk dikeluarkan dari histori POSTED terlebih dahulu.
     * Dengan begitu transaksi ini tidak ikut dalam perhitungan
     * weighted average.
     * --------------------------------------------------------
     */
    await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },

      data: {
        status,

        postedAt: null,
      },
    });

    /**
     * --------------------------------------------------------
     * 5. UPDATE STOK + HITUNG ULANG WEIGHTED AVERAGE
     * --------------------------------------------------------
     */
    for (const item of produkMap.values()) {
      /**
       * ------------------------------------------------------
       * Ambil seluruh histori POSTED yang masih tersisa.
       * ------------------------------------------------------
       */
      const postedDetails = await tx.detailBarangMasuk.findMany({
        where: {
          produkId: item.produkId,

          barangMasuk: {
            status: STATUS_INVENTORI_TYPE.POSTED,
          },
        },

        select: {
          hargaBeli: true,
          totalItem: true,
        },
      });

      /**
       * ------------------------------------------------------
       * Hitung ulang weighted average.
       *
       * Tidak menggunakan hargaModalRataRata lama sebagai
       * sumber perhitungan.
       * ------------------------------------------------------
       */
      const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
        details: postedDetails,
      });

      /**
       * ------------------------------------------------------
       * Cek apakah harga modal berubah.
       * ------------------------------------------------------
       */
      const hargaModalBerubah = !this.isSameNumber(
        item.hargaModalRataRataLama,
        hargaModalRataRataBaru,
      );

      /**
       * ------------------------------------------------------
       * UPDATE PRODUK
       * ------------------------------------------------------
       *
       * 1. Stok selalu dikurangi.
       *
       * 2. hargaBeliTerakhir dikembalikan menggunakan
       *    hargaBeliSebelumnya yang sudah tersimpan di detail.
       *
       * 3. hargaModalRataRata hanya di-update jika berubah.
       * ------------------------------------------------------
       */
      await tx.produk.update({
        where: {
          id: item.produkId,
        },

        data: {
          stok: {
            decrement: item.totalQuantity,
          },

          hargaBeliTerakhir: item.hargaBeliSebelumnya ?? 0,

          ...(hargaModalBerubah && {
            hargaModalRataRata: hargaModalRataRataBaru,
          }),
        },
      });
    }

    /**
     * --------------------------------------------------------
     * 6. AMBIL DATA BARANG MASUK TERBARU
     * --------------------------------------------------------
     */
    const resultUpdate = await tx.barangMasuk.findUnique({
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
            hargaBeli: true,
            hargaBeliSebelumnya: true,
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
                hargaBeliTerakhir: true,
                hargaModalRataRata: true,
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

    if (!resultUpdate) {
      return null;
    }

    /**
     * --------------------------------------------------------
     * 7. GENERATE IMAGE URL
     * --------------------------------------------------------
     */
    resultUpdate.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    /**
     * --------------------------------------------------------
     * 8. RESPONSE
     * --------------------------------------------------------
     */
    return toResponseBarangMasukWithDetail({
      ...resultUpdate,

      status: resultUpdate.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(resultUpdate.totalNilai),

      detailBarangMasuks: resultUpdate.detailBarangMasuks.map((item) => ({
        ...item,

        stokMinimum: item.produk.stokMinimum,

        jumlahStok: item.jumlahBox * item.isiPerBox,

        produk: {
          ...item.produk,

          hargaBeli: item.hargaBeli,

          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  /**
   * ============================================================
   * INCREMENT TOTAL NILAI
   * ============================================================
   */
  static async incrementTotalNilai(params: {
    tx?: Prisma.TransactionClient;
    id: number;
    totalNilai: number;
  }): Promise<ResponseBarangMasukType | null> {
    const { id, totalNilai, tx } = params;

    const result = await (tx ?? prisma).barangMasuk.update({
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

    if (!result) {
      return null;
    }

    return toResponseBarangMasuk({
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    });
  }

  /**
   * ============================================================
   * DECREMENT TOTAL NILAI
   * ============================================================
   */
  static async decrementTotalNilai(params: {
    id: number;
    totalNilai: number;
  }): Promise<ResponseBarangMasukType | null> {
    const { id, totalNilai } = params;

    const result = await prisma.$transaction(async (tx) => {
      const findBarangMasuk = await tx.barangMasuk.findUnique({
        where: {
          id,
        },

        select: {
          totalNilai: true,
        },
      });

      if (!findBarangMasuk) {
        throw new Error("Barang masuk tidak ditemukan");
      }

      const result = await tx.barangMasuk.update({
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

    if (!result) {
      return null;
    }

    return toResponseBarangMasuk({
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    });
  }

  /**
   * ============================================================
   * DELETE
   * ============================================================
   */
  static async delete(id: number): Promise<boolean> {
    const result = await prisma.barangMasuk.delete({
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
   * DELETE MANY
   * ============================================================
   */
  static async deleteMany(ids: number[]): Promise<boolean> {
    const result = await prisma.barangMasuk.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    });

    if (!result) {
      return false;
    }

    return true;
  }

  /**
   * ============================================================
   * FIND BY KODE REFERENSI
   * ============================================================
   */
  static async findByKodeReferensiForVerifikasiReturn(
    kodeReferensi: string,
  ): Promise<number | null> {
    const result = await prisma.barangMasuk.findUnique({
      where: {
        kodeReferensi,
      },

      select: {
        id: true,
      },
    });

    if (!result) {
      return null;
    }

    return result.id;
  }

  /**
   * ============================================================
   * FIND BY ID FOR INVOICE
   * ============================================================
   */
  static async findByIdForInvoice(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    const result = await (tx ?? prisma).barangMasuk.findUnique({
      where: {
        id,
      },

      select: {
        ...this.select,

        riwayatPengajuanBarangs: {
          where: {
            status: {
              in: [STATUS_INVENTORI_TYPE.PENDING, STATUS_INVENTORI_TYPE.DRAFT],
            },
          },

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

          take: 1,
        },

        detailBarangMasuks: {
          select: {
            id: true,
            jumlahBox: true,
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
        },
      },
    });

    if (!result) {
      return null;
    }

    const author = result.riwayatPengajuanBarangs.find(
      (item) => item.author.role === ROLE_INTERNAL_TYPE.KASIR,
    )?.author;

    const tanggalDiajukan = result.riwayatPengajuanBarangs.find(
      (item) => item.status === STATUS_INVENTORI_TYPE.PENDING,
    )?.createdAt;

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

      tanggalDiajukan,

      author: author
        ? {
            id: author.id,
            nama: author.nama,
            username: author.username,
            isActive: author.isActive,
          }
        : undefined,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),

      detailBarangMasuks: result.detailBarangMasuks.map((item) => ({
        ...item,

        jumlahStok: item.jumlahBox * item.isiPerBox,

        produk: {
          ...item.produk,

          hargaBeli: item.hargaBeli,

          isiPerBox: item.isiPerBox,

          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }
}
