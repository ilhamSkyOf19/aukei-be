import dayjs from "dayjs";
import prisma from "../libs/prisma";
import { AppError } from "../types/response.type";
import { TransactionServices } from "./transaction.service";
import {
  KODE_REFERENSI_PREFIX,
  RETURN_STATUS,
  ROLE_INTERNAL_TYPE,
  STATUS_INVENTORI_TYPE,
} from "../types/constant.types";
import { Prisma } from "../../generated/prisma/client";
import {
  CreateReturnDetailRequestType,
  CreateReturnRequestType,
  ResponseCreateReturnType,
  ResponseRegularReturnTransactionType,
  ReturnTransactionWithDetailType,
} from "../models/return.model";
import { BarangMasukServices } from "./barangMasuk.service";
import { BarangMasukDetailServices } from "./barangMasukDetail.service";
import { BarangKeluarDetailServices } from "./barangKeluarDetail.service";
import { BarangKeluarServices } from "./barangKeluar.service";
import { BarangMasukControllers } from "../controllers/barangMasuk.controller";
import { BarangKeluarControllers } from "../controllers/barangKeluar.controller";

export class ReturnServices {
  static async findLastTodayReturn(): Promise<{
    lastNumber: number;
  } | null> {
    // call db
    const today = dayjs().format("YYYYMMDD");

    const result = await prisma.returnTransaction.findFirst({
      where: {
        kodeReferensi: {
          startsWith: `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.RETURN}-${today}`,
        },
      },
      orderBy: {
        createdAt: "desc",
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
    const getLasNumber = lastKodeReferensi?.split("-").pop();

    return {
      lastNumber: Number(getLasNumber),
    };
  }

  private static async createHeader(params: {
    tx: Prisma.TransactionClient;
    transactionId: number;
    keterangan: string;
    createdById: number;
    kodeReferensi: string;
  }) {
    const { tx, transactionId, createdById, kodeReferensi, keterangan } =
      params;

    return tx.returnTransaction.create({
      data: {
        kodeReferensi,
        transactionId,
        createdById,
        tanggalReturn: new Date(), // hapus jika sudah tidak digunakan
        status: RETURN_STATUS.PENDING,
        keterangan,
      },
      select: {
        id: true,
        kodeReferensi: true,
        status: true,
        createdAt: true,
      },
    });
  }

  private static async createDetails(params: {
    tx: Prisma.TransactionClient;
    returnTransactionId: number;
    details: CreateReturnDetailRequestType[];
  }): Promise<ReturnTransactionWithDetailType["details"]> {
    const { tx, returnTransactionId, details } = params;

    await tx.returnDetail.createMany({
      data: details.map((item) => ({
        returnTransactionId,
        transactionDetailId: item.transactionDetailId,
        quantityGood: item.quantityGood,
        quantityDamaged: item.quantityDamaged,
        quantityReturn: item.quantityGood + item.quantityDamaged,
      })),
    });

    const returnDetails = await tx.returnDetail.findMany({
      where: {
        returnTransactionId,
      },
      select: {
        id: true,
        transactionDetailId: true,
        quantityReturn: true,
        quantityGood: true,
        quantityDamaged: true,
        transactionDetail: {
          select: {
            id: true,
            quantity: true,
            hargaJual: true,
            produkId: true,
            transactionDetailFifos: {
              select: {
                id: true,
                quantity: true,
                hargaBeli: true,
                subtotalHpp: true,
                detailBarangMasukId: true,
              },
            },
          },
        },
      },
    });

    return returnDetails.map((item) => ({
      id: item.id,
      quantityDamaged: item.quantityDamaged,
      quantityGood: item.quantityGood,
      quantityReturn: item.quantityReturn,
      transactionDetailId: item.transactionDetailId,
      transactionDetail: {
        id: item.transactionDetail.id,
        fifos: item.transactionDetail.transactionDetailFifos.map((fifo) => ({
          id: fifo.id,
          quantity: fifo.quantity,
          hargaBeli: Number(fifo.hargaBeli),
          subTotalHpp: Number(fifo.subtotalHpp),
          detailBarangMasukId: fifo.detailBarangMasukId,
        })),
        hargaJual: Number(item.transactionDetail.hargaJual),
        quantity: Number(item.transactionDetail.quantity),
        produkId: item.transactionDetail.produkId,
      },
    }));
  }

  private static async processReturnDetail(params: {
    tx: Prisma.TransactionClient;
    detail: ReturnTransactionWithDetailType["details"][number];
    barangMasukId?: number | null;
    barangKeluarId?: number | null;
  }) {
    const { tx, detail, barangMasukId, barangKeluarId } = params;

    const fifos = [...detail.transactionDetail.fifos]
      .map((fifo) => ({
        detailBarangMasukId: fifo.detailBarangMasukId,
        hargaBeli: fifo.hargaBeli,
        quantity: fifo.quantity,
      }))
      .sort((a, b) => b.hargaBeli - a.hargaBeli);

    let remainingGood = detail.quantityGood;
    let remainingDamaged = detail.quantityDamaged;

    for (const fifo of fifos) {
      if (remainingGood <= 0 && remainingDamaged <= 0) {
        break;
      }

      if (fifo.quantity <= 0) {
        continue;
      }

      /**
       * =====================
       * BARANG MASUK
       * =====================
       */
      if (barangMasukId && remainingGood > 0) {
        const qty = Math.min(remainingGood, fifo.quantity);

        await BarangMasukDetailServices.addBarangMasuk({
          req: [
            {
              barangMasukId,
              produkId: detail.transactionDetail.produkId,
              hargaBeli: fifo.hargaBeli,
              isiPerBox: 0,
              jumlahBox: 0,
              jumlahStok: qty,
            },
          ],
          tx,
        });

        const totalNilai = fifo.hargaBeli * qty;

        // update total nilai barang masuk
        await BarangMasukServices.incrementTotalNilai({
          tx,
          id: barangMasukId,
          totalNilai,
        });

        fifo.quantity -= qty;
        remainingGood -= qty;
      }

      /**
       * =====================
       * BARANG KELUAR
       * =====================
       */
      if (barangKeluarId && remainingDamaged > 0 && fifo.quantity > 0) {
        const qty = Math.min(remainingDamaged, fifo.quantity);

        await BarangKeluarDetailServices.addBarangKeluar({
          req: {
            barangKeluarId,
            produkId: detail.transactionDetail.produkId,
            jumlahStok: qty,
            hargaModalSatuan: fifo.hargaBeli,
          },
          tx,
        });

        const totalNilai = fifo.hargaBeli * qty;

        // update total nilai barang keluar
        await BarangKeluarServices.incrementTotalNilai({
          tx,
          id: barangKeluarId,
          totalNilai,
        });

        fifo.quantity -= qty;
        remainingDamaged -= qty;
      }
    }

    if (remainingGood > 0 || remainingDamaged > 0) {
      throw new AppError("Alokasi FIFO return tidak mencukupi.", 400, [
        "fifo_not_enough",
      ]);
    }
  }

  private static async prepareInventory(params: {
    tx: Prisma.TransactionClient;
    returnTransaction: {
      details: ReturnTransactionWithDetailType["details"];
      kodeReferensi: string;
    };
  }) {
    const { tx, returnTransaction } = params;

    const hasGood = returnTransaction.details.some(
      (detail) => detail.quantityGood > 0,
    );

    const hasBad = returnTransaction.details.some(
      (detail) => detail.quantityDamaged > 0,
    );

    const barangMasuk = hasGood
      ? await BarangMasukServices.create(
          {
            customKodeReferensi: returnTransaction.kodeReferensi,
            tanggalMasuk: new Date(),
            keterangan: `Return Transaksi ${returnTransaction.kodeReferensi}`,
          },
          tx,
        )
      : null;

    const barangKeluar = hasBad
      ? await BarangKeluarServices.create(
          {
            customKodeReferensi: returnTransaction.kodeReferensi,
            tanggalKeluar: new Date(),
            keterangan: `Return Transaksi ${returnTransaction.kodeReferensi}`,
            jenisKeluarId: 1,
          },
          tx,
        )
      : null;

    for (const detail of returnTransaction.details) {
      await this.processReturnDetail({
        tx,
        detail,
        barangMasukId: barangMasuk?.id,
        barangKeluarId: barangKeluar?.id,
      });
    }
  }

  static async create(
    request: CreateReturnRequestType,
    createdById: number,
  ): Promise<ResponseCreateReturnType> {
    return prisma.$transaction(async (tx) => {
      // 1. Cari transaksi
      const transaction = await TransactionServices.findTransactionForReturn({
        id: request.transactionId,
      });

      // 2. Validasi transaksi
      if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan.", 404, ["not_found"]);
      }

      // TODO:
      // Validasi status transaksi harus COMPLETED
      // Validasi quantity return
      // Validasi sisa quantity yang dapat direturn

      // 3. Generate nomor return
      const lastReturn = await ReturnServices.findLastTodayReturn();

      const lastNumber = lastReturn
        ? String(lastReturn.lastNumber + 1).padStart(4, "0")
        : "0001";

      const today = dayjs().format("YYYYMMDD");

      // generate kode referensi
      const kodeReferensiFinal = `${KODE_REFERENSI_PREFIX.BRAND}-${KODE_REFERENSI_PREFIX.RETURN}-${today}-${lastNumber}`;

      // 4. Simpan header
      const returnTransaction = await this.createHeader({
        tx,
        transactionId: request.transactionId,
        createdById,
        kodeReferensi: kodeReferensiFinal,
        keterangan: request.keterangan ?? "Pengajuan Return",
      });

      const returnData = await this.createDetails({
        tx,
        returnTransactionId: returnTransaction.id,
        details: request.details,
      });

      await this.prepareInventory({
        tx,
        returnTransaction: {
          details: returnData,
          kodeReferensi: returnTransaction.kodeReferensi,
        },
      });

      // update total refund transaction
      await tx.returnTransaction.update({
        where: {
          id: returnTransaction.id,
        },
        data: {
          totalRefund: {
            increment: returnData.reduce(
              (prev, curr) => prev + curr.transactionDetail.hargaJual,
              0,
            ),
          },
        },
      });

      // 6. Response
      return {
        id: returnTransaction.id,
        kodeReferensi: returnTransaction.kodeReferensi,
        status: returnTransaction.status as RETURN_STATUS,
        createdAt: returnTransaction.createdAt,
      };
    });
  }

  // verifikasi
  static async verifikasi(params: {
    verifiedById: number;
    returnTransactionId: number;
    barangMasukId?: number | null;
    barangKeluarId?: number | null;
    status: Exclude<STATUS_INVENTORI_TYPE, "DRAF" | "PENDING">;
  }): Promise<boolean> {
    const {
      status,
      barangKeluarId,
      barangMasukId,
      returnTransactionId,
      verifiedById,
    } = params;

    await prisma.$transaction(
      async (tx) => {
        if (barangMasukId) {
          // check status
          if (status === STATUS_INVENTORI_TYPE.REJECTED) {
            const findBarangMasuk = await BarangMasukServices.findDetail(
              barangMasukId,
              tx,
            );

            // chekc
            if (!findBarangMasuk)
              throw new AppError("barang masuk tidak ditemukan", 400, [
                "not_found",
              ]);

            await BarangMasukServices.updateStatus({
              id: findBarangMasuk.id,
              status,
              tx,
            });
          } else if (status === STATUS_INVENTORI_TYPE.POSTED) {
            const postedBarangMasuk = await BarangMasukControllers.utilsPosted(
              barangMasukId,
              tx,
            );

            // check
            if (postedBarangMasuk.data === null) {
              throw new AppError(
                postedBarangMasuk.message,
                400,
                postedBarangMasuk.customField,
              );
            }
          }
        }

        if (barangKeluarId) {
          // check status
          if (status === STATUS_INVENTORI_TYPE.REJECTED) {
            const findBarangKeluar = await BarangKeluarServices.findDetail(
              barangKeluarId,
              tx,
            );

            // chekc
            if (!findBarangKeluar)
              throw new AppError("barang keluar tidak ditemukan", 400, [
                "not_found",
              ]);

            await BarangKeluarServices.updateStatus({
              id: findBarangKeluar.id,
              status,
              tx,
            });
          } else if (status === STATUS_INVENTORI_TYPE.POSTED) {
            const postedBarangKeluar =
              await BarangKeluarControllers.utilsPosted(barangKeluarId, tx);

            // check
            if (postedBarangKeluar.data === null) {
              throw new AppError(
                postedBarangKeluar.message,
                400,
                postedBarangKeluar.customField,
              );
            }
          }
        }

        // update data return
        await ReturnServices.updateData({
          verifiedById,
          id: returnTransactionId,
          status:
            status === STATUS_INVENTORI_TYPE.POSTED
              ? RETURN_STATUS.APPROVED
              : RETURN_STATUS.REJECTED,
          tx,
        });
      },
      {
        timeout: 60000,
      },
    );

    return true;
  }

  // update status
  static async updateData(params: {
    id: number;
    status: Exclude<RETURN_STATUS, "DRAF" | "POSTED">;
    tx?: Prisma.TransactionClient;
    verifiedById?: number;
  }): Promise<ResponseRegularReturnTransactionType> {
    // get params
    const { id, status, tx, verifiedById } = params;

    const result = await (tx ?? prisma).returnTransaction.update({
      where: {
        id,
      },
      data: {
        status,
        verifiedById,
        verifiedAt: new Date(),
      },
      select: {
        id: true,
        kodeReferensi: true,
        status: true,
        transactionId: true,
        createdBy: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        tanggalReturn: true,
        keterangan: true,
        totalRefund: true,
        verifiedBy: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        verifiedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!result)
      throw new AppError("Return transaction tidak ditemukan", 404, [
        "not_found",
      ]);

    return {
      id: result.id,
      kodeReferensi: result.kodeReferensi,
      status: result.status as RETURN_STATUS,
      transactionId: result.transactionId,
      createdAt: result.createdAt,
      createdBy: {
        ...result.createdBy,
        role: result.createdBy.role as ROLE_INTERNAL_TYPE,
      },
      tanggalReturn: result.tanggalReturn,
      keterangan: result.keterangan,
      totalRefund: Number(result.totalRefund),
      verifiedBy: result.verifiedBy
        ? {
            ...result.verifiedBy,
            role: result.verifiedBy.role as ROLE_INTERNAL_TYPE,
          }
        : null,
      verifiedAt: result.verifiedAt,
      updatedAt: result.updatedAt,
    };
  }

  // find by kode referensi
  static async findByKodeReferensi(
    kodeReferensi: string,
    tx?: Prisma.TransactionClient,
  ): Promise<ResponseRegularReturnTransactionType | null> {
    const result = await (tx ?? prisma).returnTransaction.findFirst({
      where: {
        kodeReferensi,
      },
      select: {
        id: true,
        kodeReferensi: true,
        status: true,
        transactionId: true,
        createdBy: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        tanggalReturn: true,
        keterangan: true,
        totalRefund: true,
        verifiedBy: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },
        verifiedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!result)
      throw new AppError("Return transaction tidak ditemukan", 404, [
        "not_found",
      ]);

    return {
      id: result.id,
      kodeReferensi: result.kodeReferensi,
      status: result.status as RETURN_STATUS,
      transactionId: result.transactionId,
      createdAt: result.createdAt,
      createdBy: {
        ...result.createdBy,
        role: result.createdBy.role as ROLE_INTERNAL_TYPE,
      },
      tanggalReturn: result.tanggalReturn,
      keterangan: result.keterangan,
      totalRefund: Number(result.totalRefund),
      verifiedBy: result.verifiedBy
        ? {
            ...result.verifiedBy,
            role: result.verifiedBy.role as ROLE_INTERNAL_TYPE,
          }
        : null,
      verifiedAt: result.verifiedAt,
      updatedAt: result.updatedAt,
    };
  }

  // get total refund by kode transaction id
  static async getQuantityReturnByTransactionDetailIds(
    transactionDetailIds: number[],
  ): Promise<
    {
      transactionDetailId: number;
      quantityReturn: number;
    }[]
  > {
    const result = await prisma.returnDetail.groupBy({
      by: ["transactionDetailId"],
      where: {
        transactionDetailId: {
          in: transactionDetailIds,
        },
      },
      _sum: {
        quantityReturn: true,
      },
    });

    return result.map((item) => ({
      transactionDetailId: item.transactionDetailId,
      quantityReturn: item._sum.quantityReturn ?? 0,
    }));
  }

  //   private static async verification(params: {
  //     id: number;
  //     verifiedById: number;
  //     status: RETURN_STATUS;
  //     note?: string;
  //   }) {
  //     const { id, verifiedById, status, note } = params;

  //     return prisma.$transaction(async (tx) => {
  //       const returnTransaction = await tx.returnTransaction.findUnique({
  //         where: {
  //           id,
  //         },
  //         include: {
  //           details: {
  //             select: {
  //               id: true,

  //               transactionDetailId: true,

  //               quantityReturn: true,

  //               quantityGood: true,

  //               quantityDamaged: true,

  //               transactionDetail: {
  //                 select: {
  //                   id: true,
  //                   produkId: true,
  //                   quantity: true,
  //                   hargaJual: true,

  //                   transactionDetailFifos: {
  //                     select: {
  //                       id: true,
  //                       detailBarangMasukId: true,
  //                       quantity: true,
  //                       hargaBeli: true,
  //                       subtotalHpp: true,
  //                     },
  //                   },
  //                 },
  //               },
  //             },
  //           },
  //         },
  //       });

  //       if (!returnTransaction) {
  //         throw new AppError("Data return tidak ditemukan.", 404, ["not_found"]);
  //       }

  //       if (returnTransaction.status !== RETURN_STATUS.PENDING) {
  //         throw new AppError("Return sudah diverifikasi.", 400, [
  //           "invalid_status",
  //         ]);
  //       }

  //       await tx.returnTransaction.update({
  //         where: {
  //           id,
  //         },
  //         data: {
  //           status,
  //           verifiedById,
  //           verifiedAt: new Date(),
  //           verificationNote: note,
  //         },
  //       });

  //       if (status === RETURN_STATUS.APPROVED) {
  //         await this.processInventory({
  //           tx,
  //           returnTransaction: {
  //             ...returnTransaction,

  //             status: returnTransaction.status as RETURN_STATUS,
  //             details: returnTransaction.details.map((item) => ({
  //               ...item,
  //               transactionDetail: {
  //                 ...item.transactionDetail,
  //                 hargaJual: Number(item.transactionDetail.hargaJual),
  //                 fifos: item.transactionDetail.transactionDetailFifos.map(
  //                   (fifo) => ({
  //                     ...fifo,
  //                     hargaBeli: Number(fifo.hargaBeli),
  //                     subTotalHpp: Number(fifo.subtotalHpp),
  //                   }),
  //                 ),
  //               },
  //             })),
  //           },
  //         });
  //       }

  //       return true;
  //     });
  //   }

  //   static async approve(id: number, verifiedById: number, note?: string) {
  //     return this.verification({
  //       id,
  //       verifiedById,
  //       status: RETURN_STATUS.APPROVED,
  //       note,
  //     });
  //   }

  //   static async reject(id: number, verifiedById: number, note?: string) {
  //     return this.verification({
  //       id,
  //       verifiedById,
  //       status: RETURN_STATUS.REJECTED,
  //       note,
  //     });
  //   }
}
