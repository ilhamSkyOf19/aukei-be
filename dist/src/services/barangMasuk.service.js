"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangMasukServices = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
const barangMasuk_model_1 = require("../models/barangMasuk.model");
const utils_1 = require("../utils/utils");
class BarangMasukServices {
    // find barang masuk last
    static async findLastTodayBarangMasuk() {
        // call db
        const today = (0, dayjs_1.default)().format("YYYYMMDD");
        const result = await prisma_1.default.barangMasuk.findFirst({
            where: {
                kodeReferensi: {
                    startsWith: `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.BARANG_MASUK}-${today}`,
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
    static async getStatusById(id) {
        const result = await prisma_1.default.barangMasuk.findUnique({
            where: {
                id,
            },
            select: {
                status: true,
            },
        });
        if (!result)
            return null;
        return result.status;
    }
    //   create barang masuk
    static async create(req, tx) {
        const { customKodeReferensi, ...data } = req;
        // today
        const today = (0, dayjs_1.default)().format("YYYYMMDD");
        const result = await (tx ?? prisma_1.default).barangMasuk.create({
            data: {
                ...data,
                ownerAuthorId: req.ownerAuthorId ?? null,
                kodeReferensi: customKodeReferensi ??
                    `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.BARANG_MASUK}-${today}-${req.kodeReferensi}`,
            },
            select: this.select,
        });
        return (0, barangMasuk_model_1.toResponseBarangMasuk)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    //   update data barang masuk
    static async update(params) {
        const { id, req } = params;
        // call db
        const result = await prisma_1.default.barangMasuk.update({
            where: {
                id,
            },
            data: {
                ...req,
            },
            select: this.select,
        });
        return (0, barangMasuk_model_1.toResponseBarangMasuk)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    // find all
    static async findAll(query) {
        const { page = 1, limit = 8, search, sort, endDate, startDate } = query;
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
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
        const totalData = await prisma_1.default.barangMasuk.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.barangMasuk.findMany({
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
                tanggalMasuk: (sort ?? "desc"),
            },
        });
        return {
            data: result.map((item) => ({
                ...item,
                countDetailBarangMasuk: item.detailBarangMasuks.length,
                status: item.status,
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
    static async findAllWithAuthor(query) {
        const { page = 1, limit = 8, search, sort, endDate, startDate } = query;
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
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
                        notIn: [constant_types_1.STATUS_INVENTORI_TYPE.DRAFT],
                    },
                },
            },
        };
        const totalData = await prisma_1.default.barangMasuk.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.barangMasuk.findMany({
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
                tanggalMasuk: (sort ?? "desc"),
            },
        });
        // find author
        const author = result
            .flatMap((item) => item.riwayatPengajuanBarangs)
            .find((item) => item.author.role === "KASIR")?.author;
        return {
            data: result.map((item) => ({
                ...item,
                tanggalDiajukan: item.riwayatPengajuanBarangs.find((riwayat) => riwayat.author.role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR)?.createdAt ?? undefined,
                countDetailBarangMasuk: item.detailBarangMasuks.length,
                status: item.status,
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
    static async findAllByAuthor(params) {
        const { authorId, query: { page = 1, limit = 8, search, sort, endDate, startDate }, } = params;
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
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
        const totalData = await prisma_1.default.barangMasuk.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.barangMasuk.findMany({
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
                tanggalMasuk: (sort ?? "desc"),
            },
        });
        return {
            data: result.map((item) => ({
                ...item,
                countDetailBarangMasuk: item.detailBarangMasuks.length,
                status: item.status,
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
    static async findDetail(id, tx) {
        // call db
        const result = await (tx ?? prisma_1.default).barangMasuk.findUnique({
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
                            in: [constant_types_1.STATUS_INVENTORI_TYPE.PENDING, constant_types_1.STATUS_INVENTORI_TYPE.DRAFT],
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
        if (!result)
            return null;
        // get author
        const author = result.riwayatPengajuanBarangs.find((item) => item.author.role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR)?.author;
        // get tanggal di ajukan
        const tanggalDiajukan = result.riwayatPengajuanBarangs.find((item) => item.status === constant_types_1.STATUS_INVENTORI_TYPE.PENDING)?.createdAt;
        // generate img urls
        result.detailBarangMasuks.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangMasuk_model_1.toResponseBarangMasukWithDetail)({
            ...result,
            ownerAuthor: result.ownerAuthor
                ? {
                    ...result.ownerAuthor,
                    role: result.ownerAuthor.role,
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
            status: result.status,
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
    static async findManyByIds(ids) {
        const result = await prisma_1.default.barangMasuk.findMany({
            where: {
                id: {
                    in: ids,
                },
            },
            select: this.select,
        });
        if (!result)
            return null;
        return result.map((item) => (0, barangMasuk_model_1.toResponseBarangMasuk)({
            ...item,
            totalNilai: Number(item.totalNilai),
            status: item.status,
        }));
    }
    // update status
    static async updateStatus(params) {
        // get params
        const { id, status, tx } = params;
        const result = await (tx ?? prisma_1.default).barangMasuk.update({
            where: {
                id,
            },
            data: {
                status,
            },
            select: this.select,
        });
        if (!result)
            return null;
        return (0, barangMasuk_model_1.toResponseBarangMasuk)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    // posted
    static async posted(req) {
        // get request
        const { barangMasukId, produks, status, barangMasukDetails } = req;
        // call transaction
        const result = await prisma_1.default.$transaction(async (tx) => {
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
            await Promise.all(produks.map((item) => tx.produk.update({
                where: {
                    id: item.id,
                },
                data: {
                    stok: item.stok,
                },
            })));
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
            if (!findBarangMasuk)
                return null;
            return findBarangMasuk;
        });
        // check result
        if (!result)
            return null;
        // generate img urls
        result.detailBarangMasuks.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangMasuk_model_1.toResponseBarangMasukWithDetail)({
            ...result,
            status: result.status,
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
    static async postedTx(req, tx) {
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
        await Promise.all(produks.map((item) => tx.produk.update({
            where: {
                id: item.id,
            },
            data: {
                stok: item.stok,
            },
        })));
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
        if (!findBarangMasuk)
            return null;
        // generate img urls
        findBarangMasuk.detailBarangMasuks.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangMasuk_model_1.toResponseBarangMasukWithDetail)({
            ...findBarangMasuk,
            status: findBarangMasuk.status,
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
    static async cancelPosted(barangMasukId, status) {
        const result = await prisma_1.default.$transaction(async (tx) => {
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
                        ? constant_types_1.STATUS_INVENTORI_TYPE.PENDING
                        : constant_types_1.STATUS_INVENTORI_TYPE.DRAFT,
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
        if (!result)
            return null;
        // generate img urls
        result.detailBarangMasuks.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangMasuk_model_1.toResponseBarangMasukWithDetail)({
            ...result,
            status: result.status,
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
    static async cancelPostedTx(params) {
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
                    ? constant_types_1.STATUS_INVENTORI_TYPE.PENDING
                    : constant_types_1.STATUS_INVENTORI_TYPE.DRAFT,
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
        if (!resultUpdate)
            return null;
        // generate img urls
        resultUpdate.detailBarangMasuks.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangMasuk_model_1.toResponseBarangMasukWithDetail)({
            ...resultUpdate,
            status: resultUpdate.status,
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
    static async incrementTotalNilai(params) {
        const { id, totalNilai, tx } = params;
        const result = await (tx ?? prisma_1.default).barangMasuk.update({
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
        if (!result)
            return null;
        return (0, barangMasuk_model_1.toResponseBarangMasuk)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    // decrement total nilai
    static async decrementTotalNilai(params) {
        const { id, totalNilai } = params;
        const result = await prisma_1.default.$transaction(async (tx) => {
            // find
            const findBarangMasuk = await tx.barangMasuk.findUnique({
                where: {
                    id,
                },
                select: {
                    totalNilai: true,
                },
            });
            if (!findBarangMasuk)
                throw new Error("Barang masuk tidak ditemukan");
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
        if (!result)
            return null;
        return (0, barangMasuk_model_1.toResponseBarangMasuk)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    // delete barang masuk
    static async delete(id) {
        // call db
        const result = await prisma_1.default.barangMasuk.delete({
            where: {
                id,
            },
        });
        // check result
        if (!result)
            return false;
        return true;
    }
    // delete many
    static async deleteMany(ids) {
        // call db
        const result = await prisma_1.default.barangMasuk.deleteMany({
            where: {
                id: {
                    in: ids,
                },
            },
        });
        // check result
        if (!result)
            return false;
        return true;
    }
    // find by kode referensi for verifikasi return
    static async findByKodeReferensiForVerifikasiReturn(kodeReferensi) {
        const result = await prisma_1.default.barangMasuk.findUnique({
            where: {
                kodeReferensi,
            },
            select: {
                id: true,
            },
        });
        if (!result)
            return null;
        return result.id;
    }
    // find by id for invoice
    static async findByIdForInvoice(id, tx) {
        // call db
        const result = await (tx ?? prisma_1.default).barangMasuk.findUnique({
            where: {
                id,
            },
            select: {
                ...this.select,
                riwayatPengajuanBarangs: {
                    where: {
                        status: {
                            in: [constant_types_1.STATUS_INVENTORI_TYPE.PENDING, constant_types_1.STATUS_INVENTORI_TYPE.DRAFT],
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
        if (!result)
            return null;
        // get author
        const author = result.riwayatPengajuanBarangs.find((item) => item.author.role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR)?.author;
        // get tanggal di ajukan
        const tanggalDiajukan = result.riwayatPengajuanBarangs.find((item) => item.status === constant_types_1.STATUS_INVENTORI_TYPE.PENDING)?.createdAt;
        // generate img urls
        result.detailBarangMasuks.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangMasuk_model_1.toResponseBarangMasukWithDetail)({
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
            status: result.status,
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
exports.BarangMasukServices = BarangMasukServices;
BarangMasukServices.select = {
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
