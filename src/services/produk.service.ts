import { differenceInDays } from "date-fns";
import { Prisma } from "../../generated/prisma/client";
import prisma from "../libs/prisma";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import {
  CreateProdukType,
  ProdukResponseType,
  ResponseGetModalType,
  ResponsePantauStokWithMetaType,
  ResponseProdukForChooseType,
  ResponseProdukForChooseWithMetaType,
  ResponseProdukForKasirWithMetaType,
  ResponseProdukWithMetaType,
  STATUS_PERGERAKAN,
  toProdukResponse,
  UpdateProdukType,
} from "../models/produk.model";
import {
  ROLE_INTERNAL_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { generateImgUrl } from "../utils/utils";
import { AppError } from "../types/response.type";
import { sortNamaProduk } from "../helpers/sort";

export class ProdukServices {
  private static select = {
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
    req: CreateProdukType & { img: string },
  ): Promise<ProdukResponseType | null> {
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
      },
      select: this.select,
    });

    // generate img url
    if (result.img) {
      result.img = generateImgUrl({
        filename: result.img,
        folderPath: "produk",
      });
    }

    return toProdukResponse({
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    });
  }

  static async update(
    id: number,
    req: UpdateProdukType & { img?: string },
  ): Promise<ProdukResponseType | null> {
    const { kategoriId, hargaBeli, ...produk } = req;
    const result = await prisma.produk.update({
      where: {
        id,
      },
      data: {
        ...produk,
        kode: req.kode && req.kode !== "undefined" ? req.kode : null,
        ...(req.img && { img: req.img }),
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

    // generate img url
    if (result.img) {
      result.img = generateImgUrl({
        filename: result.img,
        folderPath: "produk",
      });
    }

    return toProdukResponse({
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    });
  }

  static async findAll(
    query: PaginationType & {
      kategori?: number;
    },
  ): Promise<ResponseProdukWithMetaType | null> {
    const { page = 1, limit = 8, search, sort, kategori } = query;

    const currentPage = page < 1 ? 1 : page;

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

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.produk.findMany({
      where: conditional,
      select: this.select,
    });

    const sortedResult = sortNamaProduk(result, sort ?? "asc");

    const paginatedResult = sortedResult.slice(
      (currentPage - 1) * limit,
      currentPage * limit,
    );

    // generate img urls
    paginatedResult.forEach((item) => {
      if (item.img) {
        item.img = generateImgUrl({
          filename: item.img,
          folderPath: "produk",
        });
      }
    });

    return {
      data: paginatedResult.map((item) => ({
        ...item,
        hargaBeli: item.hargaBeliTerakhir,
        hargaModalRataRata: Number(item.hargaModalRataRata),
        hargaPpn: Number(item.hargaPpn),
      })),
      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // find all for choose
  static async findAllForChoose(params: {
    search: string;
    kategori: number;
    role: ROLE_INTERNAL_TYPE;
  }): Promise<ResponseProdukForChooseType[] | null> {
    const { search, kategori, role } = params;

    // is owner
    const isOwner: boolean = role === ROLE_INTERNAL_TYPE.OWNER;

    // ================================
    // CONDITIONAL
    // ================================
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

      ...(kategori && { kategoriId: kategori }),
    };

    // ================================
    // GET DATA
    // ================================
    const result = await prisma.produk.findMany({
      where: conditional,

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

    // ================================
    // SORT NAMA PRODUK
    // ================================
    const sortedResult = sortNamaProduk(result, "asc");

    // ================================
    // TAKE 12 AFTER SORTING
    // ================================
    const limitedResult = sortedResult.slice(0, 12);

    // ================================
    // GENERATE IMAGE URL
    // ================================
    limitedResult.forEach((item) => {
      if (item.img) {
        item.img = generateImgUrl({
          filename: item.img,
          folderPath: "produk",
        });
      }
    });

    // ================================
    // RESPONSE
    // ================================
    return limitedResult.map((item) => ({
      ...item,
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
  ): Promise<ResponseProdukForChooseWithMetaType> {
    const { page = 1, limit = 28, search, kategori, role } = params;

    // ================================
    // PAGINATION
    // ================================
    const currentPage = Math.max(Number(page) || 1, 1);
    const currentLimit = Math.max(Number(limit) || 28, 1);

    const skip = (currentPage - 1) * currentLimit;

    // ================================
    // IS OWNER
    // ================================
    const isOwner: boolean = role === ROLE_INTERNAL_TYPE.OWNER;

    // ================================
    // CONDITIONAL
    // ================================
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

    // ================================
    // GET DATA + TOTAL
    // ================================
    const [result, total] = await prisma.$transaction([
      prisma.produk.findMany({
        where: conditional,

        skip,

        take: currentLimit,

        orderBy: {
          nama: "asc",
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
      }),

      prisma.produk.count({
        where: conditional,
      }),
    ]);

    // ================================
    // PAGINATION META
    // ================================
    const totalPages = Math.ceil(total / currentLimit);

    const hasNextPage = currentPage < totalPages;

    // ================================
    // GENERATE IMAGE URL
    // ================================
    result.forEach((item) => {
      if (item.img) {
        item.img = generateImgUrl({
          filename: item.img,
          folderPath: "produk",
        });
      }
    });

    // ================================
    // RESPONSE DATA
    // ================================
    const data: ResponseProdukForChooseType[] = result.map((item) => ({
      ...item,

      kategori: item.kategori.nama,

      hargaBeli: item.hargaBeliTerakhir,

      hargaModalRataRata: isOwner
        ? Number(item.hargaModalRataRata) > 0
          ? Number(item.hargaModalRataRata)
          : Number(item.hargaBeliTerakhir)
        : 0,
    }));

    // ================================
    // RESPONSE
    // ================================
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
  }): Promise<ProdukResponseType | null> {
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

    // generate img url
    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return toProdukResponse({
      ...result,

      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    });
  }

  // check many produk by id
  static async findManyProdukById(
    ids: number[],
  ): Promise<ProdukResponseType[]> {
    const result = await prisma.produk.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: this.select,
    });

    return result.map((item) =>
      toProdukResponse({
        ...item,
        hargaBeli: item.hargaBeliTerakhir,
        hargaModalRataRata: Number(item.hargaModalRataRata),
        hargaPpn: Number(item.hargaPpn),
      }),
    );
  }

  // update is active
  static async updateIsActive(params: {
    id: number;
    isActive: boolean;
  }): Promise<ProdukResponseType | null> {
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

    // generate img url
    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return toProdukResponse({
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    });
  }

  // delete
  static async delete(params: { id: number }): Promise<boolean> {
    const result = await prisma.produk.delete({
      where: {
        id: params.id,
      },
    });

    return result ? true : false;
  }

  // decrement stok
  static async decrementStok(params: {
    id: number;
    stok: number;
  }): Promise<ProdukResponseType | null> {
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

    // generate img url
    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return toProdukResponse({
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    });
  }

  // increment stok
  static async incrementStok(params: {
    id: number;
    stok: number;
  }): Promise<ProdukResponseType | null> {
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

    // generate img url
    result.img = generateImgUrl({
      filename: result.img,
      folderPath: "produk",
    });

    return toProdukResponse({
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    });
  }

  // find all with pelanggan
  static async findAllForKasirWithPelanggan(params: {
    pelangganId?: number;
    kategori?: number;
    search?: string;
    page?: number;
  }): Promise<ResponseProdukForKasirWithMetaType | null> {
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

  // check relation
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

    // Generate image URLs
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
        ...toProdukResponse({
          ...item,
          hargaBeli: item.hargaBeliTerakhir,
          hargaModalRataRata: Number(item.hargaModalRataRata),
          hargaPpn: Number(item.hargaPpn),
        }),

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

  // get harga modal all by produk id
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

  // update harga
  static async updateHargaJual(
    id: number,
    hargaJual: number,
  ): Promise<ProdukResponseType | null> {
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

    return toProdukResponse({
      ...result,
      hargaBeli: result.hargaBeliTerakhir,
      hargaModalRataRata: Number(result.hargaModalRataRata),
      hargaPpn: Number(result.hargaPpn),
    });
  }

  static async updateHargaPpnAllProduk(): Promise<{ updated: number }> {
    // 1. ambil konfigurasi pajak
    const pajak = await prisma.pajak.findFirst();

    if (!pajak) {
      throw new AppError("Konfigurasi pajak belum diatur");
    }

    const ppnValue = Number(pajak.ppn);

    const multiplier = 1 + ppnValue / 100;

    // 2. ambil semua produk yang dibutuhkan untuk hitung base harga
    const produkList = await prisma.produk.findMany({
      select: {
        id: true,
        hargaModalRataRata: true,
        hargaJual: true,
      },
    });

    // 3. hitung & update tiap produk dalam satu transaksi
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
}
