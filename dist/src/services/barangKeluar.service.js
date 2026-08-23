"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangKeluarServices = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
const utils_1 = require("../utils/utils");
const barangKeluar_model_1 = require("../models/barangKeluar.model");
const response_type_1 = require("../types/response.type");
class BarangKeluarServices {
    static calculateFifoBarangKeluar(batches, quantity) {
        let remaining = quantity;
        const details = [];
        for (const batch of batches) {
            if (remaining <= 0)
                break;
            const qtyTake = Math.min(batch.sisaStok, remaining);
            details.push({
                batchId: batch.id,
                quantity: qtyTake,
            });
            remaining -= qtyTake;
        }
        return {
            remaining,
            details,
        };
    }
    // find barang keluar last
    static async findLastTodayBarangKeluar() {
        // call db
        const today = (0, dayjs_1.default)().format("YYYYMMDD");
        const result = await prisma_1.default.barangKeluar.findFirst({
            where: {
                kodeReferensi: {
                    startsWith: `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.BARANG_KELUAR}-${today}`,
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
    //   create barang keluar
    static async create(req, tx) {
        const { customKodeReferensi, ownerAuthorId, ...data } = req;
        // today
        const today = (0, dayjs_1.default)().format("YYYYMMDD");
        const result = await (tx ?? prisma_1.default).barangKeluar.create({
            data: {
                ...data,
                ownerAuthorId: ownerAuthorId ?? null,
                kodeReferensi: customKodeReferensi ??
                    `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.BARANG_KELUAR}-${today}-${req.kodeReferensi}`,
            },
            select: this.select,
        });
        return (0, barangKeluar_model_1.toResponseBarangKeluar)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    //   update data barang keluar
    static async update(params) {
        const { id, req } = params;
        // call db
        const result = await prisma_1.default.barangKeluar.update({
            where: {
                id,
            },
            data: {
                ...req,
            },
            select: this.select,
        });
        return (0, barangKeluar_model_1.toResponseBarangKeluar)({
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
        const totalData = await prisma_1.default.barangKeluar.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.barangKeluar.findMany({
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
                createdAt: (sort ?? "desc"),
            },
        });
        return {
            data: result.map((item) => ({
                ...item,
                status: item.status,
                countDetailBarangKeluar: item.detailBarangKeluars.length,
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
    // find all
    static async findAllWithAuthor(query) {
        const { page = 1, limit = 8, search, sort, endDate, startDate } = query;
        const currentPage = page < 1 ? 1 : page;
        const startDateTime = startDate
            ? new Date(`${startDate}T00:00:00.000`)
            : undefined;
        const endDateTime = endDate
            ? new Date(`${endDate}T23:59:59.999`)
            : undefined;
        const conditional = {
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
                        notIn: [constant_types_1.STATUS_INVENTORI_TYPE.DRAFT],
                    },
                },
            },
        };
        const totalData = await prisma_1.default.barangKeluar.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.barangKeluar.findMany({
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
                createdAt: (sort ?? "desc"),
            },
        });
        // author
        const author = result
            .flatMap((item) => item.riwayatPengajuanBarangs)
            .find((item) => item.author.role === "KASIR")?.author;
        return {
            data: result.map((item) => ({
                ...item,
                status: item.status,
                countDetailBarangKeluar: item.detailBarangKeluars.length,
                tanggalDiajukan: item.riwayatPengajuanBarangs.find((riwayat) => riwayat.author.role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR)?.createdAt ?? undefined,
                totalNilai: Number(item.totalNilai),
                author: author
                    ? {
                        id: author?.id,
                        nama: author.nama,
                        username: author.username,
                        isActive: author.isActive,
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
        const startDateTime = startDate
            ? new Date(`${startDate}T00:00:00.000`)
            : undefined;
        const endDateTime = endDate
            ? new Date(`${endDate}T23:59:59.999`)
            : undefined;
        const conditional = {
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
        const totalData = await prisma_1.default.barangKeluar.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.barangKeluar.findMany({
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
                tanggalKeluar: (sort ?? "desc"),
            },
        });
        return {
            data: result.map((item) => ({
                ...item,
                countDetailBarangKeluar: item.detailBarangKeluars.length,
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
        const result = await (tx ?? prisma_1.default).barangKeluar.findUnique({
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
                detailBarangKeluars: {
                    select: {
                        id: true,
                        jumlahStok: true,
                        createdAt: true,
                        updatedAt: true,
                        hargaModalSatuan: true,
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
                                stok: true,
                                isiPerBox: true,
                                isActive: true,
                            },
                        },
                    },
                },
            },
        });
        // check result
        if (!result)
            return null;
        // generate img urls
        result.detailBarangKeluars.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        // get author
        const author = result.riwayatPengajuanBarangs.find((item) => item.author.role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR)?.author;
        // get tanggal di ajukan
        const tanggalDiajukan = result.riwayatPengajuanBarangs.find((item) => item.status === constant_types_1.STATUS_INVENTORI_TYPE.PENDING)?.createdAt;
        const { riwayatPengajuanBarangs, ...data } = result;
        return (0, barangKeluar_model_1.toResponseBarangKeluarWithDetail)({
            ...data,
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
            status: data.status,
            totalNilai: Number(data.totalNilai),
            detailBarangKeluars: data.detailBarangKeluars.map((item) => ({
                ...item,
                produk: {
                    ...item.produk,
                    kategori: {
                        ...item.produk.kategori,
                    },
                },
            })),
        });
    }
    // find by many id
    static async findManyByIds(ids) {
        const result = await prisma_1.default.barangKeluar.findMany({
            where: {
                id: {
                    in: ids,
                },
            },
            select: this.select,
        });
        if (!result)
            return null;
        return result.map((item) => (0, barangKeluar_model_1.toResponseBarangKeluar)({
            ...item,
            totalNilai: Number(item.totalNilai),
            status: item.status,
        }));
    }
    // update status
    static async updateStatus(params) {
        // get params
        const { id, status, tx } = params;
        const result = await (tx ?? prisma_1.default).barangKeluar.update({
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
        return (0, barangKeluar_model_1.toResponseBarangKeluar)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    // posted
    static async posted(req) {
        const { barangKeluarId, produks, status } = req;
        //
        // validasi semua batch
        //
        const consumeBatches = [];
        for (const detail of produks) {
            const batches = await prisma_1.default.detailBarangMasuk.findMany({
                where: {
                    produkId: detail.id,
                    sisaStok: {
                        gt: 0,
                    },
                    barangMasuk: {
                        status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
                    },
                },
                orderBy: {
                    hargaBeli: "asc",
                },
                select: {
                    id: true,
                    sisaStok: true,
                },
            });
            const fifo = this.calculateFifoBarangKeluar(batches, detail.stok);
            if (fifo.remaining > 0) {
                throw new response_type_1.AppError("Stok tidak mencukupi", 400, ["stok_not_enough"]);
            }
            consumeBatches.push({
                detailBarangKeluarId: detail.barangKeluarDetailId,
                produkId: detail.id,
                jumlahStok: detail.stok,
                batches: fifo.details,
            });
        }
        //
        // update semua
        //
        const result = await prisma_1.default.$transaction(async (tx) => {
            for (const item of consumeBatches) {
                //
                // update batch
                //
                for (const batch of item.batches) {
                    await tx.detailBarangMasuk.update({
                        where: {
                            id: batch.batchId,
                        },
                        data: {
                            sisaStok: {
                                decrement: batch.quantity,
                            },
                        },
                    });
                    //
                    // simpan histori
                    //
                    await tx.detailBarangKeluarBatch.create({
                        data: {
                            detailBarangKeluarId: item.detailBarangKeluarId,
                            detailBarangMasukId: batch.batchId,
                            quantity: batch.quantity,
                        },
                    });
                }
                //
                // update cache stok
                //
                await tx.produk.update({
                    where: {
                        id: item.produkId,
                    },
                    data: {
                        stok: {
                            decrement: item.jumlahStok,
                        },
                    },
                });
            }
            return await tx.barangKeluar.update({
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
                            createdAt: true,
                            updatedAt: true,
                            hargaModalSatuan: true,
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
        result.detailBarangKeluars.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangKeluar_model_1.toResponseBarangKeluarWithDetail)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
            detailBarangKeluars: result.detailBarangKeluars.map((item) => ({
                ...item,
                stokMinimum: item.produk.stokMinimum,
                produk: {
                    ...item.produk,
                    kategori: {
                        ...item.produk.kategori,
                    },
                },
            })),
        });
    }
    // posted tx
    static async postedTx(req, tx, decrementStok) {
        const { barangKeluarId, produks, status } = req;
        const isDecrementStok = decrementStok !== undefined ? decrementStok : true;
        //
        // Validasi semua batch
        //
        const consumeBatches = [];
        for (const detail of produks) {
            const detailBarangMasuks = await tx.detailBarangMasuk.findMany({
                where: {
                    produkId: detail.id,
                    sisaStok: {
                        gt: 0,
                    },
                    barangMasuk: {
                        status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
                    },
                },
                orderBy: {
                    hargaBeli: "asc",
                },
                select: {
                    id: true,
                    sisaStok: true,
                },
            });
            const fifo = this.calculateFifoBarangKeluar(detailBarangMasuks, detail.stok);
            if (fifo.remaining > 0) {
                throw new response_type_1.AppError("Stok tidak mencukupi", 400, ["stok_not_enough"]);
            }
            consumeBatches.push({
                detailBarangKeluarId: detail.barangKeluarDetailId,
                produkId: detail.id,
                jumlahStok: detail.stok,
                batches: fifo.details,
            });
        }
        //
        // Update
        //
        for (const item of consumeBatches) {
            for (const batch of item.batches) {
                // Hanya update stok jika memang affect inventory
                if (isDecrementStok) {
                    await tx.detailBarangMasuk.update({
                        where: {
                            id: batch.batchId,
                        },
                        data: {
                            sisaStok: {
                                decrement: batch.quantity,
                            },
                        },
                    });
                }
                // Histori tetap selalu dibuat
                await tx.detailBarangKeluarBatch.create({
                    data: {
                        detailBarangKeluarId: item.detailBarangKeluarId,
                        detailBarangMasukId: batch.batchId,
                        quantity: batch.quantity,
                    },
                });
            }
            if (isDecrementStok) {
                await tx.produk.update({
                    where: {
                        id: item.produkId,
                    },
                    data: {
                        stok: {
                            decrement: item.jumlahStok,
                        },
                    },
                });
            }
        }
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
                        createdAt: true,
                        updatedAt: true,
                        hargaModalSatuan: true,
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
        if (!result)
            return null;
        result.detailBarangKeluars.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangKeluar_model_1.toResponseBarangKeluarWithDetail)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
            detailBarangKeluars: result.detailBarangKeluars.map((item) => ({
                ...item,
                stokMinimum: item.produk.stokMinimum,
                produk: {
                    ...item.produk,
                    kategori: {
                        ...item.produk.kategori,
                    },
                },
            })),
        });
    }
    // cancel posted
    static async cancelPosted(barangKeluarId, status) {
        const result = await prisma_1.default.$transaction(async (tx) => {
            const details = await tx.detailBarangKeluar.findMany({
                where: {
                    barangKeluarId,
                },
                include: {
                    detailBarangKeluarBatches: true,
                },
            });
            //
            // restore batch
            //
            for (const detail of details) {
                for (const batch of detail.detailBarangKeluarBatches) {
                    await tx.detailBarangMasuk.update({
                        where: {
                            id: batch.detailBarangMasukId,
                        },
                        data: {
                            sisaStok: {
                                increment: batch.quantity,
                            },
                        },
                    });
                }
                //
                // restore stok
                //
                await tx.produk.update({
                    where: {
                        id: detail.produkId,
                    },
                    data: {
                        stok: {
                            increment: detail.jumlahStok,
                        },
                    },
                });
                //
                // hapus histori
                //
                await tx.detailBarangKeluarBatch.deleteMany({
                    where: {
                        detailBarangKeluarId: detail.id,
                    },
                });
            }
            return await tx.barangKeluar.update({
                where: {
                    id: barangKeluarId,
                },
                data: {
                    status: status
                        ? constant_types_1.STATUS_INVENTORI_TYPE.PENDING
                        : constant_types_1.STATUS_INVENTORI_TYPE.DRAFT,
                    postedAt: null,
                },
                select: {
                    ...this.select,
                    detailBarangKeluars: {
                        select: {
                            id: true,
                            jumlahStok: true,
                            createdAt: true,
                            updatedAt: true,
                            hargaModalSatuan: true,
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
        result.detailBarangKeluars.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangKeluar_model_1.toResponseBarangKeluarWithDetail)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
            detailBarangKeluars: result.detailBarangKeluars.map((item) => ({
                ...item,
                stokMinimum: item.produk.stokMinimum,
                produk: {
                    ...item.produk,
                    kategori: {
                        ...item.produk.kategori,
                    },
                },
            })),
        });
    }
    // cancel posted tx
    static async cancelPostedTx(params) {
        const { barangKeluarId, status, tx } = params;
        const details = await tx.detailBarangKeluar.findMany({
            where: {
                barangKeluarId,
            },
            include: {
                detailBarangKeluarBatches: true,
            },
        });
        //
        // restore batch
        //
        for (const detail of details) {
            for (const batch of detail.detailBarangKeluarBatches) {
                await tx.detailBarangMasuk.update({
                    where: {
                        id: batch.detailBarangMasukId,
                    },
                    data: {
                        sisaStok: {
                            increment: batch.quantity,
                        },
                    },
                });
            }
            //
            // restore stok
            //
            await tx.produk.update({
                where: {
                    id: detail.produkId,
                },
                data: {
                    stok: {
                        increment: detail.jumlahStok,
                    },
                },
            });
            //
            // hapus histori
            //
            await tx.detailBarangKeluarBatch.deleteMany({
                where: {
                    detailBarangKeluarId: detail.id,
                },
            });
        }
        const resultUpdate = await tx.barangKeluar.update({
            where: {
                id: barangKeluarId,
            },
            data: {
                status: status
                    ? constant_types_1.STATUS_INVENTORI_TYPE.PENDING
                    : constant_types_1.STATUS_INVENTORI_TYPE.DRAFT,
                postedAt: null,
            },
            select: {
                ...this.select,
                detailBarangKeluars: {
                    select: {
                        id: true,
                        jumlahStok: true,
                        createdAt: true,
                        updatedAt: true,
                        hargaModalSatuan: true,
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
        resultUpdate.detailBarangKeluars.forEach((item) => {
            if (item.produk.img) {
                item.produk.img = (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                });
            }
        });
        return (0, barangKeluar_model_1.toResponseBarangKeluarWithDetail)({
            ...resultUpdate,
            status: resultUpdate.status,
            totalNilai: Number(resultUpdate.totalNilai),
            detailBarangKeluars: resultUpdate.detailBarangKeluars.map((item) => ({
                ...item,
                stokMinimum: item.produk.stokMinimum,
                produk: {
                    ...item.produk,
                    kategori: {
                        ...item.produk.kategori,
                    },
                },
            })),
        });
    }
    // posted
    // static async posted2(
    //   req: PostedBarangKeluarForServiceType,
    // ): Promise<ResponseBarangKeluarWithDetailType | null> {
    //   // get request
    //   const { barangKeluarId, produks, status } = req;
    //   const consumeBatches: {
    //     produkId: number;
    //     quantity: number;
    //     batches: {
    //       batchId: number;
    //       quantity: number;
    //     }[];
    //   }[] = [];
    //   for (const produk of produks) {
    //     // ambil batch produk
    //     const batches = await prisma.detailBarangMasuk.findMany({
    //       where: {
    //         produkId: produk.id,
    //         sisaStok: {
    //           gt: 0,
    //         },
    //         barangMasuk: {
    //           status: STATUS_INVENTORI_TYPE.POSTED,
    //         },
    //       },
    //       // FIFO murni
    //       // orderBy: {
    //       //   createdAt: "asc",
    //       // },
    //       // atau batch termurah
    //       orderBy: {
    //         hargaBeli: "asc",
    //       },
    //       select: {
    //         id: true,
    //         sisaStok: true,
    //       },
    //     });
    //     const fifo = this.calculateFifoBarangKeluar(batches, produk.stok);
    //     if (fifo.remaining > 0) {
    //       throw new Error(`Stok batch produk ${produk.id} tidak mencukupi`);
    //     }
    //     consumeBatches.push({
    //       produkId: produk.id,
    //       quantity: produk.stok,
    //       batches: fifo.details,
    //     });
    //   }
    //   // call transaction
    //   //
    //   // semua produk valid
    //   //
    //   const result = await prisma.$transaction(async (tx) => {
    //     //
    //     // kurangi seluruh batch
    //     //
    //     for (const produk of consumeBatches) {
    //       for (const batch of produk.batches) {
    //         await tx.detailBarangMasuk.update({
    //           where: {
    //             id: batch.batchId,
    //           },
    //           data: {
    //             sisaStok: {
    //               decrement: batch.quantity,
    //             },
    //           },
    //         });
    //       }
    //       //
    //       // kurangi cache stok produk
    //       //
    //       await tx.produk.update({
    //         where: {
    //           id: produk.produkId,
    //         },
    //         data: {
    //           stok: {
    //             decrement: produk.quantity,
    //           },
    //         },
    //       });
    //     }
    //     //
    //     // update status barang keluar
    //     //
    //     const result = await tx.barangKeluar.update({
    //       where: {
    //         id: barangKeluarId,
    //       },
    //       data: {
    //         status,
    //       },
    //       select: {
    //         ...this.select,
    //         detailBarangKeluars: {
    //           select: {
    //             id: true,
    //             jumlahStok: true,
    //             createdAt: true,
    //             updatedAt: true,
    //             hargaModalSatuan: true,
    //             produk: {
    //               select: {
    //                 id: true,
    //                 nama: true,
    //                 kategori: {
    //                   select: {
    //                     id: true,
    //                     nama: true,
    //                     keterangan: true,
    //                   },
    //                 },
    //                 img: true,
    //                 kode: true,
    //                 stok: true,
    //                 stokMinimum: true,
    //                 isiPerBox: true,
    //                 isActive: true,
    //               },
    //             },
    //           },
    //         },
    //       },
    //     });
    //     return result;
    //   });
    //   // check result
    //   if (!result) return null;
    //   // generate img urls
    //   result.detailBarangKeluars.forEach((item) => {
    //     if (item.produk.img) {
    //       item.produk.img = generateImgUrl({
    //         filename: item.produk.img,
    //         folderPath: "produk",
    //       });
    //     }
    //   });
    //   return toResponseBarangKeluarWithDetail({
    //     ...result,
    //     status: result.status as STATUS_INVENTORI_TYPE,
    //     totalNilai: Number(result.totalNilai),
    //     detailBarangKeluars: result.detailBarangKeluars.map((item) => ({
    //       ...item,
    //       stokMinimum: item.produk.stokMinimum,
    //       produk: {
    //         ...item.produk,
    //         kategori: {
    //           ...item.produk.kategori,
    //         },
    //       },
    //     })),
    //   });
    // }
    // increment total nilai
    static async incrementTotalNilai(params) {
        const { id, totalNilai, tx } = params;
        const result = await (tx ?? prisma_1.default).barangKeluar.update({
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
        return (0, barangKeluar_model_1.toResponseBarangKeluar)({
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
            const findBarangKeluar = await tx.barangKeluar.findUnique({
                where: {
                    id,
                },
                select: {
                    totalNilai: true,
                },
            });
            if (!findBarangKeluar)
                throw new Error("Barang keluar tidak ditemukan");
            // decrement if total nilai === 0
            const result = await tx.barangKeluar.update({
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
        return (0, barangKeluar_model_1.toResponseBarangKeluar)({
            ...result,
            status: result.status,
            totalNilai: Number(result.totalNilai),
        });
    }
    static async delete(id) {
        // call db
        const result = await prisma_1.default.barangKeluar.delete({
            where: {
                id,
            },
        });
        // check result
        if (!result)
            return false;
        return true;
    }
    static async deleteMany(ids) {
        // call db
        const result = await prisma_1.default.barangKeluar.deleteMany({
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
        const result = await prisma_1.default.barangKeluar.findUnique({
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
}
exports.BarangKeluarServices = BarangKeluarServices;
BarangKeluarServices.select = {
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
