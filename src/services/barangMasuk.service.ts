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
  private static select: Prisma.BarangMasukSelect = {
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

  static async posted(
    req: PostedBarangMasukForServiceType,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    const { barangMasukId, status } = req;

    const result = await prisma.$transaction(async (tx) => {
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
      await tx.barangMasuk.update({
        where: {
          id: barangMasukId,
        },

        data: {
          status,
          postedAt: new Date(),
        },
      });

      for (const detail of barangMasuk.detailBarangMasuks) {
        if (detail.totalItem <= 0) {
          continue;
        }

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

        const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
          details: postedDetails,
        });

        const hargaModalLama = Number(produk.hargaModalRataRata);

        const hargaModalBerubah = !this.isSameNumber(
          hargaModalLama,
          hargaModalRataRataBaru,
        );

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

    return toResponseBarangMasukWithDetail({
      ...result,

      ownerAuthor: result.ownerAuthor && {
        ...result.ownerAuthor,

        role: result.ownerAuthor.role as ROLE_INTERNAL_TYPE,
      },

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

  static async postedTx(
    req: PostedBarangMasukForServiceType,
    tx: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    const { barangMasukId, status } = req;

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
    await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },

      data: {
        status,
        postedAt: new Date(),
      },
    });

    for (const detail of barangMasuk.detailBarangMasuks) {
      if (detail.totalItem <= 0) {
        continue;
      }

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

      const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
        details: postedDetails,
      });

      const hargaModalLama = Number(produk.hargaModalRataRata);

      const hargaModalBerubah = !this.isSameNumber(
        hargaModalLama,
        hargaModalRataRataBaru,
      );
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

    findBarangMasuk.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    return toResponseBarangMasukWithDetail({
      ...findBarangMasuk,

      ownerAuthor: findBarangMasuk.ownerAuthor && {
        ...findBarangMasuk.ownerAuthor,

        role: findBarangMasuk.ownerAuthor.role as ROLE_INTERNAL_TYPE,
      },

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

  static async cancelPosted(
    barangMasukId: number,
    tx: Prisma.TransactionClient,
    status?: STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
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

    for (const item of produkMap.values()) {
      if (item.stokSekarang < item.totalQuantity) {
        throw new AppError(
          `Stok produk ID ${item.produkId} tidak mencukupi untuk membatalkan barang masuk.`,
          400,
          ["stok_tidak_mencukupi"],
        );
      }
    }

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

    for (const item of produkMap.values()) {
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

      const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
        details: postedDetails,
      });

      const hargaModalBerubah = !this.isSameNumber(
        item.hargaModalRataRataLama,
        hargaModalRataRataBaru,
      );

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

      ownerAuthor: result.ownerAuthor && {
        ...result.ownerAuthor,

        role: result.ownerAuthor.role as ROLE_INTERNAL_TYPE,
      },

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

  static async cancelPostedTx(params: {
    barangMasukId: number;
    status?: STATUS_INVENTORI_TYPE.PENDING | STATUS_INVENTORI_TYPE.DRAFT;
    tx: Prisma.TransactionClient;
  }): Promise<ResponseBarangMasukWithDetailType | null> {
    const { barangMasukId, status, tx } = params;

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
    for (const item of produkMap.values()) {
      if (item.stokSekarang < item.totalQuantity) {
        throw new AppError(
          `Stok produk ID ${item.produkId} tidak mencukupi untuk membatalkan barang masuk.`,
          400,
          ["stok_tidak_mencukupi"],
        );
      }
    }

    await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },

      data: {
        status,

        postedAt: null,
      },
    });

    for (const item of produkMap.values()) {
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

      const hargaModalRataRataBaru = this.calculateWeightedAverageCost({
        details: postedDetails,
      });

      const hargaModalBerubah = !this.isSameNumber(
        item.hargaModalRataRataLama,
        hargaModalRataRataBaru,
      );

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
    resultUpdate.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    return toResponseBarangMasukWithDetail({
      ...resultUpdate,

      ownerAuthor: resultUpdate.ownerAuthor && {
        ...resultUpdate.ownerAuthor,

        role: resultUpdate.ownerAuthor.role as ROLE_INTERNAL_TYPE,
      },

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

      ownerAuthor: result.ownerAuthor && {
        ...result.ownerAuthor,
        role: result.ownerAuthor.role as ROLE_INTERNAL_TYPE,
      },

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
