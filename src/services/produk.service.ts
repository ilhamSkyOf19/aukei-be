import { differenceInDays } from "date-fns";
import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  RequestCreateProdukType,
  ResponseProdukType,
  ResponseGetModalType,
  ResponsePantauStokWithMetaType,
  ResponseProdukOptionType,
  ResponseProdukOptionWithMetaType,
  ResponseProdukKasirWithMetaType,
  ResponseProdukWithMetaType,
  STATUS_PERGERAKAN,
  RequestUpdateProdukType,
} from "../models/produk.model";
import {
  ROLE_INTERNAL_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";
import { AppError } from "../types/response.type";
import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import { generateImgHash } from "../helpers/generateImgHash";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "produk");

export class ProdukServices {
  private static select: Prisma.ProdukSelect = {
    id: true,
    nama: true,
    kode: true,
    hargaBeliTerakhir: true,
    hargaJual: true,
    stok: true,
    isiPerBox: true,
    stokMinimum: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
    hargaModalRataRata: true,
    hargaPpn: true,
    img: true,

    kategori: {
      select: {
        id: true,
        nama: true,
        keterangan: true,
      },
    },
  };

  static async create(
    req: RequestCreateProdukType & { img: string },
  ): Promise<ResponseProdukType | null> {
    // Hitung hash hanya jika ada gambar baru
    const imgHash = req.img ? await generateImgHash(req.img) : undefined;

    const result = await prisma.produk.create({
      data: {
        kategoriId: req.kategoriId,
        nama: req.nama,
        kode: req.kode && req.kode !== "undefined" ? req.kode : null,
        hargaBeliTerakhir: req.hargaBeli,
        hargaJual: req.hargaJual,
        isiPerBox: req.isiPerBox,
        stokMinimum: req.stokMinimum,
        img: req.img,
        imgHash,
      },
      select: this.select,
    });

    if (result.img) {
      result.img = generateImgUrl({
        filename: result.img,
        folderPath: "produk",
      });
    }

    return {
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    };
  }

  static async update(
    id: number,
    req: RequestUpdateProdukType & { img?: string },
  ): Promise<ResponseProdukType | null> {
    const { kategoriId, hargaBeli, ...produk } = req;

    // Hitung hash hanya jika ada gambar baru
    const imgHash = req.img ? await generateImgHash(req.img) : undefined;

    const result = await prisma.produk.update({
      where: {
        id,
      },
      data: {
        ...produk,
        kode: req.kode && req.kode !== "undefined" ? req.kode : null,
        ...(req.img && { img: req.img, imgHash }),
        hargaBeliTerakhir: hargaBeli,
        ...(kategoriId && {
          kategori: {
            connect: {
              id: req.kategoriId,
            },
          },
        }),
      },
      select: this.select,
    });

    if (result.img) {
      result.img = generateImgUrl({
        filename: result.img,
        folderPath: "produk",
      });
    }

    return {
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    };
  }

