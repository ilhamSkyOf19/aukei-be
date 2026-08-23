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

  // recalculate harga modal rata rata
  private static async recalculateHargaModalRataRataTx(
    produkId: number,
    tx: Prisma.TransactionClient,
  ): Promise<number> {
    const batches = await tx.detailBarangMasuk.findMany({
      where: {
        produkId,
        sisaStok: {
          gt: 0,
        },
      },
      select: {
        hargaBeli: true,
        sisaStok: true,
      },
    });

    if (!batches.length) {
      return 0;
    }

    let totalModal = 0;
    let totalStok = 0;

    for (const batch of batches) {
      totalModal += Number(batch.hargaBeli) * batch.sisaStok;

      totalStok += batch.sisaStok;
    }

    if (totalStok <= 0) {
      return 0;
    }

    return totalModal / totalStok;
  }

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
      ownerAuthorId?: number;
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

  // find all by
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
    const { barangMasukId, produks, status, barangMasukDetails } = req;

    const result = await prisma.$transaction(async (tx) => {
      // ========================================================
      // 1. UPDATE STATUS BARANG MASUK
      // ========================================================
      await tx.barangMasuk.update({
        where: {
          id: barangMasukId,
        },

        data: {
          status,
          postedAt: new Date(),
        },
      });

      // ========================================================
      // 2. UPDATE SISA STOK BATCH
      // ========================================================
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

      // ========================================================
      // 3. UPDATE PRODUK
      // ========================================================
      for (const item of produks) {
        // ------------------------------------------------------
        // Hitung ulang harga modal rata-rata
        // ------------------------------------------------------
        const hargaModalRataRata = await this.recalculateHargaModalRataRataTx(
          item.id,
          tx,
        );

        // ------------------------------------------------------
        // Update produk
        // ------------------------------------------------------
        await tx.produk.update({
          where: {
            id: item.id,
          },

          data: {
            stok: item.stok,

            hargaBeliTerakhir: item.hargaBeliTerakhir,

            hargaModalRataRata,
          },
        });
      }

      // ========================================================
      // 4. FIND BARANG MASUK TERBARU
      // ========================================================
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

      // ========================================================
      // 5. CHECK RESULT
      // ========================================================
      if (!findBarangMasuk) {
        return null;
      }

      return findBarangMasuk;
    });

    // ============================================================
    // 6. CHECK RESULT
    // ============================================================
    if (!result) {
      return null;
    }

    // ============================================================
    // 7. GENERATE IMAGE URL
    // ============================================================
    result.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    // ============================================================
    // 8. RETURN
    // ============================================================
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
    const { barangMasukId, produks, status, barangMasukDetails } = req;

    // ============================================================
    // 1. UPDATE STATUS BARANG MASUK
    // ============================================================
    await tx.barangMasuk.update({
      where: {
        id: barangMasukId,
      },
      data: {
        status,
        postedAt: new Date(),
      },
    });

    // ============================================================
    // 2. UPDATE SISA STOK BATCH
    // ============================================================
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

    // ============================================================
    // 3. UPDATE STOK PRODUK + HARGA MODAL RATA-RATA
    // ============================================================
    for (const item of produks) {
      const hargaModalRataRata = await this.recalculateHargaModalRataRataTx(
        item.id,
        tx,
      );

      await tx.produk.update({
        where: {
          id: item.id,
        },
        data: {
          stok: item.stok,
          hargaBeliTerakhir: item.hargaBeliTerakhir,
          hargaModalRataRata,
        },
      });
    }

    // ============================================================
    // 4. AMBIL BARANG MASUK TERBARU
    // ============================================================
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

    // ============================================================
    // 5. CHECK RESULT
    // ============================================================
    if (!findBarangMasuk) {
      return null;
    }

    // ============================================================
    // 6. GENERATE IMAGE URL
    // ============================================================
    findBarangMasuk.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    // ============================================================
    // 7. RETURN RESPONSE
    // ============================================================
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
    tx: Prisma.TransactionClient,
    status?: STATUS_INVENTORI_TYPE.PENDING,
  ): Promise<ResponseBarangMasukWithDetailType | null> {
    // ============================================================
    // 1. AMBIL DETAIL BARANG MASUK
    // ============================================================
    const details = await tx.detailBarangMasuk.findMany({
      where: {
        barangMasukId,
      },

      select: {
        id: true,
        jumlahStok: true,
        sisaStok: true,

        produk: {
          select: {
            id: true,
            stok: true,
          },
        },
      },
    });

    // ============================================================
    // 2. CHECK DETAIL
    // ============================================================
    if (!details.length) {
      return null;
    }

    // ============================================================
    // 3. GROUP PRODUK
    // ============================================================
    const produkMap = new Map<
      number,
      {
        produkId: number;
        totalStok: number;
        stokSekarang: number;
      }
    >();

    for (const detail of details) {
      const produkId = detail.produk.id;

      const existing = produkMap.get(produkId);

      if (existing) {
        existing.totalStok += detail.jumlahStok;
      } else {
        produkMap.set(produkId, {
          produkId,
          totalStok: detail.jumlahStok,
          stokSekarang: detail.produk.stok,
        });
      }
    }

    // ============================================================
    // 4. RESTORE BATCH
    // ============================================================
    for (const detail of details) {
      await tx.detailBarangMasuk.update({
        where: {
          id: detail.id,
        },

        data: {
          sisaStok: 0,
        },
      });
    }

    // ============================================================
    // 5. RESTORE STOK + HITUNG ULANG MODAL
    // ============================================================
    for (const item of produkMap.values()) {
      // ----------------------------------------------------------
      // Hitung stok produk setelah barang masuk dibatalkan
      // ----------------------------------------------------------
      const stokBaru = item.stokSekarang - item.totalStok;

      if (stokBaru < 0) {
        throw new AppError(
          "Stok produk tidak mencukupi untuk membatalkan barang masuk.",
          400,
          ["stok_tidak_mencukupi"],
        );
      }

      // ----------------------------------------------------------
      // Ambil batch aktif setelah batch barang masuk
      // sudah dihapus dari sisa stok
      // ----------------------------------------------------------
      const batches = await tx.detailBarangMasuk.findMany({
        where: {
          produkId: item.produkId,

          sisaStok: {
            gt: 0,
          },
        },

        select: {
          hargaBeli: true,
          sisaStok: true,
        },
      });

      // ----------------------------------------------------------
      // Hitung ulang total modal
      // ----------------------------------------------------------
      let totalModal = 0;
      let totalStok = 0;

      for (const batch of batches) {
        totalModal += Number(batch.hargaBeli) * batch.sisaStok;

        totalStok += batch.sisaStok;
      }

      // ----------------------------------------------------------
      // Hitung harga modal rata-rata baru
      // ----------------------------------------------------------
      const hargaModalRataRata = totalStok > 0 ? totalModal / totalStok : 0;

      // ----------------------------------------------------------
      // Update produk
      // ----------------------------------------------------------
      await tx.produk.update({
        where: {
          id: item.produkId,
        },

        data: {
          stok: stokBaru,
          hargaModalRataRata,
        },
      });
    }

    // ============================================================
    // 6. UPDATE BARANG MASUK
    // ============================================================
    const result = await tx.barangMasuk.update({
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

    // ============================================================
    // 7. CHECK RESULT
    // ============================================================
    if (!result) {
      return null;
    }

    // ============================================================
    // 8. GENERATE IMAGE URL
    // ============================================================
    result.detailBarangMasuks.forEach((item) => {
      if (item.produk.img) {
        item.produk.img = generateImgUrl({
          filename: item.produk.img,
          folderPath: "produk",
        });
      }
    });

    // ============================================================
    // 9. RESPONSE
    // ============================================================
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
