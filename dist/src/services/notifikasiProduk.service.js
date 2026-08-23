"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotifikasiProdukServices = void 0;
const helpers_1 = require("../helpers/helpers");
const prisma_1 = __importDefault(require("../libs/prisma"));
const utils_1 = require("../utils/utils");
class NotifikasiProdukServices {
    // create
    // static async create(
    //   req: CreateNotifikasiProdukType,
    // ): Promise<ResponseNotifikasiProdukType | null> {
    //   const { jenisNotifikasiProduk, produkId } = req;
    //   const result = await prisma.notifikasiProduk.create({
    //     data: {
    //       jenisNotifikasiProduk,
    //       produkId,
    //     },
    //     select: {
    //       id: true,
    //       jenisNotifikasiProduk: true,
    //       createdAt: true,
    //       updatedAt: true,
    //       produk: {
    //         select: {
    //           id: true,
    //           nama: true,
    //           kode: true,
    //         },
    //       },
    //     },
    //   });
    //   return toResponseNotifikasiProdukType({
    //     ...result,
    //     jenisNotifikasiProduk:
    //       result.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE,
    //     produk: result.produk,
    //   });
    // }
    // push notifikasi no raw
    static async pushNotifikasiAfterCheck(req) {
        await prisma_1.default.$transaction(async (tx) => {
            if (req.length) {
                await Promise.all(req.map((item) => tx.notifikasiProduk.upsert({
                    where: {
                        produkId: item.produkId,
                    },
                    create: {
                        produkId: item.produkId,
                        jenisNotifikasiProduk: item.jenisNotifikasiProduk,
                    },
                    update: {
                        jenisNotifikasiProduk: item.jenisNotifikasiProduk,
                    },
                })));
            }
        });
    }
    // push notifikasi raw
    static async pushNotifikasiRaw(req, tx) {
        const produkIdForDelete = [];
        const dataUpsert = [];
        const existingNotifications = await (tx ?? prisma_1.default).notifikasiProduk.findMany({
            where: {
                produkId: {
                    in: req.map((item) => item.produkId),
                },
            },
            select: {
                produkId: true,
                jenisNotifikasiProduk: true,
            },
        });
        const existingMap = new Map(existingNotifications.map((item) => [item.produkId, item]));
        for (const item of req) {
            const jenisNotifikasiProduk = (0, helpers_1.generateJenisNotifikasiProduk)({
                stokCurrent: item.stokCurrent,
                stokMinimum: item.stokMinimum,
            });
            if (!jenisNotifikasiProduk) {
                produkIdForDelete.push(item.produkId);
                continue;
            }
            const existing = existingMap.get(item.produkId);
            // Jika sudah ada dan statusnya sama, skip
            if (existing &&
                existing.jenisNotifikasiProduk === jenisNotifikasiProduk) {
                console.log("masuk");
                continue;
            }
            dataUpsert.push({
                produkId: item.produkId,
                jenisNotifikasiProduk,
            });
        }
        await prisma_1.default.$transaction(async (tx) => {
            if (produkIdForDelete.length) {
                await tx.notifikasiProduk.deleteMany({
                    where: {
                        produkId: {
                            in: produkIdForDelete,
                        },
                    },
                });
            }
            if (dataUpsert.length) {
                await Promise.all(dataUpsert.map((item) => tx.notifikasiProduk.upsert({
                    where: {
                        produkId: item.produkId,
                    },
                    create: {
                        produkId: item.produkId,
                        jenisNotifikasiProduk: item.jenisNotifikasiProduk,
                    },
                    update: {
                        jenisNotifikasiProduk: item.jenisNotifikasiProduk,
                    },
                })));
            }
        });
    }
    // find all
    static async findAll(query) {
        // get query
        const { limit = 8, page = 1, search, sort } = query;
        // current page
        const currentPage = page < 1 ? 1 : page;
        // conditional
        const conditional = {
            ...(search && {
                OR: [
                    {
                        produk: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                    {
                        produk: {
                            kode: {
                                contains: search,
                            },
                        },
                    },
                    {
                        produk: {
                            kategori: {
                                nama: {
                                    contains: search,
                                },
                            },
                        },
                    },
                ],
            }),
        };
        // total data
        const totalData = await prisma_1.default.notifikasiProduk.count({
            where: conditional,
        });
        // total page
        const totalPage = Math.ceil(totalData / limit);
        // result
        const result = await prisma_1.default.notifikasiProduk.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                updatedAt: sort ? sort : "desc",
            },
            select: {
                id: true,
                jenisNotifikasiProduk: true,
                createdAt: true,
                updatedAt: true,
                produk: {
                    select: {
                        id: true,
                        nama: true,
                        kode: true,
                        img: true,
                        stok: true,
                        kategori: {
                            select: {
                                id: true,
                                nama: true,
                                keterangan: true,
                            },
                        },
                    },
                },
            },
        });
        // generate image url
        result.forEach((item) => {
            item.produk.img = (0, utils_1.generateImgUrl)({
                filename: item.produk.img,
                folderPath: "produk",
            });
        });
        // sort by notification priority
        const data = result
            .sort((a, b) => helpers_1.PRIORITY_NOTIFIKASI_PRODUK[a.jenisNotifikasiProduk] -
            helpers_1.PRIORITY_NOTIFIKASI_PRODUK[b.jenisNotifikasiProduk])
            .map((item) => ({
            ...item,
            produk: {
                ...item.produk,
                kategori: item.produk.kategori,
            },
            jenisNotifikasiProduk: item.jenisNotifikasiProduk,
        }));
        // return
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
}
exports.NotifikasiProdukServices = NotifikasiProdukServices;
