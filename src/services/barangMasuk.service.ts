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
import { Prisma, StatusInventori } from "../../generated/prisma/client";
import { generateImgUrl } from "../utils/utils";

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

  // find barang masuk last
  static async findLastTodayBarangMasuk(): Promise<{
    lastNumber: number;
  } | null> {
    // call db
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

    if (!result)
      return {
        lastNumber: 0,
      };

    const lastKodeReferensi = result.kodeReferensi;
    const getLasNumber = lastKodeReferensi.split("-").pop();

    return {
      lastNumber: Number(getLasNumber),
    };
  }

  // get status by id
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

    if (!result) return null;

    return result.status as STATUS_INVENTORI_TYPE;
  }

  //   create barang masuk
  static async create(
    req: CreateBarangMasukType & {
      customKodeReferensi?: string;
      status?: STATUS_INVENTORI_TYPE;
    },
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukType | null> {
    const { customKodeReferensi, ...data } = req;
    // today
    const today = dayjs().format("YYYYMMDD");

    const result = await (tx ?? prisma).barangMasuk.create({
      data: {
        ...data,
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

  //   update data barang masuk
  static async update(params: {
    id: number;
    req: UpdateBarangMasukType;
  }): Promise<ResponseBarangMasukType | null> {
    const { id, req } = params;

    // call db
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

  // find all
  static async findAll(
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
    },
  ): Promise<ResponseBarangMasukWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, endDate, startDate } = query;

    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    const conditional: Prisma.BarangMasukWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),
      ...((startDateTime || endDateTime) && {
        tanggalMasuk: {
          ...(startDateTime && {
            gte: startDateTime,
          }),
          ...(endDateTime && {
            lte: endDateTime,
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

  // find all by
  static async findAllWithAuthor(
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
    },
  ): Promise<ResponseBarangMasukWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, endDate, startDate } = query;

    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    const conditional: Prisma.BarangMasukWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),
      ...((startDateTime || endDateTime) && {
        tanggalMasuk: {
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

    // find author
    const author = result
      .flatMap((item) => item.riwayatPengajuanBarangs)
      .find((item) => item.author.role === "KASIR")?.author;

    return {
      data: result.map((item) => ({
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
      })),
      meta: {
        totalData,
        currentPage,
        totalPage,
        limit,
      },
    };
  }

  // find all
  static async findAllByAuthor(params: {
    authorId: number;
    query: PaginationType & {
      startDate?: string;
      endDate?: string;
    };
  }): Promise<ResponseBarangMasukWithMetaType | null> {
    const {
      authorId,
      query: { page = 1, limit = 8, search, sort, endDate, startDate },
    } = params;

    const currentPage = page < 1 ? 1 : page;

    const startDateTime = startDate
      ? new Date(`${startDate}T00:00:00.000`)
      : undefined;

    const endDateTime = endDate
      ? new Date(`${endDate}T23:59:59.999`)
      : undefined;

    const conditional: Prisma.BarangMasukWhereInput = {
      ...(search && {
        kodeReferensi: {
          startsWith: search,
        },
      }),
      ...((startDateTime || endDateTime) && {
        tanggalMasuk: {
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

  // find by id
  static async findDetail(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    // call db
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
            createdAt: "desc",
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
            jumlahStok: true,
            sisaStok: true,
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

    // check result
    if (!result) return null;

    // get author
    const author = result.riwayatPengajuanBarangs.find(
      (item) => item.author.role === ROLE_INTERNAL_TYPE.KASIR,
    )?.author;

    // get tanggal di ajukan
    const tanggalDiajukan = result.riwayatPengajuanBarangs.find(
      (item) => item.status === STATUS_INVENTORI_TYPE.PENDING,
    )?.createdAt;

    // generate img urls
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

  // find by many id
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

    if (!result) return null;

    return result.map((item) =>
      toResponseBarangMasuk({
        ...item,
        totalNilai: Number(item.totalNilai),
        status: item.status as STATUS_INVENTORI_TYPE,
      }),
    );
  }

  // update status
  static async updateStatus(params: {
    id: number;
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "CANCELLED">;
    tx?: Prisma.TransactionClient;
  }): Promise<ResponseBarangMasukType | null> {
    // get params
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

    if (!result) return null;

    return toResponseBarangMasuk({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
    });
  }

  // posted
  static async posted(
    req: PostedBarangMasukForServiceType,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    // get request
    const { barangMasukId, produks, status, barangMasukDetails } = req;

    // call transaction
    const result = await prisma.$transaction(async (tx) => {
      // update status barang masuk
      await tx.barangMasuk.update({
        where: {
          id: barangMasukId,
        },
        data: {
          status,
          postedAt: new Date(),
        },
      });

      // update sisa stok di batch
      for (const batch of barangMasukDetails) {
        await tx.detailBarangMasuk.update({
          where: {
            id: batch.id,
          },
          data: {
            sisaStok: {
              increment: batch.jumlahStok,
            },
          },
        });
      }

      // update stok produk
      await Promise.all(
        produks.map((item) =>
          tx.produk.update({
            where: {
              id: item.id,
            },
            data: {
              stok: item.stok,
            },
          }),
        ),
      );

      // find barang masuk with detail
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
              jumlahStok: true,
              sisaStok: true,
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

      // check result
      if (!findBarangMasuk) return null;

      return findBarangMasuk;
    });

    // check result
    if (!result) return null;

    // generate img urls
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
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
      detailBarangMasuks: result.detailBarangMasuks.map((item) => ({
        ...item,
        stokMinimum: item.produk.stokMinimum,
        produk: {
          ...item.produk,
          hargaBeli: item.produk.hargaBeliTerakhir,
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
    // get request
    const { barangMasukId, produks, status, barangMasukDetails } = req;

    // call transaction
    // update status barang masuk
    await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },
      data: {
        status,
        postedAt: new Date(),
      },
    });

    // update sisa stok di batch
    for (const batch of barangMasukDetails) {
      await tx.detailBarangMasuk.update({
        where: {
          id: batch.id,
        },
        data: {
          sisaStok: {
            increment: batch.jumlahStok,
          },
        },
      });
    }

    // update stok produk
    await Promise.all(
      produks.map((item) =>
        tx.produk.update({
          where: {
            id: item.id,
          },
          data: {
            stok: item.stok,
          },
        }),
      ),
    );

    // find barang masuk with detail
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
            jumlahStok: true,
            sisaStok: true,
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

    // check result
    if (!findBarangMasuk) return null;

    // generate img urls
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
      status: findBarangMasuk.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(findBarangMasuk.totalNilai),
      detailBarangMasuks: findBarangMasuk.detailBarangMasuks.map((item) => ({
        ...item,
        stokMinimum: item.produk.stokMinimum,
        produk: {
          ...item.produk,
          hargaBeli: item.produk.hargaBeliTerakhir,
          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  // cancel posted
  static async cancelPosted(
    barangMasukId: number,
    status?: STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    const result = await prisma.$transaction(async (tx) => {
      const details = await tx.detailBarangMasuk.findMany({
        where: {
          barangMasukId,
        },

        select: {
          id: true,
          jumlahStok: true,
          produk: {
            select: {
              id: true,
              stok: true,
            },
          },
        },
      });

      //
      // restore batch
      //
      for (const detail of details) {
        await tx.detailBarangMasuk.update({
          where: {
            id: detail.id,
          },

          data: {
            sisaStok: 0,
          },
        });

        //
        // restore stok
        //
        await tx.produk.update({
          where: {
            id: detail.produk.id,
          },

          data: {
            stok: {
              decrement: detail.jumlahStok,
            },
          },
        });
      }

      return await tx.barangMasuk.update({
        where: {
          id: barangMasukId,
        },

        data: {
          status: status
            ? STATUS_INVENTORI_TYPE.PENDING
            : STATUS_INVENTORI_TYPE.DRAFT,
          postedAt: null,
        },

        select: {
          ...this.select,
          detailBarangMasuks: {
            select: {
              id: true,
              jumlahBox: true,
              createdAt: true,
              updatedAt: true,
              jumlahStok: true,
              sisaStok: true,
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
    });

    // check result
    if (!result) return null;

    // generate img urls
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
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
      detailBarangMasuks: result.detailBarangMasuks.map((item) => ({
        ...item,
        stokMinimum: item.produk.stokMinimum,
        produk: {
          ...item.produk,
          hargaBeli: item.produk.hargaBeliTerakhir,
          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  // cancel posted tx
  static async cancelPostedTx(params: {
    barangMasukId: number;
    status?: STATUS_INVENTORI_TYPE.PENDING;
    tx: Prisma.TransactionClient;
  }): Promise<ResponseBarangMasukWithDetailType | null> {
    const { barangMasukId, status, tx } = params;

    const details = await tx.detailBarangMasuk.findMany({
      where: {
        barangMasukId,
      },

      select: {
        id: true,
        jumlahStok: true,
        produk: {
          select: {
            id: true,
            stok: true,
          },
        },
      },
    });

    //
    // restore batch
    //
    for (const detail of details) {
      await tx.detailBarangMasuk.update({
        where: {
          id: detail.id,
        },

        data: {
          sisaStok: 0,
        },
      });

      //
      // restore stok
      //
      await tx.produk.update({
        where: {
          id: detail.produk.id,
        },

        data: {
          stok: {
            decrement: detail.jumlahStok,
          },
        },
      });
    }

    const resultUpdate = await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },

      data: {
        status: status
          ? STATUS_INVENTORI_TYPE.PENDING
          : STATUS_INVENTORI_TYPE.DRAFT,
        postedAt: null,
      },

      select: {
        ...this.select,
        detailBarangMasuks: {
          select: {
            id: true,
            jumlahBox: true,
            createdAt: true,
            updatedAt: true,
            jumlahStok: true,
            sisaStok: true,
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
    // check result
    if (!resultUpdate) return null;

    // generate img urls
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
      status: resultUpdate.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(resultUpdate.totalNilai),
      detailBarangMasuks: resultUpdate.detailBarangMasuks.map((item) => ({
        ...item,
        stokMinimum: item.produk.stokMinimum,
        produk: {
          ...item.produk,
          hargaBeli: item.produk.hargaBeliTerakhir,
          kategori: {
            ...item.produk.kategori,
          },
        },
      })),
    });
  }

  // increment total nilai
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

    if (!result) return null;

    return toResponseBarangMasuk({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
    });
  }

  // decrement total nilai
  static async decrementTotalNilai(params: {
    id: number;
    totalNilai: number;
  }): Promise<ResponseBarangMasukType | null> {
    const { id, totalNilai } = params;
    const result = await prisma.$transaction(async (tx) => {
      // find
      const findBarangMasuk = await tx.barangMasuk.findUnique({
        where: {
          id,
        },
        select: {
          totalNilai: true,
        },
      });

      if (!findBarangMasuk) throw new Error("Barang masuk tidak ditemukan");

      // decrement if total nilai === 0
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

    if (!result) return null;

    return toResponseBarangMasuk({
      ...result,
      status: result.status as STATUS_INVENTORI_TYPE,
      totalNilai: Number(result.totalNilai),
    });
  }

  // delete barang masuk
  static async delete(id: number): Promise<boolean> {
    // call db
    const result = await prisma.barangMasuk.delete({
      where: {
        id,
      },
    });

    // check result
    if (!result) return false;

    return true;
  }

  // delete many
  static async deleteMany(ids: number[]): Promise<boolean> {
    // call db
    const result = await prisma.barangMasuk.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    });

    // check result
    if (!result) return false;

    return true;
  }

  // find by kode referensi for verifikasi return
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

    if (!result) return null;

    return result.id;
  }

  // find by id for invoice
  static async findByIdForInvoice(
    id: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    // call db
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
            jumlahStok: true,
            sisaStok: true,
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

    // check result
    if (!result) return null;

    // get author
    const author = result.riwayatPengajuanBarangs.find(
      (item) => item.author.role === ROLE_INTERNAL_TYPE.KASIR,
    )?.author;

    // get tanggal di ajukan
    const tanggalDiajukan = result.riwayatPengajuanBarangs.find(
      (item) => item.status === STATUS_INVENTORI_TYPE.PENDING,
    )?.createdAt;

    // generate img urls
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
