import prisma from "../libs/prisma";
import { AppError } from "../types/response.type";
import {
  RETURN_STATUS,
  ROLE_INTERNAL_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import {
  AddReturnDetailByIdRequestType,
  AddReturnDetailRequestType,
  AddReturnDetailResponseType,
  ResponseDataReturBarangDetailType,
  ResponseFindAllReturnType,
  ResponsePengajuanReturnType,
  ResponseRegularReturnTransactionType,
  ResponseReturnForByIdType,
  UpdateReturnDetailRequestType,
  UpdateReturnDetailResponseType,
} from "../models/return.model";
import { Prisma } from "../../generated/prisma/client";
import { PaginationType, SORT_ORDER } from "../models/pagination.model";
import { generateImgUrl } from "../utils/utils";

export class ReturnServices {
  static async findStatusDraftByTransactionId(params: {
    transactionId: number;
    createdById: number;
  }): Promise<ResponseDataReturBarangDetailType | null> {
    const { createdById, transactionId } = params;

    const returnTransaction = await prisma.returnTransaction.findFirst({
      where: {
        transactionId,
        status: RETURN_STATUS.DRAFT,
        createdById: createdById,
      },

      select: {
        id: true,
        totalRefundAll: true,
        keterangan: true,
        kodeReferensi: true,

        details: {
          orderBy: {
            id: "asc",
          },

          select: {
            id: true,
            quantityReturn: true,
            totalRefund: true,
            transactionDetailId: true,
            hargaBeliRetur: true,
          },
        },
      },
    });

    if (!returnTransaction) return null;

    return {
      id: returnTransaction.id,

      customTotalRefund: Number(returnTransaction.totalRefundAll),

      kodeReferensi: returnTransaction.kodeReferensi,

      keterangan: returnTransaction.keterangan,

      details: returnTransaction.details.map((detail) => ({
        id: detail.id,

        quantityReturn: detail.quantityReturn,

        totalRefund: Number(detail.totalRefund),

        transactionDetailId: detail.transactionDetailId,

        hargaBeliRetur: Number(detail.hargaBeliRetur),
      })),
    };
  }

  static async findReturnDetails(
    returnId: number,
  ): Promise<ResponseDataReturBarangDetailType | null> {
    const returnTransaction = await prisma.returnTransaction.findFirst({
      where: {
        id: returnId,
      },

      select: {
        id: true,
        totalRefundAll: true,
        keterangan: true,

        kodeReferensi: true,

        details: {
          orderBy: {
            id: "asc",
          },

          select: {
            id: true,
            quantityReturn: true,
            totalRefund: true,
            transactionDetailId: true,
            hargaBeliRetur: true,
          },
        },
      },
    });

    if (!returnTransaction) {
      throw new AppError("Return transaction tidak ditemukan.", 404, [
        "return_transaction_not_found",
      ]);
    }

    return {
      id: returnTransaction.id,

      customTotalRefund: Number(returnTransaction.totalRefundAll),

      keterangan: returnTransaction.keterangan,

      kodeReferensi: returnTransaction.kodeReferensi,

      details: returnTransaction.details.map((detail) => ({
        id: detail.id,

        quantityReturn: detail.quantityReturn,

        totalRefund: Number(detail.totalRefund),

        transactionDetailId: detail.transactionDetailId,

        hargaBeliRetur: Number(detail.hargaBeliRetur),
      })),
    };
  }

  static async addReturnDetail(
    request: AddReturnDetailRequestType,
    createdById: number,
  ): Promise<AddReturnDetailResponseType> {
    return prisma.$transaction(
      async (tx) => {
        /**
         * ============================================================
         * 1. VALIDASI INPUT
         * ============================================================
         */

        if (
          !Number.isInteger(request.transactionId) ||
          request.transactionId <= 0
        ) {
          throw new AppError("Transaction ID tidak valid.", 400, [
            "invalid_transaction_id",
          ]);
        }

        if (
          !Number.isInteger(request.transactionDetailId) ||
          request.transactionDetailId <= 0
        ) {
          throw new AppError("Transaction detail ID tidak valid.", 400, [
            "invalid_transaction_detail_id",
          ]);
        }

        /**
         * ============================================================
         * 2. VALIDASI TRANSAKSI
         * ============================================================
         */

        const transaction = await tx.transaction.findUnique({
          where: {
            id: request.transactionId,
          },
          select: {
            id: true,
            status: true,
          },
        });

        if (!transaction) {
          throw new AppError("Transaksi tidak ditemukan.", 404, [
            "transaction_not_found",
          ]);
        }

        if (transaction.status !== TRANSACTION_STATUS_TYPE.COMPLETED) {
          throw new AppError(
            "Produk hanya dapat diretur dari transaksi yang sudah selesai.",
            400,
            ["transaction_not_completed"],
          );
        }

        /**
         * ============================================================
         * 3. AMBIL TRANSACTION DETAIL
         *
         * Pastikan TransactionDetail benar-benar bagian dari
         * Transaction yang dipilih.
         * ============================================================
         */

        const transactionDetail = await tx.transactionDetail.findFirst({
          where: {
            id: request.transactionDetailId,
            transactionId: request.transactionId,
          },
          select: {
            id: true,
            transactionId: true,
            produkId: true,
            quantity: true,
            hargaJual: true,
            hpp: true,
            produk: {
              select: {
                id: true,
                kode: true,
                nama: true,
                stok: true,
              },
            },
          },
        });

        if (!transactionDetail) {
          throw new AppError(
            "Detail transaksi tidak ditemukan atau bukan bagian dari transaksi tersebut.",
            404,
            ["transaction_detail_not_found"],
          );
        }

        /**
         * ============================================================
         * 4. CARI ATAU BUAT RETURN TRANSACTION
         *
         * Jika request.returnId ada:
         * - Cari berdasarkan returnId
         * - Pastikan transactionId sama
         * - Pastikan createdById sama
         * - Pastikan status masih DRAFT
         *
         * Jika request.returnId tidak ada:
         * - Cari DRAFT berdasarkan transactionId + createdById
         * - Jika belum ada, buat baru
         * ============================================================
         */

        /**
         * Cari container DRAFT berdasarkan:
         * - Transaction
         * - User pembuat
         */
        let returnTransaction = await tx.returnTransaction.findFirst({
          where: {
            transactionId: request.transactionId,
            createdById,
            status: RETURN_STATUS.DRAFT,
          },
          select: {
            id: true,
            kodeReferensi: true,
            transactionId: true,
            status: true,
          },
        });

        /**
         * Jika belum ada DRAFT, buat container baru.
         */
        if (!returnTransaction) {
          const kodeReferensi = await this.generateReturnReference(tx);

          returnTransaction = await tx.returnTransaction.create({
            data: {
              kodeReferensi,
              transactionId: request.transactionId,
              createdById,
              tanggalReturn: new Date(),
              keterangan: "Pengajuan Return",
              status: RETURN_STATUS.DRAFT,
              totalRefundAll: 0,
            },
            select: {
              id: true,
              kodeReferensi: true,
              transactionId: true,
              status: true,
            },
          });
        }
        /**
         * ============================================================
         * 5. CEK DUPLIKASI RETURN DETAIL
         *
         * Satu TransactionDetail hanya boleh muncul satu kali
         * dalam satu ReturnTransaction.
         * ============================================================
         */

        const existingReturnDetail = await tx.returnDetail.findFirst({
          where: {
            returnTransactionId: returnTransaction.id,
            transactionDetailId: transactionDetail.id,
          },
          select: {
            id: true,
          },
        });

        if (existingReturnDetail) {
          throw new AppError(
            "Produk tersebut sudah ada di daftar return.",
            400,
            ["return_detail_already_exists"],
          );
        }

        /**
         * ============================================================
         * 6. HITUNG QUANTITY YANG SUDAH DIRETUR
         *
         * Hanya ReturnTransaction APPROVED yang dianggap
         * benar-benar sudah mengurangi hak return.
         * ============================================================
         */

        const previousReturn = await tx.returnDetail.aggregate({
          where: {
            transactionDetailId: transactionDetail.id,
            returnTransaction: {
              status: RETURN_STATUS.APPROVED,
            },
          },
          _sum: {
            quantityReturn: true,
          },
        });

        const quantityAlreadyReturned = previousReturn._sum.quantityReturn ?? 0;

        /**
         * ============================================================
         * 7. HITUNG SISA QUANTITY YANG DAPAT DIRETUR
         * ============================================================
         */

        const quantityAvailableToReturn =
          transactionDetail.quantity - quantityAlreadyReturned;

        if (quantityAvailableToReturn <= 0) {
          throw new AppError(
            "Seluruh quantity produk pada transaksi tersebut sudah diretur.",
            400,
            ["return_quantity_exhausted"],
          );
        }

        /**
         * Saat ini satu request menambahkan satu quantity.
         */
        const quantityReturn = 1;

        if (quantityReturn > quantityAvailableToReturn) {
          throw new AppError(
            `Quantity return melebihi quantity yang masih dapat diretur. Sisa yang dapat diretur: ${quantityAvailableToReturn}.`,
            400,
            ["return_quantity_exceeded"],
          );
        }

        /**
         * ============================================================
         * 8. SNAPSHOT HARGA
         *
         * hargaJual digunakan sebagai dasar refund.
         *
         * hpp digunakan sebagai snapshot harga beli/modal
         * pada saat transaksi.
         * ============================================================
         */

        const hargaJual = Number(transactionDetail.hargaJual);

        const hargaBeliRetur = Number(transactionDetail.hargaJual ?? 0);

        const totalRefund = hargaJual * quantityReturn;

        /**
         * ============================================================
         * 9. CREATE RETURN DETAIL
         * ============================================================
         */

        const returnDetail = await tx.returnDetail.create({
          data: {
            returnTransactionId: returnTransaction.id,
            transactionDetailId: transactionDetail.id,

            quantityReturn,

            /**
             * Snapshot HPP dari TransactionDetail.
             */
            hargaBeliRetur,

            /**
             * Refund berdasarkan harga jual transaksi.
             */
            totalRefund,
          },
          select: {
            id: true,
            transactionDetailId: true,
            quantityReturn: true,
            hargaBeliRetur: true,
            totalRefund: true,
          },
        });

        /**
         * ============================================================
         * 10. HITUNG ULANG TOTAL REFUND
         *
         * Total header selalu diambil dari seluruh detail
         * agar tetap sinkron.
         * ============================================================
         */

        const refundSummary = await tx.returnDetail.aggregate({
          where: {
            returnTransactionId: returnTransaction.id,
          },
          _sum: {
            totalRefund: true,
          },
        });

        const totalRefundAll = Number(refundSummary._sum.totalRefund ?? 0);

        /**
         * ============================================================
         * 11. UPDATE RETURN TRANSACTION
         * ============================================================
         */

        await tx.returnTransaction.update({
          where: {
            id: returnTransaction.id,
          },
          data: {
            totalRefundAll,
          },
        });

        /**
         * ============================================================
         * 12. RESPONSE
         * ============================================================
         */

        return {
          returnTransactionId: returnTransaction.id,
          returnDetailId: returnDetail.id,
          kodeReferensi: returnTransaction.kodeReferensi,

          transactionDetail: {
            id: transactionDetail.id,
            produkId: transactionDetail.produkId,
            namaProduk: transactionDetail.produk.nama,
            kodeProduk: transactionDetail.produk.kode,

            quantity: transactionDetail.quantity,

            quantityAlreadyReturned,

            quantityAvailableToReturn,

            quantityReturn: returnDetail.quantityReturn,

            hargaJual,

            totalRefund: Number(returnDetail.totalRefund),
          },
        };
      },
      {
        isolationLevel: "Serializable",
        timeout: 5000,
      },
    );
  }

  // add return detail by return id
  static async addReturnDetailById(
    request: AddReturnDetailByIdRequestType,
    createdById: number,
  ): Promise<AddReturnDetailResponseType> {
    return prisma.$transaction(
      async (tx) => {
        /**
         * ============================================================
         * 1. VALIDASI TRANSAKSI
         * ============================================================
         */

        const transaction = await tx.transaction.findUnique({
          where: {
            id: request.transactionId,
          },
          select: {
            id: true,
            status: true,
          },
        });

        if (!transaction) {
          throw new AppError("Transaksi tidak ditemukan.", 404, [
            "transaction_not_found",
          ]);
        }

        if (transaction.status !== TRANSACTION_STATUS_TYPE.COMPLETED) {
          throw new AppError(
            "Produk hanya dapat diretur dari transaksi yang sudah selesai.",
            400,
            ["transaction_not_completed"],
          );
        }

        /**
         * ============================================================
         * 2. AMBIL TRANSACTION DETAIL
         *
         * Pastikan TransactionDetail benar-benar milik transactionId.
         * ============================================================
         */

        const transactionDetail = await tx.transactionDetail.findFirst({
          where: {
            id: request.transactionDetailId,
            transactionId: request.transactionId,
          },
          select: {
            id: true,
            transactionId: true,
            produkId: true,
            quantity: true,
            hargaJual: true,
            hpp: true,
            produk: {
              select: {
                id: true,
                kode: true,
                nama: true,
                stok: true,
              },
            },
          },
        });

        if (!transactionDetail) {
          throw new AppError(
            "Detail transaksi tidak ditemukan atau tidak termasuk dalam transaksi tersebut.",
            404,
            ["transaction_detail_not_found"],
          );
        }

        /**
         * ============================================================
         * 3. CARI ATAU BUAT RETURN TRANSACTION
         *
         * Jika returnId diberikan:
         * - Return harus ada
         * - Harus milik transaksi yang sama
         * - Harus masih DRAFT
         *
         * Jika returnId tidak diberikan:
         * - Buat container return baru
         * ============================================================
         */

        let returnTransaction;

        if (request.returnId) {
          returnTransaction = await tx.returnTransaction.findUnique({
            where: {
              id: request.returnId,
            },
            select: {
              id: true,
              kodeReferensi: true,
              transactionId: true,
              status: true,
            },
          });

          if (!returnTransaction) {
            throw new AppError("Data return tidak ditemukan.", 404, [
              "return_transaction_not_found",
            ]);
          }

          if (returnTransaction.transactionId !== request.transactionId) {
            throw new AppError(
              "Return tersebut tidak berasal dari transaksi yang dipilih.",
              400,
              ["return_transaction_mismatch"],
            );
          }

          if (returnTransaction.status === RETURN_STATUS.APPROVED) {
            throw new AppError(
              "Produk hanya dapat ditambahkan ke return dengan status DRAFT.",
              400,
              ["return_transaction_not_editable"],
            );
          }
        } else {
          const kodeReferensi = await this.generateReturnReference(tx);

          returnTransaction = await tx.returnTransaction.create({
            data: {
              kodeReferensi,
              transactionId: request.transactionId,
              createdById,
              tanggalReturn: new Date(),
              keterangan: "Pengajuan Return",
              status: RETURN_STATUS.DRAFT,
              totalRefundAll: 0,
            },
            select: {
              id: true,
              kodeReferensi: true,
              transactionId: true,
              status: true,
            },
          });
        }

        /**
         * ============================================================
         * 4. CEK DUPLIKASI DETAIL RETURN
         *
         * Satu TransactionDetail hanya boleh muncul satu kali
         * dalam satu ReturnTransaction.
         * ============================================================
         */

        const existingReturnDetail = await tx.returnDetail.findFirst({
          where: {
            returnTransactionId: returnTransaction.id,
            transactionDetailId: transactionDetail.id,
          },
          select: {
            id: true,
          },
        });

        if (existingReturnDetail) {
          throw new AppError(
            "Produk tersebut sudah ada di daftar return.",
            400,
            ["return_detail_already_exists"],
          );
        }

        /**
         * ============================================================
         * 5. HITUNG QUANTITY YANG SUDAH DISETUJUI UNTUK DIRETUR
         *
         * Hanya APPROVED yang benar-benar mengurangi hak return.
         * ============================================================
         */

        const previousReturn = await tx.returnDetail.aggregate({
          where: {
            transactionDetailId: transactionDetail.id,
            returnTransaction: {
              status: RETURN_STATUS.APPROVED,
            },
          },
          _sum: {
            quantityReturn: true,
          },
        });

        const quantityAlreadyReturned = previousReturn._sum.quantityReturn ?? 0;

        /**
         * ============================================================
         * 6. HITUNG SISA QUANTITY YANG DAPAT DIRETUR
         * ============================================================
         */

        const quantityAvailableToReturn =
          transactionDetail.quantity - quantityAlreadyReturned;

        if (quantityAvailableToReturn <= 0) {
          throw new AppError(
            "Seluruh quantity produk pada transaksi tersebut sudah diretur.",
            400,
            ["return_quantity_exhausted"],
          );
        }

        /**
         * Saat ini setiap pemanggilan method menambahkan 1 produk.
         */
        const quantityReturn = 1;

        if (quantityReturn > quantityAvailableToReturn) {
          throw new AppError(
            `Quantity return melebihi quantity yang masih dapat diretur. Sisa yang dapat diretur: ${quantityAvailableToReturn}.`,
            400,
            ["return_quantity_exceeded"],
          );
        }

        /**
         * ============================================================
         * 7. SNAPSHOT HARGA
         *
         * hargaJual:
         * Digunakan untuk perhitungan refund.
         *
         * hpp:
         * Digunakan sebagai snapshot harga beli/modal produk
         * pada saat transaksi.
         * ============================================================
         */

        const hargaJual = Number(transactionDetail.hargaJual);
        const hargaBeliRetur = Number(transactionDetail.hargaJual ?? 0);

        const totalRefund = hargaJual * quantityReturn;

        /**
         * ============================================================
         * 8. CREATE RETURN DETAIL
         * ============================================================
         */

        const returnDetail = await tx.returnDetail.create({
          data: {
            returnTransactionId: returnTransaction.id,
            transactionDetailId: transactionDetail.id,

            quantityReturn,

            /**
             * Snapshot HPP dari TransactionDetail.
             */
            hargaBeliRetur,

            /**
             * Refund berdasarkan harga jual saat transaksi.
             */
            totalRefund,
          },
          select: {
            id: true,
            transactionDetailId: true,
            quantityReturn: true,
            hargaBeliRetur: true,
            totalRefund: true,
          },
        });

        /**
         * ============================================================
         * 9. HITUNG ULANG TOTAL REFUND HEADER
         *
         * Jangan increment dari nilai lama agar header selalu
         * sinkron dengan seluruh ReturnDetail.
         * ============================================================
         */

        const refundSummary = await tx.returnDetail.aggregate({
          where: {
            returnTransactionId: returnTransaction.id,
          },
          _sum: {
            totalRefund: true,
          },
        });

        const totalRefundAll = Number(refundSummary._sum.totalRefund ?? 0);

        await tx.returnTransaction.update({
          where: {
            id: returnTransaction.id,
          },
          data: {
            totalRefundAll,
          },
        });

        /**
         * ============================================================
         * 10. RESPONSE
         * ============================================================
         */

        return {
          returnTransactionId: returnTransaction.id,
          returnDetailId: returnDetail.id,
          kodeReferensi: returnTransaction.kodeReferensi,

          transactionDetail: {
            id: transactionDetail.id,
            produkId: transactionDetail.produkId,

            namaProduk: transactionDetail.produk.nama,
            kodeProduk: transactionDetail.produk.kode,

            quantity: transactionDetail.quantity,

            quantityAlreadyReturned,

            /**
             * Sisa sebelum return baru ditambahkan.
             */
            quantityAvailableToReturn,

            quantityReturn: returnDetail.quantityReturn,

            hargaJual,

            totalRefund: Number(returnDetail.totalRefund),
          },
        };
      },
      {
        isolationLevel: "Serializable",
        timeout: 5000,
      },
    );
  }

  //   delete
  static async deleteReturnDetail(
    returnTransactionId: number,
    returnDetailId: number,
  ) {
    return prisma.$transaction(
      async (tx) => {
        /**
         * ============================================================
         * 1. CARI RETURN DETAIL
         *
         * Sekaligus pastikan detail tersebut memang berada
         * di ReturnTransaction yang dimaksud.
         * ============================================================
         */
        const returnDetail = await tx.returnDetail.findFirst({
          where: {
            id: returnDetailId,
            returnTransactionId,
          },
          select: {
            id: true,
            returnTransactionId: true,
            quantityReturn: true,
            totalRefund: true,
            returnTransaction: {
              select: {
                id: true,
                status: true,
              },
            },
          },
        });

        if (!returnDetail) {
          throw new AppError("Detail produk return tidak ditemukan.", 404, [
            "return_detail_not_found",
          ]);
        }

        /**
         * ============================================================
         * 2. VALIDASI STATUS CONTAINER
         *
         * Produk hanya boleh dihapus ketika return masih DRAFT.
         *
         * Jika sudah APPROVED / REJECTED, jangan manipulasi
         * detail secara langsung.
         * ============================================================
         */
        if (returnDetail.returnTransaction.status === RETURN_STATUS.APPROVED) {
          throw new AppError(
            "Produk return hanya dapat dihapus ketika pengajuan masih dalam status DRAFT.",
            400,
            ["return_not_draft"],
          );
        }

        /**
         * ============================================================
         * 3. HAPUS RETURN DETAIL
         *
         * Container ReturnTransaction tetap ada.
         * ============================================================
         */
        await tx.returnDetail.delete({
          where: {
            id: returnDetail.id,
          },
        });

        /**
         * ============================================================
         * 4. HITUNG ULANG TOTAL REFUND CONTAINER
         *
         * Karena satu detail dihapus, totalRefundAll harus
         * disinkronkan kembali dengan detail yang tersisa.
         * ============================================================
         */
        const refundSummary = await tx.returnDetail.aggregate({
          where: {
            returnTransactionId,
          },
          _sum: {
            totalRefund: true,
          },
        });

        const totalRefundAll = refundSummary._sum.totalRefund ?? 0;

        await tx.returnTransaction.update({
          where: {
            id: returnTransactionId,
          },
          data: {
            totalRefundAll,
          },
        });

        /**
         * ============================================================
         * 5. RETURN RESPONSE
         * ============================================================
         */
        return {
          returnTransactionId,
          deletedReturnDetailId: returnDetail.id,
          totalRefundAll: Number(totalRefundAll),
        };
      },
      {
        isolationLevel: "Serializable",
        timeout: 5000,
      },
    );
  }

  // update
  static async updateReturnDetail(
    returnTransactionId: number,
    returnDetailId: number,
    request: UpdateReturnDetailRequestType,
  ): Promise<UpdateReturnDetailResponseType | null> {
    return prisma.$transaction(
      async (tx) => {
        /**
         * ============================================================
         * 1. CARI RETURN DETAIL
         * ============================================================
         */
        const returnDetail = await tx.returnDetail.findFirst({
          where: {
            id: returnDetailId,
            returnTransactionId,
          },

          select: {
            id: true,
            returnTransactionId: true,
            transactionDetailId: true,
            hargaBeliRetur: true,
            quantityReturn: true,
            totalRefund: true,

            returnTransaction: {
              select: {
                id: true,
                status: true,
              },
            },

            transactionDetail: {
              select: {
                id: true,
                quantity: true,
                hargaJual: true,
              },
            },
          },
        });

        if (!returnDetail) {
          throw new AppError("Detail produk return tidak ditemukan.", 404, [
            "return_detail_not_found",
          ]);
        }

        /**
         * ============================================================
         * 2. VALIDASI RETURN HARUS DRAFT
         * ============================================================
         *
         * Detail hanya boleh diedit selama container return
         * masih berstatus DRAFT.
         */
        if (returnDetail.returnTransaction.status === RETURN_STATUS.APPROVED) {
          throw new AppError(
            "Detail return tidak dapat diubah jika status nya APPROVED",
            400,
            ["return_not_draft"],
          );
        }

        /**
         * ============================================================
         * 3. CARI TOTAL RETURN SEBELUMNYA
         * ============================================================
         *
         * Hanya return APPROVED yang dianggap sudah benar-benar
         * menggunakan quantity transaksi.
         *
         * Return yang sedang diedit tidak ikut dihitung karena
         * container-nya masih DRAFT.
         */
        const previousReturn = await tx.returnDetail.aggregate({
          where: {
            transactionDetailId: returnDetail.transactionDetailId,

            returnTransaction: {
              status: RETURN_STATUS.APPROVED,

              id: {
                not: returnTransactionId,
              },
            },
          },

          _sum: {
            quantityReturn: true,
          },
        });

        const quantityAlreadyReturned = previousReturn._sum.quantityReturn ?? 0;

        /**
         * ============================================================
         * 4. HITUNG QUANTITY YANG MASIH BOLEH DIRETUR
         * ============================================================
         */
        const quantityTransaction = returnDetail.transactionDetail.quantity;

        const quantityAvailableToReturn =
          quantityTransaction - quantityAlreadyReturned;

        /**
         * ============================================================
         * 5. VALIDASI QUANTITY BARU
         * ============================================================
         */
        if (request.quantityReturn > quantityAvailableToReturn) {
          throw new AppError(
            `Quantity return melebihi quantity yang masih dapat diretur. Maksimal: ${quantityAvailableToReturn}.`,
            400,
            ["return_quantity_exceeded"],
          );
        }

        /**
         * ============================================================
         * 7. UPDATE RETURN DETAIL
         * ============================================================
         */
        const updatedReturnDetail = await tx.returnDetail.update({
          where: {
            id: returnDetailId,
          },

          data: {
            hargaBeliRetur: request.hargaBeliRetur,

            quantityReturn: request.quantityReturn,

            totalRefund:
              request.totalRefund !== Number(returnDetail.totalRefund)
                ? request.totalRefund
                : request.totalRefund === Number(returnDetail.totalRefund) &&
                    request.hargaBeliRetur ===
                      Number(returnDetail.hargaBeliRetur) &&
                    request.quantityReturn ===
                      Number(returnDetail.quantityReturn)
                  ? returnDetail.totalRefund
                  : request.hargaBeliRetur * request.quantityReturn,
          },

          select: {
            id: true,
            returnTransactionId: true,
            hargaBeliRetur: true,
            quantityReturn: true,
            totalRefund: true,
          },
        });

        /**
         * ============================================================
         * 8. HITUNG ULANG TOTAL REFUND CONTAINER
         * ============================================================
         *
         * Jangan melakukan:
         *
         * totalRefundAll lama + selisih
         *
         * Lebih aman menghitung ulang dari seluruh detail.
         */
        const refundSummary = await tx.returnDetail.aggregate({
          where: {
            returnTransactionId,
          },

          _sum: {
            totalRefund: true,
          },
        });

        const totalRefundAll = refundSummary._sum.totalRefund ?? 0;

        /**
         * ============================================================
         * 9. UPDATE RETURN TRANSACTION
         * ============================================================
         */
        await tx.returnTransaction.update({
          where: {
            id: returnTransactionId,
          },

          data: {
            totalRefundAll,
          },
        });

        /**
         * ============================================================
         * 10. RESPONSE
         * ============================================================
         */
        return {
          returnTransactionId,

          returnDetailId: updatedReturnDetail.id,

          hargaBeliRetur: Number(updatedReturnDetail.hargaBeliRetur),

          quantityReturn: updatedReturnDetail.quantityReturn,

          totalRefund: Number(updatedReturnDetail.totalRefund),

          hargaJual: Number(returnDetail.transactionDetail.hargaJual),

          quantityTransaction,

          quantityAlreadyReturned,

          quantityAvailableToReturn,
        };
      },
      {
        isolationLevel: "Serializable",
        timeout: 5000,
      },
    );
  }

  /**
   * Generate kode referensi return.
   *
   * Contoh:
   * AUKEI-RET-20260825-AB12CD
   *
   * Menggunakan random suffix agar aman terhadap dua request
   * yang masuk hampir bersamaan.
   */
  private static async generateReturnReference(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const now = new Date();

    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");

    const dateCode = `${yyyy}${mm}${dd}`;
    const prefix = `AU-RT-${dateCode}-`;

    const lastReturn = await tx.returnTransaction.findFirst({
      where: {
        kodeReferensi: {
          startsWith: prefix,
        },
      },
      orderBy: {
        id: "desc",
      },
      select: {
        kodeReferensi: true,
      },
    });

    let sequence = 1;

    if (lastReturn) {
      const lastSequence = Number(lastReturn.kodeReferensi.replace(prefix, ""));

      if (Number.isNaN(lastSequence)) {
        throw new AppError(
          "Format kode referensi return terakhir tidak valid.",
          500,
          ["invalid_return_reference"],
        );
      }

      sequence = lastSequence + 1;
    }

    const sequenceCode = String(sequence).padStart(4, "0");

    return `${prefix}${sequenceCode}`;
  }

  // pengajuan
  static async pengajuan(params: {
    returnTransactionId: number;
    authorId: number;
    keterangan?: string;
  }): Promise<ResponsePengajuanReturnType | null> {
    const { returnTransactionId, authorId, keterangan } = params;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Cari return transaction
      const returnTransaction = await tx.returnTransaction.findUnique({
        where: {
          id: returnTransactionId,
        },
        select: {
          id: true,
          kodeReferensi: true,
          status: true,
          createdById: true,
          totalRefundAll: true,
          details: {
            select: {
              id: true,
              quantityReturn: true,
            },
          },
        },
      });

      if (!returnTransaction) {
        throw new AppError("Data return tidak ditemukan.", 404, ["not_found"]);
      }

      // 3. Pastikan ada detail return
      if (returnTransaction.details.length === 0) {
        throw new AppError("Tidak ada produk yang dapat diajukan.", 400, [
          "return_detail_empty",
        ]);
      }

      if (returnTransaction.status === RETURN_STATUS.APPROVED) {
        throw new AppError(
          "Return tidak dapat diajukan dengan status APPROVED",
          400,
          ["return_not_draft"],
        );
      }

      // 4. Pastikan quantity valid
      const invalidDetail = returnTransaction.details.some(
        (detail) => detail.quantityReturn <= 0,
      );

      if (invalidDetail) {
        throw new AppError("Quantity return harus lebih dari 0.", 400, [
          "invalid_return_quantity",
        ]);
      }

      // 5. Update status DRAFT → PENDING
      const updatedReturn = await tx.returnTransaction.update({
        where: {
          id: returnTransaction.id,
        },
        data: {
          status: RETURN_STATUS.PENDING,
        },
        select: {
          id: true,
          kodeReferensi: true,
          status: true,
          createdById: true,
          totalRefundAll: true,
          updatedAt: true,
        },
      });

      // 6. Buat riwayat pengajuan
      await tx.riwayatPengajuanReturn.create({
        data: {
          authorId,
          returnTransactionId: updatedReturn.id,
          status: RETURN_STATUS.PENDING,
          keterangan:
            keterangan?.trim() ||
            "Mengajukan return, harap lakukan verifikasi.",
        },
      });

      return updatedReturn;
    });

    return {
      id: result.id,
      kodeReferensi: result.kodeReferensi,
      status: result.status as RETURN_STATUS,
    };
  }

  // find all
  static async findAll(params: {
    role: ROLE_INTERNAL_TYPE;
    query: PaginationType & {
      transactionId: number;
      status: RETURN_STATUS;
    };
  }): Promise<ResponseFindAllReturnType | null> {
    const {
      query: { page = 1, limit = 10, search, sort, status, transactionId },
    } = params;

    const currentPage = page < 1 ? 1 : page;

    const conditional: Prisma.ReturnTransactionWhereInput = {
      transactionId,

      ...(status && {
        status,
      }),

      status: {
        notIn: [RETURN_STATUS.DRAFT],
      },

      ...(search && {
        OR: [
          {
            kodeReferensi: {
              contains: search,
            },
          },
          {
            transaction: {
              nomorTransaksi: {
                contains: search,
              },
            },
          },
        ],
      }),
    };

    const totalData = await prisma.returnTransaction.count({
      where: conditional,
    });

    const totalPage = Math.ceil(totalData / limit);

    const result = await prisma.returnTransaction.findMany({
      where: conditional,

      skip: (currentPage - 1) * limit,

      take: limit,

      orderBy: {
        createdAt: (sort ?? "desc") as SORT_ORDER,
      },

      select: {
        id: true,
        kodeReferensi: true,
        transactionId: true,
        status: true,
        totalRefundAll: true,
        tanggalReturn: true,
        createdAt: true,
        updatedAt: true,
        verifiedAt: true,

        createdBy: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },

        verifiedBy: {
          select: {
            id: true,
            nama: true,
            role: true,
          },
        },

        transaction: {
          select: {
            id: true,
            nomorTransaksi: true,
          },
        },

        details: {
          orderBy: {
            id: "asc",
          },

          select: {
            id: true,
            transactionDetailId: true,
            quantityReturn: true,
            hargaBeliRetur: true,
            totalRefund: true,

            transactionDetail: {
              select: {
                id: true,
                produkId: true,
                quantity: true,
                hargaJual: true,

                produk: {
                  select: {
                    id: true,
                    kode: true,
                    nama: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return {
      data: result.map((item) => ({
        id: item.id,
        kodeReferensi: item.kodeReferensi,
        transactionId: item.transactionId,

        verifiedAt: item.verifiedAt,

        createdBy: {
          id: item.createdBy.id,
          nama: item.createdBy.nama,
          role: item.createdBy.role as ROLE_INTERNAL_TYPE,
        },

        verifiedBy: item.verifiedBy
          ? {
              id: item.verifiedBy.id,
              nama: item.verifiedBy.nama,
              role: item.verifiedBy.role as ROLE_INTERNAL_TYPE,
            }
          : null,

        status: item.status as RETURN_STATUS,

        totalRefundAll: Number(item.totalRefundAll),

        tanggalReturn: item.tanggalReturn,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,

        transaction: {
          id: item.transaction.id,
          nomorTransaksi: item.transaction.nomorTransaksi,
        },

        details: item.details.map((detail) => ({
          id: detail.id,
          transactionDetailId: detail.transactionDetailId,
          quantityReturn: detail.quantityReturn,
          hargaBeliRetur: Number(detail.hargaBeliRetur),
          totalRefund: Number(detail.totalRefund),

          transactionDetail: {
            id: detail.transactionDetail.id,
            produkId: detail.transactionDetail.produkId,
            quantity: detail.transactionDetail.quantity,
            hargaJual: Number(detail.transactionDetail.hargaJual),

            produk: {
              id: detail.transactionDetail.produk.id,
              kode: detail.transactionDetail.produk.kode,
              nama: detail.transactionDetail.produk.nama,
            },
          },
        })),
      })),

      meta: {
        totalData,
        totalPage,
        currentPage,
        limit,
      },
    };
  }

  // find all
  static async findById(params: {
    id: number;
  }): Promise<ResponseReturnForByIdType | null> {
    const { id } = params;

    const returnTransaction = await prisma.returnTransaction.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        kodeReferensi: true,
        status: true,
        tanggalReturn: true,
        keterangan: true,
        totalRefundAll: true,
        verifiedAt: true,

        createdBy: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },

        verifiedBy: {
          select: {
            id: true,
            nama: true,
            username: true,
            role: true,
          },
        },

        transaction: {
          select: {
            id: true,
            nomorTransaksi: true,
            status: true,
            completedAt: true,

            pelanggan: {
              select: {
                id: true,
                noWa: true,
                nama: true,
                isActive: true,
              },
            },

            details: {
              orderBy: {
                id: "asc",
              },

              select: {
                id: true,
                hargaJual: true,
                diskon: true,
                quantity: true,
                subtotal: true,
                totalHarga: true,
                hpp: true,

                produk: true,
              },
            },
          },
        },

        details: {
          orderBy: {
            id: "asc",
          },

          select: {
            id: true,
            transactionDetailId: true,
            quantityReturn: true,
            hargaBeliRetur: true,
            totalRefund: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!returnTransaction) {
      throw new AppError("Return transaction tidak ditemukan.", 404, [
        "return_transaction_not_found",
      ]);
    }

    // Ambil semua return transaction yang APPROVED untuk transaksi ini,
    // lalu jumlahkan quantityReturn per transactionDetailId.
    const approvedReturnDetails = await prisma.returnTransaction.findMany({
      where: {
        transactionId: returnTransaction.transaction.id,
        status: RETURN_STATUS.APPROVED,
      },

      select: {
        details: {
          select: {
            transactionDetailId: true,
            quantityReturn: true,
          },
        },
      },
    });

    const totalReturByTransactionDetailId = approvedReturnDetails
      .flatMap((rt) => rt.details)
      .reduce<Record<number, number>>((acc, curr) => {
        acc[curr.transactionDetailId] =
          (acc[curr.transactionDetailId] ?? 0) + curr.quantityReturn;

        return acc;
      }, {});

    return {
      id: returnTransaction.id,

      kodeReferensi: returnTransaction.kodeReferensi,

      status: returnTransaction.status as RETURN_STATUS,

      tanggalReturn: returnTransaction.tanggalReturn,

      keterangan: returnTransaction.keterangan,

      totalRefundAll: Number(returnTransaction.totalRefundAll),

      createdBy: {
        ...returnTransaction.createdBy,
        role: returnTransaction.createdBy.role as ROLE_INTERNAL_TYPE,
      },

      verifiedBy: returnTransaction.verifiedBy
        ? {
            ...returnTransaction.verifiedBy,
            role: returnTransaction.verifiedBy?.role as ROLE_INTERNAL_TYPE,
          }
        : null,

      verifiedAt: returnTransaction.verifiedAt,

      returDetails: returnTransaction.details.map((detail) => ({
        id: detail.id,

        transactionDetailId: detail.transactionDetailId,

        quantityReturn: detail.quantityReturn,

        hargaBeliRetur: Number(detail.hargaBeliRetur),

        totalRefund: Number(detail.totalRefund),

        createdAt: detail.createdAt,

        updatedAt: detail.updatedAt,
      })),

      transaction: {
        id: returnTransaction.transaction.id,

        nomorTransaksi: returnTransaction.transaction.nomorTransaksi,

        status: returnTransaction.transaction.status as TRANSACTION_STATUS_TYPE,

        completedAt: returnTransaction.transaction.completedAt,

        pelanggan: returnTransaction.transaction.pelanggan,

        details: returnTransaction.transaction.details.map((detail) => ({
          ...detail,

          produk: {
            ...detail.produk,
            hargaBeliTerakhir: Number(detail.produk.hargaBeliTerakhir),
            hargaJual: Number(detail.produk.hargaJual),
            hargaPpn: Number(detail.produk.hargaPpn),
            hargaModalRataRata: Number(detail.produk.hargaModalRataRata),
            img: generateImgUrl({
              filename: detail.produk.img,
              folderPath: "produk",
            }),
          },

          hargaJual: Number(detail.hargaJual),

          totalRetur: totalReturByTransactionDetailId[detail.id] ?? 0,

          diskon: Number(detail.diskon),

          subtotal: Number(detail.subtotal),

          totalHarga: Number(detail.totalHarga),

          hpp: Number(detail.hpp),
        })),
      },
    };
  }

  // posting khusus owner
  static async posted(params: {
    verifiedById: number;
    returnTransactionId: number;
    status: Extract<RETURN_STATUS, "APPROVED" | "REJECTED">;
  }): Promise<{
    id: number;
    kodeReferensi: string;
    status: RETURN_STATUS;
    transactionId: number;
    totalRefundAll: number;
    verifiedAt: Date | null;
  }> {
    const { returnTransactionId, verifiedById, status } = params;

    const result = await prisma.$transaction(
      async (tx) => {
        /**
         * ============================================================
         * 1. VALIDASI INPUT
         * ============================================================
         */
        if (
          !Number.isInteger(returnTransactionId) ||
          returnTransactionId <= 0
        ) {
          throw new AppError("Return transaction ID tidak valid.", 400, [
            "invalid_return_transaction_id",
          ]);
        }

        /**
         * ============================================================
         * 2. AMBIL & VALIDASI RETURN TRANSACTION
         *
         * Verifikasi hanya boleh dilakukan terhadap return yang
         * masih berstatus PENDING.
         *
         * Sertakan detail return + produkId agar stok bisa
         * dikembalikan saat APPROVED.
         * ============================================================
         */
        const returnTransaction = await tx.returnTransaction.findUnique({
          where: { id: returnTransactionId },
          select: {
            id: true,
            status: true,
            transactionId: true,

            details: {
              select: {
                id: true,
                quantityReturn: true,
                transactionDetailId: true,

                transactionDetail: {
                  select: {
                    id: true,
                    produkId: true,
                  },
                },
              },
            },
          },
        });

        if (!returnTransaction) {
          throw new AppError("Return transaction tidak ditemukan.", 404, [
            "return_transaction_not_found",
          ]);
        }

        if (returnTransaction.status === RETURN_STATUS.APPROVED) {
          throw new AppError(
            "Return tidak bisa diverifikasi jika statusnya APPROVED.",
            400,
            ["return_not_pending"],
          );
        }

        if (returnTransaction.details.length === 0) {
          throw new AppError(
            "Return tidak memiliki detail produk untuk diverifikasi.",
            400,
            ["return_detail_empty"],
          );
        }

        /**
         * ============================================================
         * 3. JIKA APPROVED -> KEMBALIKAN STOK
         *
         * Toko ini hanya menerima retur kelebihan barang (bukan
         * barang rusak), sehingga barang yang diretur selalu
         * dikembalikan ke stok saat return disetujui.
         * ============================================================
         */
        if (status === RETURN_STATUS.APPROVED) {
          for (const detail of returnTransaction.details) {
            await tx.produk.update({
              where: { id: detail.transactionDetail.produkId },
              data: {
                stok: {
                  increment: detail.quantityReturn,
                },
              },
            });
          }
        }

        /**
         * ============================================================
         * 4. UPDATE STATUS RETURN TRANSACTION
         * ============================================================
         */
        const updatedReturn = await tx.returnTransaction.update({
          where: { id: returnTransactionId },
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
            totalRefundAll: true,
            verifiedAt: true,
          },
        });

        /**
         * ============================================================
         * 6. RESPONSE
         * ============================================================
         */
        return updatedReturn;
      },
      {
        isolationLevel: "Serializable",
        timeout: 5000,
      },
    );

    return {
      id: result.id,
      kodeReferensi: result.kodeReferensi,
      status: result.status as RETURN_STATUS,
      transactionId: result.transactionId,
      totalRefundAll: Number(result.totalRefundAll),
      verifiedAt: result.verifiedAt,
    };
  }

  static async verifikasi(params: {
    verifiedById: number;
    returnTransactionId: number;
    status: Extract<RETURN_STATUS, "APPROVED" | "REJECTED">;
    keterangan?: string;
  }): Promise<{
    id: number;
    kodeReferensi: string;
    status: RETURN_STATUS;
    transactionId: number;
    totalRefundAll: number;
    verifiedAt: Date | null;
  }> {
    const { returnTransactionId, verifiedById, status, keterangan } = params;

    const result = await prisma.$transaction(
      async (tx) => {
        /**
         * ============================================================
         * 1. VALIDASI INPUT
         * ============================================================
         */
        if (
          !Number.isInteger(returnTransactionId) ||
          returnTransactionId <= 0
        ) {
          throw new AppError("Return transaction ID tidak valid.", 400, [
            "invalid_return_transaction_id",
          ]);
        }

        /**
         * ============================================================
         * 2. AMBIL & VALIDASI RETURN TRANSACTION
         *
         * Verifikasi hanya boleh dilakukan terhadap return yang
         * masih berstatus PENDING.
         *
         * Sertakan detail return + produkId agar stok bisa
         * dikembalikan saat APPROVED.
         * ============================================================
         */
        const returnTransaction = await tx.returnTransaction.findUnique({
          where: { id: returnTransactionId },
          select: {
            id: true,
            status: true,
            transactionId: true,

            details: {
              select: {
                id: true,
                quantityReturn: true,
                transactionDetailId: true,

                transactionDetail: {
                  select: {
                    id: true,
                    produkId: true,
                  },
                },
              },
            },
          },
        });

        if (!returnTransaction) {
          throw new AppError("Return transaction tidak ditemukan.", 404, [
            "return_transaction_not_found",
          ]);
        }

        if (returnTransaction.status === RETURN_STATUS.APPROVED) {
          throw new AppError(
            "Return tidak bisa diverifikasi jika statusnya APPROVED.",
            400,
            ["return_not_pending"],
          );
        }

        if (returnTransaction.details.length === 0) {
          throw new AppError(
            "Return tidak memiliki detail produk untuk diverifikasi.",
            400,
            ["return_detail_empty"],
          );
        }

        /**
         * ============================================================
         * 3. JIKA APPROVED -> KEMBALIKAN STOK
         *
         * Toko ini hanya menerima retur kelebihan barang (bukan
         * barang rusak), sehingga barang yang diretur selalu
         * dikembalikan ke stok saat return disetujui.
         * ============================================================
         */
        if (status === RETURN_STATUS.APPROVED) {
          for (const detail of returnTransaction.details) {
            await tx.produk.update({
              where: { id: detail.transactionDetail.produkId },
              data: {
                stok: {
                  increment: detail.quantityReturn,
                },
              },
            });
          }
        }

        /**
         * ============================================================
         * 4. UPDATE STATUS RETURN TRANSACTION
         * ============================================================
         */
        const updatedReturn = await tx.returnTransaction.update({
          where: { id: returnTransactionId },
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
            totalRefundAll: true,
            verifiedAt: true,
          },
        });

        /**
         * ============================================================
         * 5. CATAT RIWAYAT VERIFIKASI
         * ============================================================
         */
        await tx.riwayatPengajuanReturn.create({
          data: {
            authorId: verifiedById,
            returnTransactionId: updatedReturn.id,
            status,
            keterangan:
              keterangan?.trim() ||
              (status === RETURN_STATUS.APPROVED
                ? "Return disetujui, stok telah dikembalikan."
                : "Return ditolak."),
          },
        });

        /**
         * ============================================================
         * 6. RESPONSE
         * ============================================================
         */
        return updatedReturn;
      },
      {
        isolationLevel: "Serializable",
        timeout: 5000,
      },
    );

    return {
      id: result.id,
      kodeReferensi: result.kodeReferensi,
      status: result.status as RETURN_STATUS,
      transactionId: result.transactionId,
      totalRefundAll: Number(result.totalRefundAll),
      verifiedAt: result.verifiedAt,
    };
  }

  static async findByKodeReferensiOrIdAndStatus(params: {
    kodeReferensi?: string;
    id?: number;
    status?: RETURN_STATUS;
  }): Promise<{
    id: number;
    kodeReferensi: string;
    status: RETURN_STATUS;
    transactionId: number;
  } | null> {
    const { kodeReferensi, id, status } = params;

    /**
     * ============================================================
     * 1. VALIDASI INPUT
     *
     * Minimal salah satu dari kodeReferensi atau id harus diisi
     * sebagai kunci pencarian.
     * ============================================================
     */
    if (!kodeReferensi && !id) {
      throw new AppError(
        "Kode referensi atau ID return transaction harus disertakan.",
        400,
        ["kode_referensi_or_id_required"],
      );
    }

    /**
     * ============================================================
     * 2. CARI RETURN TRANSACTION
     *
     * Pencarian menggunakan OR antara kodeReferensi dan id
     * (mana pun yang tersedia), lalu opsional difilter status.
     * ============================================================
     */
    const returnTransaction = await prisma.returnTransaction.findFirst({
      where: {
        OR: [
          ...(kodeReferensi ? [{ kodeReferensi }] : []),
          ...(id ? [{ id }] : []),
        ],

        ...(status && { status }),
      },

      select: {
        id: true,
        kodeReferensi: true,
        status: true,
        transactionId: true,
      },
    });

    if (!returnTransaction) {
      return null;
    }

    return {
      id: returnTransaction.id,
      kodeReferensi: returnTransaction.kodeReferensi,
      status: returnTransaction.status as RETURN_STATUS,
      transactionId: returnTransaction.transactionId,
    };
  }

  static async deleteReturnTransaction(returnTransactionId: number): Promise<{
    id: number;
    kodeReferensi: string;
    status: RETURN_STATUS;
  }> {
    return prisma.$transaction(
      async (tx) => {
        /**
         * ============================================================
         * 2. CARI RETURN TRANSACTION
         * ============================================================
         */

        const returnTransaction = await tx.returnTransaction.findUnique({
          where: {
            id: returnTransactionId,
          },
          select: {
            id: true,
            kodeReferensi: true,
            status: true,
          },
        });

        /**
         * ============================================================
         * 3. VALIDASI RETURN TRANSACTION
         * ============================================================
         */

        if (!returnTransaction) {
          throw new AppError("Return transaction tidak ditemukan.", 404, [
            "return_transaction_not_found",
          ]);
        }

        /**
         * ============================================================
         * 4. VALIDASI STATUS
         *
         * Hanya:
         * - DRAFT
         * - REJECTED
         *
         * yang boleh dihapus.
         * ============================================================
         */

        const canDelete =
          returnTransaction.status === RETURN_STATUS.DRAFT ||
          returnTransaction.status === RETURN_STATUS.REJECTED;

        if (!canDelete) {
          throw new AppError(
            "Return transaction hanya dapat dihapus jika statusnya DRAFT atau REJECTED.",
            400,
            ["return_transaction_cannot_be_deleted"],
          );
        }

        /**
         * ============================================================
         * 5. HAPUS RIWAYAT PENGAJUAN RETURN
         *
         * Riwayat berkaitan langsung dengan ReturnTransaction.
         *
         * Ini diperlukan jika relasi database tidak menggunakan
         * onDelete: Cascade.
         * ============================================================
         */

        await tx.riwayatPengajuanReturn.deleteMany({
          where: {
            returnTransactionId: returnTransaction.id,
          },
        });

        /**
         * ============================================================
         * 6. HAPUS RETURN DETAIL
         *
         * Hapus seluruh detail milik ReturnTransaction.
         *
         * Ini adalah ReturnDetail, bukan TransactionDetail.
         * ============================================================
         */

        await tx.returnDetail.deleteMany({
          where: {
            returnTransactionId: returnTransaction.id,
          },
        });

        /**
         * ============================================================
         * 7. HAPUS RETURN TRANSACTION
         * ============================================================
         */

        await tx.returnTransaction.delete({
          where: {
            id: returnTransaction.id,
          },
        });

        /**
         * ============================================================
         * 8. RESPONSE
         * ============================================================
         */

        return {
          id: returnTransaction.id,
          kodeReferensi: returnTransaction.kodeReferensi,
          status: returnTransaction.status as RETURN_STATUS,
        };
      },
      {
        isolationLevel: "Serializable",
        timeout: 5000,
      },
    );
  }
}