  static async findAll(
    query: PaginationType & {
      kategori?: number;
    },
  ): Promise<ResponseProdukWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, kategori } = query;

    const currentPage = page < 1 ? 1 : page;
    const sortDirection = sort === "desc" ? "DESC" : "ASC";

    const conditional: Prisma.ProdukWhereInput = {
      ...(kategori && {
        kategoriId: kategori,
      }),
      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },
          {
            kode: {
              contains: search,
            },
          },
          {
            kategori: {
              nama: {
                contains: search,
              },
            },
          },
        ],
      }),
    };

    const skip = (currentPage - 1) * limit;

    const [totalData, orderedIds] = await Promise.all([
      prisma.produk.count({
        where: conditional,
      }),

      prisma.$queryRaw<{ id: number }[]>`
      SELECT p.id
      FROM produk AS p
      WHERE
        ${kategori ? Prisma.sql`p.kategoriId = ${kategori}` : Prisma.sql`1 = 1`}
        ${
          search
            ? Prisma.sql`
              AND (
                p.nama LIKE ${`%${search}%`}
                OR p.kode LIKE ${`%${search}%`}
                OR EXISTS (
                  SELECT 1
                  FROM kategori_produk AS k
                  WHERE k.id = p.kategoriId
                    AND k.nama LIKE ${`%${search}%`}
                )
              )
            `
            : Prisma.empty
        }
      ORDER BY
        REGEXP_REPLACE(p.nama, '[0-9]+', '') ${Prisma.raw(sortDirection)},
        CAST(
          COALESCE(
            REGEXP_SUBSTR(p.nama, '[0-9]+'),
            '0'
          ) AS UNSIGNED
        ) ${Prisma.raw(sortDirection)},
        p.nama ${Prisma.raw(sortDirection)},
        p.id ASC
      LIMIT ${limit}
      OFFSET ${skip}
    `,
    ]);

    const totalPage = Math.ceil(totalData / limit);

    if (orderedIds.length === 0) {
      return {
        data: [],
        meta: {
          totalData,
          totalPage,
          currentPage,
          limit,
        },
      };
    }

    const result = await prisma.produk.findMany({
      where: {
        ...conditional,
        id: {
          in: orderedIds.map(({ id }) => id),
        },
      },
      select: this.select,
    });

    const resultMap = new Map(result.map((item) => [item.id, item]));

    const sortedResult = orderedIds
      .map(({ id }) => resultMap.get(id))
      .filter((item) => item !== undefined);

    const data = sortedResult.map((item) => ({
      ...item,
      img: item.img
        ? generateImgUrl({
            filename: item.img,
            folderPath: "produk",
          })
        : item.img,
      hargaBeli: item.hargaBeliTerakhir,
      hargaModalRataRata: Number(item.hargaModalRataRata),
      hargaPpn: Number(item.hargaPpn),
    }));

    return {
      data,
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  static async findAllForChoose(params: {
    search: string;
    kategori: number;
    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponseProdukOptionType[] | null> {
    const { search, kategori, role } = params;

    const isOwner: boolean = role === ROLE_INTERNAL_TYPE.OWNER;

    const conditional: Prisma.ProdukWhereInput = {
      isActive: true,

      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },
          {
            kode: {
              contains: search,
            },
          },
        ],
      }),

      ...(kategori && {
        kategoriId: kategori,
      }),
    };

    const conditions: Prisma.Sql[] = [Prisma.sql`p.isActive = true`];

    if (search) {
      const searchValue = `%${search}%`;

      conditions.push(
        Prisma.sql`
        (
          p.nama LIKE ${searchValue}
          OR p.kode LIKE ${searchValue}
        )
      `,
      );
    }

    if (kategori) {
      conditions.push(Prisma.sql`p.kategoriId = ${kategori}`);
    }

    const orderedIds = await prisma.$queryRaw<{ id: number }[]>`
    SELECT p.id
    FROM produk AS p
    WHERE ${Prisma.join(conditions, " AND ")}
    ORDER BY
      REGEXP_REPLACE(p.nama, '[0-9]+', '') ASC,
      CAST(
        COALESCE(
          REGEXP_SUBSTR(p.nama, '[0-9]+'),
          '0'
        ) AS UNSIGNED
      ) ASC,
      p.nama ASC,
      p.id ASC
    LIMIT 12
  `;

    if (orderedIds.length === 0) {
      return [];
    }

    const result = await prisma.produk.findMany({
      where: {
        ...conditional,
        id: {
          in: orderedIds.map(({ id }) => id),
        },
      },
      select: {
        id: true,
        nama: true,
        kode: true,
        img: true,
        stok: true,

        kategori: {
          select: {
            nama: true,
          },
        },

        hargaBeliTerakhir: true,
        hargaModalRataRata: true,
      },
    });

    const resultMap = new Map(result.map((item) => [item.id, item]));

    const sortedResult = orderedIds
      .map(({ id }) => resultMap.get(id))
      .filter((item) => item !== undefined);

    return sortedResult.map((item) => ({
      ...item,
      img: item.img
        ? generateImgUrl({
            filename: item.img,
            folderPath: "produk",
          })
        : item.img,
      kategori: item.kategori.nama,
      hargaBeli: item.hargaBeliTerakhir,
      hargaModalRataRata: isOwner
        ? Number(item.hargaModalRataRata) > 0
          ? Number(item.hargaModalRataRata)
          : Number(item.hargaBeliTerakhir)
        : 0,
    }));
  }

  static async findAllForChooseInfinity(
    params: PaginationType & {
      kategori?: number;
      role: ROLE_INTERNAL_TYPE;
    },
  ): Promise<ResponseProdukOptionWithMetaType> {
    const { page = 1, limit = 28, search, kategori, role } = params;

    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.max(Number(limit) || 28, 1);

    const skip = (currentPage - 1) * currentLimit;

    const isOwner: boolean = role === ROLE_INTERNAL_TYPE.OWNER;

    const conditional: Prisma.ProdukWhereInput = {
      isActive: true,

      ...(search?.trim() && {
        OR: [
          {
            nama: {
              contains: search.trim(),
            },
          },
          {
            kode: {
              contains: search.trim(),
            },
          },
        ],
      }),

      ...(kategori && {
        kategoriId: kategori,
      }),
    };

    const searchValue = search?.trim();

    const conditions: Prisma.Sql[] = [Prisma.sql`p.isActive = true`];

    if (searchValue) {
      const searchPattern = `%${searchValue}%`;

      conditions.push(
        Prisma.sql`
        (
          p.nama LIKE ${searchPattern}
          OR p.kode LIKE ${searchPattern}
        )
      `,
      );
    }

    if (kategori) {
      conditions.push(Prisma.sql`p.kategoriId = ${kategori}`);
    }

    const [orderedIds, total] = await prisma.$transaction([
      prisma.$queryRaw<{ id: number }[]>`
      SELECT p.id
      FROM produk AS p
      WHERE ${Prisma.join(conditions, " AND ")}
      ORDER BY
        REGEXP_REPLACE(p.nama, '[0-9]+', '') ASC,
        CAST(
          COALESCE(
            REGEXP_SUBSTR(p.nama, '[0-9]+'),
            '0'
          ) AS UNSIGNED
        ) ASC,
        p.nama ASC,
        p.id ASC
      LIMIT ${currentLimit}
      OFFSET ${skip}
    `,

      prisma.produk.count({
        where: conditional,
      }),
    ]);

    const totalPages = Math.ceil(total / currentLimit);

    const hasNextPage = currentPage < totalPages;

    if (orderedIds.length === 0) {
      return {
        data: [],
        meta: {
          currentPage,
          limit: currentLimit,
          totalData: total,
          totalPage: totalPages,
          hasNextPage,
        },
      };
    }

    const result = await prisma.produk.findMany({
      where: {
        ...conditional,
        id: {
          in: orderedIds.map(({ id }) => id),
        },
      },
      select: {
        id: true,
        nama: true,
        kode: true,
        img: true,
        stok: true,

        kategori: {
          select: {
            nama: true,
          },
        },

        hargaBeliTerakhir: true,
        hargaModalRataRata: true,
      },
    });

    const resultMap = new Map(result.map((item) => [item.id, item]));

    const sortedResult = orderedIds
      .map(({ id }) => resultMap.get(id))
      .filter((item) => item !== undefined);

    const data: ResponseProdukOptionType[] = sortedResult.map((item) => ({
      ...item,

      img: item.img
        ? generateImgUrl({
            filename: item.img,
            folderPath: "produk",
          })
        : item.img,

      kategori: item.kategori.nama,

      hargaBeli: item.hargaBeliTerakhir,

      hargaModalRataRata: isOwner
        ? Number(item.hargaModalRataRata) > 0
          ? Number(item.hargaModalRataRata)
          : Number(item.hargaBeliTerakhir)
        : 0,
    }));

    return {
      data,
      meta: {
        currentPage,
        limit: currentLimit,
        totalData: total,
        totalPage: totalPages,
        hasNextPage,
      },
    };
  }

  static async findById(params: {
    id: number;
    withActive?: boolean;
  }): Promise<ResponseProdukType | null> {
    const { id, withActive } = params;

    const result = await prisma.produk.findUnique({
      where: {
        id,
        ...(withActive && { isActive: true }),
      },
      select: {
        ...this.select,
      },
    });

    if (!result) return null;

    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return {
      ...result,

      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    };
  }

  static async findManyProdukById(
    ids: number[],
  ): Promise<ResponseProdukType[]> {
    const result = await prisma.produk.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: this.select,
    });

    return result.map((item) => ({
      ...item,
      hargaBeli: item.hargaBeliTerakhir,
      hargaModalRataRata: Number(item.hargaModalRataRata),
      hargaPpn: Number(item.hargaPpn),
    }));
  }

  static async updateIsActive(params: {
    id: number;
    isActive: boolean;
  }): Promise<ResponseProdukType | null> {
    const { id, isActive } = params;
    const result = await prisma.produk.update({
      where: {
        id,
      },
      data: {
        isActive,
      },
      select: this.select,
    });

    if (!result) return null;

    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return {
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    };
  }

  static async delete(params: { id: number }): Promise<boolean> {
    const result = await prisma.produk.delete({
      where: {
        id: params.id,
      },
    });

    return result ? true : false;
  }

  static async decrementStok(params: {
    id: number;
    stok: number;
  }): Promise<ResponseProdukType | null> {
    const { id, stok } = params;
    const result = await prisma.produk.update({
      where: {
        id,
      },
      data: {
        stok: {
          decrement: stok,
        },
      },
      select: this.select,
    });

    if (!result) return null;

    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return {
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    };
  }

  static async incrementStok(params: {
    id: number;
    stok: number;
  }): Promise<ResponseProdukType | null> {
    const { id, stok } = params;
    const result = await prisma.produk.update({
      where: {
        id,
      },
      data: {
        stok: {
          increment: stok,
        },
      },
      select: this.select,
    });

    if (!result) return null;

    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return {
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    };
  }

  static async findAllForKasirWithPelanggan(params: {
    pelangganId?: number;
    kategori?: number;
    search?: string;
    page?: number;
  }): Promise<ResponseProdukKasirWithMetaType | null> {
    const { pelangganId, kategori, search, page = 1 } = params;

    const limit = 28;
    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.ProdukWhereInput = {
      isActive: true,

      ...(kategori && {
        kategoriId: kategori,
      }),

      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },
        ],
      }),
    };

    const totalData = await prisma.produk.count({
      where: conditional,
    });

    const result = await prisma.produk.findMany({
      where: conditional,

      select: {
        id: true,
        nama: true,
        kode: true,
        hargaJual: true,
        stok: true,
        img: true,
        hargaPpn: true,
        hargaModalRataRata: true,

        kategori: {
          select: {
            id: true,
            nama: true,
            keterangan: true,
          },
        },

        ...(pelangganId && {
          transactionDetails: {
            where: {
              transaction: {
                pelangganId,
                status: TRANSACTION_STATUS_TYPE.COMPLETED,
              },
            },

            orderBy: {
              transaction: {
                completedAt: "desc",
              },
            },

            take: 1,

            select: {
              hargaJual: true,
            },
          },
        }),
      },
    });

    /**
     * SORT BERDASARKAN NAMA
     *
     * Tidak melakukan deduplicate.
     * Jika ada 2 produk dengan nama sama tetapi ID berbeda,
     * keduanya tetap dipertahankan.
     */
    const sortedResult = [...result].sort((a, b) =>
      a.nama.localeCompare(b.nama, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );

    const skip = (currentPage - 1) * limit;

    const paginatedResult = sortedResult.slice(skip, skip + limit);

    paginatedResult.forEach((item) => {
      item.img = generateImgUrl({
        filename: item.img,
        folderPath: "produk",
      });
    });

    return {
      data: paginatedResult.map((item) => ({
        kategori: item.kategori,
        id: item.id,
        nama: item.nama,
        kode: item.kode,
        hargaJual: item.hargaJual,
        stok: item.stok,
        hargaPpn: Number(item.hargaPpn),
        img: item.img,
        hargaModalRataRata: Number(item.hargaModalRataRata),

        hargaJualTerakhirTransaksi:
          item.transactionDetails && item.transactionDetails.length > 0
            ? Number(item.transactionDetails[0].hargaJual)
            : undefined,
      })),

      meta: {
        totalData,
        totalPage: Math.ceil(totalData / limit),
        currentPage,
        limit,
      },
    };
  }

  static async checkRelation(params: { id: number }): Promise<boolean> {
    const result = await prisma.produk.findFirst({
      where: {
        id: params.id,
        OR: [
          {
            detailBarangMasuks: {
              some: {},
            },
          },
          {
            detailBarangKeluars: {
              some: {},
            },
          },
          {
            notifikasiProduks: {
              some: {},
            },
          },
          {
            transactionDetails: {
              some: {},
            },
          },
        ],
      },
    });

    return result !== null;
  }

  static async pantauanStok(
    query: PaginationType & {
      kategori?: number;
    },
    noLimit?: boolean,
  ): Promise<ResponsePantauStokWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, kategori } = query;

    const currentPage = Math.max(page, 1);

    const conditional: Prisma.ProdukWhereInput = {
      ...(kategori && { kategoriId: kategori }),

      ...(search && {
        OR: [
          {
            nama: {
              contains: search,
            },
          },
          {
            kode: {
              contains: search,
            },
          },
          {
            kategori: {
              nama: {
                contains: search,
              },
            },
          },
        ],
      }),
    };

    const totalData = await prisma.produk.count({
      where: conditional,
    });

    const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);

    const result = await prisma.produk.findMany({
      where: conditional,

      ...(noLimit
        ? {}
        : {
            skip: (currentPage - 1) * limit,
            take: limit,
          }),

      select: {
        ...this.select,

        detailBarangMasuks: {
          orderBy: {
            barangMasuk: {
              tanggalMasuk: "desc",
            },
          },

          select: {
            jumlahBox: true,
            isiPerBox: true,

            barangMasuk: {
              select: {
                kodeReferensi: true,
                tanggalMasuk: true,
              },
            },
          },
        },
      },

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },
    });

    if (result.length === 0) {
      return null;
    }

    result.forEach((item) => {
      if (item.img) {
        item.img = generateImgUrl({
          filename: item.img,
          folderPath: "produk",
        });
      }
    });

    const data = result.map((item) => {
      const lastRestock = item.detailBarangMasuks.find((item) =>
        item.barangMasuk.kodeReferensi.includes("BM"),
      );

      const tanggalRestock: Date | undefined =
        lastRestock?.barangMasuk.tanggalMasuk;

      const jumlahRestock: number =
        (lastRestock?.jumlahBox ?? 0) * (lastRestock?.isiPerBox ?? 0);

      const hariSejakRestock: number = tanggalRestock
        ? differenceInDays(new Date(), tanggalRestock)
        : 0;

      const stokTerjual: number = jumlahRestock - item.stok;

      const persentaseTerjual: number =
        jumlahRestock > 0 ? (stokTerjual / jumlahRestock) * 100 : 0;

      let statusPergerakan: STATUS_PERGERAKAN | null;

      if (tanggalRestock === undefined) {
        statusPergerakan = null;
      } else {
        if (hariSejakRestock <= 30) {
          if (persentaseTerjual >= 70) {
            statusPergerakan = STATUS_PERGERAKAN.CEPAT;
          } else if (persentaseTerjual >= 30) {
            statusPergerakan = STATUS_PERGERAKAN.NORMAL;
          } else {
            statusPergerakan = STATUS_PERGERAKAN.LAMBAT;
          }
        } else {
          if (persentaseTerjual >= 80) {
            statusPergerakan = STATUS_PERGERAKAN.CEPAT;
          } else if (persentaseTerjual >= 50) {
            statusPergerakan = STATUS_PERGERAKAN.NORMAL;
          } else {
            statusPergerakan = STATUS_PERGERAKAN.LAMBAT;
          }
        }
      }

      return {
        ...{
          ...item,
          hargaBeli: item.hargaBeliTerakhir,
          hargaModalRataRata: Number(item.hargaModalRataRata),
          hargaPpn: Number(item.hargaPpn),
        },

        restockTerakhir: tanggalRestock ?? null,

        statusPergerakan,
      };
    });

    return {
      data,

      meta: {
        totalData,
        totalPage,
        currentPage: noLimit ? 1 : currentPage,
        limit: noLimit ? totalData : limit,
      },
    };
  }

  static async getModalHarga(params: {
    produkId: number;
  }): Promise<ResponseGetModalType> {
    const produk = await prisma.produk.findUnique({
      where: {
        id: params.produkId,
      },

      select: {
        stok: true,
        hargaModalRataRata: true,
      },
    });

    if (!produk) {
      throw new AppError("Produk tidak ditemukan.", 404, ["produk_not_found"]);
    }

    if (produk.stok <= 0) {
      throw new AppError(
        "Produk tidak memiliki stok yang dapat dihitung.",
        400,
        ["empty_stok"],
      );
    }

    const totalStok = produk.stok;

    const hargaModalRataRata = Number(produk.hargaModalRataRata);

    const totalModal = hargaModalRataRata * totalStok;

    return {
      totalModal,
      totalStok,
    };
  }

  static async updateHargaJual(
    id: number,
    hargaJual: number,
  ): Promise<ResponseProdukType | null> {
    const result = await prisma.produk.update({
      where: {
        id,
      },
      data: {
        hargaJual,
      },
      select: this.select,
    });

    if (!result)
      throw new AppError("Produk tidak ditemukan.", 404, ["not_found"]);

    return {
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    };
  }

  static async updateHargaPpnAllProduk(): Promise<{ updated: number }> {
    const pajak = await prisma.pajak.findFirst();

    if (!pajak) {
      throw new AppError("Konfigurasi pajak belum diatur");
    }

    const ppnValue = Number(pajak.ppn);

    const multiplier = 1 + ppnValue / 100;

    const produkList = await prisma.produk.findMany({
      select: {
        id: true,
        hargaModalRataRata: true,
        hargaJual: true,
      },
    });

    const result = await prisma.$transaction(
      async (tx) => {
        const updates = await Promise.all(
          produkList.map((produk) => {
            const base = produk.hargaJual;

            const hargaPpn = base * multiplier;

            return tx.produk.update({
              where: { id: produk.id },
              data: { hargaPpn },
            });
          }),
        );

        return updates;
      },
      {
        timeout: 30_000,
      },
    );

    return { updated: result.length };
  }

  static async generateAllImgHash() {
    const produk = await prisma.produk.findMany({
      where: {
        img: {
          not: undefined,
        },
      },
      select: {
        id: true,
        nama: true,
        img: true,
        imgHash: true,
      },
    });

    let totalBerhasil = 0;
    let totalGagal = 0;
    let totalDilewati = 0;

    const errors: {
      id: number;
      nama: string;
      img: string;
      message: string;
    }[] = [];

    console.log(`Total produk dengan gambar: ${produk.length}`);

    for (const item of produk) {
      if (!item.img) {
        totalDilewati++;
        continue;
      }

      try {
        // Ambil nama file dari path gambar
        const filename = path.basename(item.img);

        const filePath = path.join(UPLOAD_DIR, filename);

        // Pastikan file gambar tersedia
        const buffer = await fs.readFile(filePath);

        // Generate SHA-256
        const imgHash = crypto
          .createHash("sha256")
          .update(buffer)
          .digest("hex");

        // Lewati jika hash sudah sama
        if (item.imgHash === imgHash) {
          totalDilewati++;
          continue;
        }

        // Simpan hash ke database
        await prisma.produk.update({
          where: {
            id: item.id,
          },
          data: {
            imgHash,
          },
        });

        totalBerhasil++;

        console.log(`[BERHASIL] ${item.nama} | ${filename}`);
      } catch (error) {
        totalGagal++;

        const message =
          error instanceof Error ? error.message : "Terjadi kesalahan";

        errors.push({
          id: item.id,
          nama: item.nama,
          img: item.img,
          message,
        });

        console.error(`[GAGAL] ${item.nama} | ${item.img}: ${message}`);
      }
    }

    const summary = {
      totalData: produk.length,
      totalBerhasil,
      totalGagal,
      totalDilewati,
      errors,
    };

    return summary;
  }
}
