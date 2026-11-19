import dayjs from "dayjs";
import prisma from "../libs/prisma";

import {
  KODE_REFERENSI_PREFIX,
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";

import { PaginationType, SORT_ORDER } from "../models/pagination.model";

import { Prisma } from "../../generated/prisma/client";

import {
  ServiceCreateBarangKeluarType,
  ServicePostedBarangKeluarType,
  ResponseBarangKeluarType,
  ResponseBarangKeluarWithDetailType,
  ResponseBarangKeluarWithMetaType,
  ServiceUpdateBarangKeluarType,
  ResponseBarangKeluarWithDaftarProdukType,
} from "../models/barangKeluar.model";

import { AppError } from "../types/response.type";
import { BarangKeluarDetailServices } from "./barangKeluarDetail.service";

export class BarangKeluarServices {
  // ============================================================
  // SELECT
  // ============================================================

  private static select = {
    id: true,
    kodeReferensi: true,
    tanggalKeluar: true,
    keterangan: true,
    postedAt: true,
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

  // ============================================================
  // DETAIL SELECT
  // ============================================================

  private static detailSelect = {
    id: true,
    jumlahStok: true,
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

  // ============================================================
  // FORMAT DETAIL RESPONSE
  // ============================================================

  // ============================================================
  // FIND LAST TODAY BARANG KELUAR
  // ============================================================

  static async findLastTodayBarangKeluar(): Promise<{
    lastNumber: number;
  } | null> {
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

    if (!result) {
      return {
        lastNumber: 0,
      };
    }

    const lastKodeReferensi = result.kodeReferensi;

    const lastNumber = lastKodeReferensi.split("-").pop();

    return {
      lastNumber: Number(lastNumber),
    };
  }

  // ============================================================
  // CREATE
  // ============================================================

  static async create(
    req: ServiceCreateBarangKeluarType & {
      customKodeReferensi?: string;
      status?: STATUS_INVENTORI_TYPE;
      ownerAuthorId?: number;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarType | null> {
    const { customKodeReferensi, ownerAuthorId, ...data } = req;

    const today = dayjs().format("YYYYMMDD");

    const result = await (tx ?? prisma).barangKeluar.create({
      data: {
        ...data,

        ownerAuthorId: ownerAuthorId ?? null,

        kodeReferensi:
          customKodeReferensi ??
          `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.BARANG_KELUAR}-${today}-${req.kodeReferensi}`,
      },

      select: this.select,
    });

    return {
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // UPDATE
  // ============================================================

  static async update(params: {
    id: number;
    req: ServiceUpdateBarangKeluarType;
  }): Promise<ResponseBarangKeluarType | null> {
    const { id, req } = params;

    const result = await prisma.barangKeluar.update({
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

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // FIND ALL
  // ============================================================

  static async findAll(
    query: PaginationType & {
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<ResponseBarangKeluarWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, startDate, endDate } = query;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.BarangKeluarWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),

      ...((startDate || endDate) && {
        tanggalKeluar: {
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

        riwayatPengajuanBarangs: {
          select: {
            author: {
              select: {
                role: true,
                createdAt: true,
              },
            },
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

        totalNilai: Number(item.totalNilai),

        tanggalDiajukan:
          item.riwayatPengajuanBarangs.find(
            (riwayat) => riwayat.author.role === ROLE_INTERNAL_TYPE.KASIR,
          )?.author.createdAt ?? undefined,
      })),

      meta: {
        totalData,
        currentPage,
        totalPage,
        limit,
      },
    };
  }

  // ============================================================
  // FIND ALL WITH AUTHOR
  // ============================================================

  static async findAllWithAuthor(
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
    },
  ): Promise<ResponseBarangKeluarWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, startDate, endDate } = query;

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

      riwayatPengajuanBarangs: {
        some: {
          status: {
            notIn: [STATUS_INVENTORI_TYPE.DRAFT],
          },
        },
      },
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

        riwayatPengajuanBarangs: {
          select: {
            createdAt: true,

            author: {
              select: {
                id: true,
                nama: true,
                role: true,
                isActive: true,
                username: true,
              },
            },
          },
        },
      },

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => {
        const author = item.riwayatPengajuanBarangs.find(
          (riwayat) => riwayat.author.role === ROLE_INTERNAL_TYPE.KASIR,
        )?.author;

        return {
          ...item,

          status: item.status as STATUS_INVENTORI_TYPE,

          countDetailBarangKeluar: item.detailBarangKeluars.length,

          tanggalDiajukan:
            item.riwayatPengajuanBarangs.find(
              (riwayat) => riwayat.author.role === ROLE_INTERNAL_TYPE.KASIR,
            )?.createdAt ?? undefined,

          totalNilai: Number(item.totalNilai),

          author: author
            ? {
                id: author.id,
                nama: author.nama,
                username: author.username,
                isActive: author.isActive,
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

  // ============================================================
  // FIND ALL BY AUTHOR
  // ============================================================

  static async findAllByAuthor(params: {
    authorId: number;

    query: PaginationType & {
      startDate?: string;
      endDate?: string;
    };
  }): Promise<ResponseBarangKeluarWithMetaType | null> {
    const {
      authorId,
      query: { page = 1, limit = 8, search, sort, startDate, endDate },
    } = params;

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

      riwayatPengajuanBarangs: {
        some: {
          authorId,
        },
      },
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
        tanggalKeluar: (sort ?? "desc") as SORT_ORDER,
      },
    });

    return {
      data: result.map((item) => ({
        ...item,

        countDetailBarangKeluar: item.detailBarangKeluars.length,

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

  // ============================================================
  // FIND DETAIL
  // ============================================================

  static async findDetail(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarWithDetailType | null> {
    const result = await (tx ?? prisma).barangKeluar.findUnique({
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

        detailBarangKeluars: {
          select: {
            id: true,
            jumlahStok: true,
            produk: {
              select: {
                id: true,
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

    let totalBarangKeluar: number = 0;
    let jumlahStokKeluar: number = 0;

    for (const detail of result.detailBarangKeluars) {
      totalBarangKeluar += 1;
      jumlahStokKeluar += detail.jumlahStok;
    }

    const { riwayatPengajuanBarangs, ...data } = result;

    return {
      ...data,

      totalBarangKeluar,
      jumlahStokKeluar,
      produkIdChooses: data.detailBarangKeluars.map((item) => item.produk.id),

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

      status: data.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(data.totalNilai),
    };
  }

  // ============================================================
  // FIND MANY BY IDS
  // ============================================================

  static async findManyByIds(
    ids: number[],
  ): Promise<ResponseBarangKeluarType[] | null> {
    if (!ids.length) {
      return [];
    }

    const result = await prisma.barangKeluar.findMany({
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

    return result.map((item) => ({
      ...item,

      totalNilai: Number(item.totalNilai),

      status: item.status as STATUS_INVENTORI_TYPE,
    }));
  }

  // ============================================================
  // UPDATE STATUS
  // ============================================================

  static async updateStatus(params: {
    id: number;

    status: Exclude<STATUS_INVENTORI_TYPE, "DRAFT" | "POSTED">;

    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarType | null> {
    const { id, status, tx } = params;

    const result = await (tx ?? prisma).barangKeluar.update({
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

    return {
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // VALIDATE STOCK
  // ============================================================
  //
  // Tidak ada lagi pengecekan batch.
  //
  // Sumber stok:
  // Produk.stok
  //
  // Sumber HPP:
  // Produk.hargaModalRataRata
  //
  // ============================================================

  private static async validateAndPreparePostedDetails(params: {
    barangKeluarId: number;
    tx: Prisma.TransactionClient;
    decrementStok: boolean;
  }) {
    const { barangKeluarId, tx, decrementStok } = params;

    const details = await tx.detailBarangKeluar.findMany({
      where: {
        barangKeluarId,
      },

      select: {
        id: true,
        produkId: true,
        jumlahStok: true,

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
      throw new AppError("Detail barang keluar belum tersedia", 400, [
        "empty_barang_keluar",
      ]);
    }

    // ----------------------------------------------------------
    // VALIDASI SELURUH DETAIL TERLEBIH DAHULU
    // ----------------------------------------------------------

    for (const detail of details) {
      if (detail.jumlahStok <= 0) {
        throw new AppError(
          "Jumlah stok barang keluar harus lebih dari 0",
          400,
          ["invalid_jumlah_stok"],
        );
      }

      if (detail.jumlahStok > detail.produk.stok) {
        throw new AppError(`Stok produk tidak mencukupi`, 400, [
          "stok_not_enough",
        ]);
      }
    }

    // ----------------------------------------------------------
    // SIMPAN HPP BERDASARKAN RATA-RATA MODAL SAAT POSTING
    // ----------------------------------------------------------

    for (const detail of details) {
      await tx.detailBarangKeluar.update({
        where: {
          id: detail.id,
        },

        data: {
          hargaModalSatuan: Number(detail.produk.hargaModalRataRata),
        },
      });
    }

    // ----------------------------------------------------------
    // UPDATE STOCK
    // ----------------------------------------------------------

    if (decrementStok) {
      for (const detail of details) {
        await tx.produk.update({
          where: {
            id: detail.produkId,
          },

          data: {
            stok: {
              decrement: detail.jumlahStok,
            },
          },
        });
      }
    }

    return details;
  }

  // ============================================================
  // POSTED
  // ============================================================

  static async posted(
    req: ServicePostedBarangKeluarType,
  ): Promise<ResponseBarangKeluarWithDetailType | null> {
    const { barangKeluarId, status } = req;

    const result = await prisma.$transaction(async (tx) => {
      await this.validateAndPreparePostedDetails({
        barangKeluarId,
        tx,
        decrementStok: true,
      });

      return tx.barangKeluar.update({
        where: {
          id: barangKeluarId,
        },

        data: {
          status,
          postedAt: new Date(),
        },

        select: {
          ...this.select,

          detailBarangKeluars: {
            select: {
              id: true,
              jumlahStok: true,
              produk: {
                select: {
                  id: true,
                },
              },
            },
          },
        },
      });
    });

    if (!result) {
      return null;
    }

    let totalBarangKeluar: number = 0;
    let jumlahStokKeluar: number = 0;

    for (const detail of result.detailBarangKeluars) {
      totalBarangKeluar += 1;
      jumlahStokKeluar += detail.jumlahStok;
    }

    return {
      ...result,

      totalBarangKeluar,
      jumlahStokKeluar,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // POSTED TX
  // ============================================================
  //
  // Digunakan ketika controller/service lain sudah memiliki
  // transaction Prisma.
  //
  // decrementStok:
  // true  -> stok dikurangi
  // false -> hanya posting + simpan HPP
  //
  // ============================================================

  static async postedTx(
    req: ServicePostedBarangKeluarType,
    tx: Prisma.TransactionClient,
    decrementStok = true,
  ): Promise<ResponseBarangKeluarWithDetailType | null> {
    const { barangKeluarId, status } = req;

    await this.validateAndPreparePostedDetails({
      barangKeluarId,
      tx,
      decrementStok,
    });

    const result = await tx.barangKeluar.update({
      where: {
        id: barangKeluarId,
      },

      data: {
        status,
        postedAt: new Date(),
      },

      select: {
        ...this.select,

        detailBarangKeluars: {
          select: {
            id: true,
            jumlahStok: true,
            produk: {
              select: {
                id: true,
              },
            },
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    let totalBarangKeluar: number = 0;
    let jumlahStokKeluar: number = 0;

    for (const detail of result.detailBarangKeluars) {
      totalBarangKeluar += 1;
      jumlahStokKeluar += detail.jumlahStok;
    }

    return {
      ...result,

      totalBarangKeluar,
      jumlahStokKeluar,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // CANCEL POSTED
  // ============================================================
  //
  // Karena tidak ada batch:
  //
  // stok sekarang
  //      +
  // jumlah keluar
  //      =
  // stok sebelum barang keluar
  //
  // HPP rata-rata dikembalikan menggunakan:
  //
  // previousAverage =
  // (
  //   currentAverage * currentStock
  //   +
  //   hargaModalSatuan * jumlahKeluar
  // )
  // /
  // (
  //   currentStock + jumlahKeluar
  // )
  //
  // Ini valid jika transaksi belum ada mutasi stok lain
  // setelah posting yang sedang dibatalkan.
  //
  // ============================================================

  private static async restorePostedDetails(params: {
    barangKeluarId: number;
    tx: Prisma.TransactionClient;
  }) {
    const { barangKeluarId, tx } = params;

    const details = await tx.detailBarangKeluar.findMany({
      where: {
        barangKeluarId,
      },

      select: {
        id: true,
        produkId: true,
        jumlahStok: true,
        hargaModalSatuan: true,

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
      throw new AppError("Detail barang keluar tidak ditemukan", 400, [
        "empty_barang_keluar",
      ]);
    }

    for (const detail of details) {
      const currentStock = detail.produk.stok;

      const quantity = detail.jumlahStok;

      if (quantity <= 0) {
        throw new AppError("Jumlah stok barang keluar tidak valid", 400, [
          "invalid_jumlah_stok",
        ]);
      }

      const hargaModalSatuan = Number(detail.hargaModalSatuan);

      const currentAverage = Number(detail.produk.hargaModalRataRata);

      const restoredStock = currentStock + quantity;

      let restoredAverage = currentAverage;

      if (restoredStock > 0) {
        restoredAverage =
          (currentAverage * currentStock + hargaModalSatuan * quantity) /
          restoredStock;
      }

      await tx.produk.update({
        where: {
          id: detail.produkId,
        },

        data: {
          stok: {
            increment: quantity,
          },

          hargaModalRataRata: restoredAverage,
        },
      });
    }

    return details;
  }

  // ============================================================
  // CANCEL POSTED
  // ============================================================

  static async cancelPosted(
    barangKeluarId: number,
    status?: STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<ResponseBarangKeluarWithDetailType | null> {
    const result = await prisma.$transaction(async (tx) => {
      await this.restorePostedDetails({
        barangKeluarId,
        tx,
      });

      return tx.barangKeluar.update({
        where: {
          id: barangKeluarId,
        },

        data: {
          status: status
            ? STATUS_INVENTORI_TYPE.PENDING
            : STATUS_INVENTORI_TYPE.DRAFT,

          postedAt: null,
        },

        select: {
          ...this.select,

          detailBarangKeluars: {
            select: {
              id: true,
              jumlahStok: true,
              produk: {
                select: {
                  id: true,
                },
              },
            },
          },
        },
      });
    });

    if (!result) {
      return null;
    }

    let totalBarangKeluar: number = 0;
    let jumlahStokKeluar: number = 0;

    for (const detail of result.detailBarangKeluars) {
      totalBarangKeluar += 1;
      jumlahStokKeluar += detail.jumlahStok;
    }

    return {
      ...result,

      totalBarangKeluar,
      jumlahStokKeluar,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // CANCEL POSTED TX
  // ============================================================

  static async cancelPostedTx(params: {
    barangKeluarId: number;
    status?: STATUS_INVENTORI_TYPE.PENDING;
    tx: Prisma.TransactionClient;
  }): Promise<ResponseBarangKeluarWithDetailType | null> {
    const { barangKeluarId, status, tx } = params;

    await this.restorePostedDetails({
      barangKeluarId,
      tx,
    });

    const result = await tx.barangKeluar.update({
      where: {
        id: barangKeluarId,
      },

      data: {
        status: status
          ? STATUS_INVENTORI_TYPE.PENDING
          : STATUS_INVENTORI_TYPE.DRAFT,

        postedAt: null,
      },

      select: {
        ...this.select,

        detailBarangKeluars: {
          select: {
            id: true,
            jumlahStok: true,
            produk: {
              select: {
                id: true,
              },
            },
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    let totalBarangKeluar: number = 0;
    let jumlahStokKeluar: number = 0;

    for (const detail of result.detailBarangKeluars) {
      totalBarangKeluar += 1;
      jumlahStokKeluar += detail.jumlahStok;
    }

    return {
      ...result,

      totalBarangKeluar,
      jumlahStokKeluar,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // INCREMENT TOTAL NILAI
  // ============================================================

  static async incrementTotalNilai(params: {
    tx?: Prisma.TransactionClient;
    id: number;
    totalNilai: number;
  }): Promise<ResponseBarangKeluarType | null> {
    const { id, totalNilai, tx } = params;

    const result = await (tx ?? prisma).barangKeluar.update({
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

    return {
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // DECREMENT TOTAL NILAI
  // ============================================================

  static async decrementTotalNilai(params: {
    tx?: Prisma.TransactionClient;
    id: number;
    totalNilai: number;
  }): Promise<ResponseBarangKeluarType | null> {
    const { id, totalNilai, tx } = params;

    const db = tx ?? prisma;

    const findBarangKeluar = await db.barangKeluar.findUnique({
      where: {
        id,
      },

      select: {
        totalNilai: true,
      },
    });

    if (!findBarangKeluar) {
      throw new AppError("Barang keluar tidak ditemukan", 404);
    }

    const currentTotal = Number(findBarangKeluar.totalNilai);

    if (totalNilai > currentTotal) {
      throw new AppError(
        "Nilai yang dikurangi melebihi total nilai barang keluar",
        400,
      );
    }

    const result = await db.barangKeluar.update({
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

    if (!result) {
      return null;
    }

    return {
      ...result,

      status: result.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(result.totalNilai),
    };
  }

  // ============================================================
  // DELETE
  // ============================================================

  static async delete(id: number): Promise<boolean> {
    const result = await prisma.barangKeluar.delete({
      where: {
        id,
      },
    });

    return Boolean(result);
  }

  // ============================================================
  // DELETE MANY
  // ============================================================

  static async deleteMany(ids: number[]): Promise<boolean> {
    if (!ids.length) {
      return false;
    }

    const result = await prisma.barangKeluar.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    });

    return result.count > 0;
  }

  // ============================================================
  // FIND BY KODE REFERENSI
  // ============================================================

  static async findByKodeReferensiForVerifikasiReturn(
    kodeReferensi: string,
  ): Promise<number | null> {
    const result = await prisma.barangKeluar.findUnique({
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

  static async findWithDaftarBarang(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangKeluarWithDaftarProdukType | null> {
    const result = await (tx ?? prisma).barangKeluar.findUnique({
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

        detailBarangKeluars: {
          orderBy: {
            createdAt: "desc",
          },
          select: this.detailSelect,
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

    const { riwayatPengajuanBarangs, detailBarangKeluars, ...data } = result;

    return {
      ...data,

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

      status: data.status as STATUS_INVENTORI_TYPE,

      totalNilai: Number(data.totalNilai),

      detailBarangKeluars:
        BarangKeluarDetailServices.mapDetailResponse(detailBarangKeluars),
    };
  }
}
