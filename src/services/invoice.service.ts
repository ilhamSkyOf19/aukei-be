import { formatDate } from "date-fns";
import prisma from "../libs/prisma";
import {
  DiskonType,
  IInvoiceDataType,
  IInvoiceItemType,
  IInvoiceKirimDataType,
  IInvoiceKirimItemType,
  IInvoiceKreditDataType,
  IInvoiceTempoPaymentDataType,
} from "../models/invoice.model";
import {
  COMPANY_INFO,
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { formatTanggalPanjang } from "../helpers/date";
import { terbilang } from "../helpers/terbilang";
import { AppError } from "../types/response.type";
import { Prisma } from "../../generated/prisma/client";

export class InvoiceServices {
  static async findInvoiceByTransactionId(params: {
    diskonType: DiskonType;
    transactionId: number;
  }): Promise<IInvoiceDataType | null> {
    const transaction = await prisma.transaction.findUnique({
      where: {
        id: params.transactionId,
      },
      select: {
        nomorTransaksi: true,
        metodePembayaran: true,
        completedAt: true,
        tanggalBooking: true,
        status: true,
        ongkir: true,

        pelanggan: {
          select: {
            nama: true,
            noWa: true,
          },
        },

        kasir: {
          select: {
            nama: true,
          },
        },

        transactionPayments: {
          take: 1,
          orderBy: {
            id: "desc",
          },
          select: {
            dibayar: true,
            kembalian: true,
          },
        },

        details: {
          orderBy: {
            id: "asc",
          },
          select: {
            namaProduk: true,
            quantity: true,
            hargaJual: true,
            totalHarga: true,
            diskon: true,
          },
        },

        tempo: {
          select: {
            status: true,
            totalTagihan: true,
            uangMuka: true,
          },
        },
      },
    });

    if (!transaction) {
      return null;
    }

    let dibayar = 0;
    let kembalian = 0;

    for (const payment of transaction.transactionPayments) {
      dibayar += Number(payment.dibayar);
      kembalian += Number(payment.kembalian);
    }

    const items: IInvoiceItemType[] = transaction.details.map((item, index) => {
      const harga = Number(item.hargaJual);
      const qty = item.quantity;
      const totalHarga = Number(item.totalHarga);
      const nominalDiskon = Number(item.diskon);

      // Hitung persentase berdasarkan nominal potongan aktual.
      // totalHarga diasumsikan merupakan harga sebelum diskon.
      const diskonPersen =
        totalHarga > 0 ? (nominalDiskon / totalHarga) * 100 : 0;

      const diskon =
        params.diskonType === "PERSEN"
          ? Number(diskonPersen.toFixed(2))
          : nominalDiskon;

      return {
        no: index + 1,
        namaBarang: item.namaProduk,
        qty,
        harga,
        diskon,
        jumlah: totalHarga - nominalDiskon,
      };
    });

    const summary = transaction.details.reduce(
      (acc, item) => {
        acc.totalQty += item.quantity;
        acc.grandTotal += Number(item.totalHarga) - Number(item.diskon);

        return acc;
      },
      {
        totalQty: 0,
        grandTotal: 0,
      },
    );

    return {
      diskonType: params.diskonType,
      company: {
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
        phone: COMPANY_INFO.phone,
      },

      meta: {
        noTransaksi: transaction.nomorTransaksi ?? "-",
        tglPenjualan: formatTanggalPanjang(
          transaction.completedAt ?? transaction.tanggalBooking ?? new Date(),
        ),
        jenisTransaksi: transaction.status as TRANSACTION_STATUS_TYPE,
      },

      customer: {
        nama: transaction.pelanggan?.nama ?? "-",
        noWa: transaction.pelanggan?.noWa ?? "-",
      },

      kasir: {
        nama: transaction.kasir.nama ?? "-",
      },

      items,

      payment: {
        method: transaction.metodePembayaran as PAYMENT_METHOD_TYPE,
        lunas:
          transaction.metodePembayaran === "TEMPO"
            ? transaction.tempo?.status === "PAID"
            : undefined,
        dibayar,
      },

      summary: {
        totalQty: summary.totalQty,
        grandTotal: summary.grandTotal + Number(transaction.ongkir),
        pembayaran: dibayar,
        terbilangText: terbilang(summary.grandTotal),
        kembalian,
        ongkir: Number(transaction.ongkir),
        sisaTagihan:
          transaction.metodePembayaran === PAYMENT_METHOD_TYPE.TEMPO
            ? Number(transaction.tempo?.totalTagihan ?? 0) -
              Number(transaction.tempo?.uangMuka ?? 0)
            : undefined,
      },
    };
  }

  static async findInvoiceKirimByTransactionId(params: {
    transactionId: number;
  }): Promise<IInvoiceKirimDataType | null> {
    const transaction = await prisma.transaction.findUnique({
      where: {
        id: params.transactionId,
      },
      select: {
        completedAt: true,
        tanggalBooking: true,
        ongkir: true,

        pelanggan: {
          select: {
            nama: true,
            noWa: true,
          },
        },

        details: {
          orderBy: {
            id: "asc",
          },
          select: {
            kodeProduk: true,
            namaProduk: true,
            quantity: true,
          },
        },
      },
    });

    if (!transaction) {
      return null;
    }

    const items: IInvoiceKirimItemType[] = transaction.details.map(
      (item, index) => ({
        no: index + 1,
        kodeBarang: item.kodeProduk,
        namaBarang: item.namaProduk,
        qty: item.quantity,
      }),
    );

    const summary = transaction.details.reduce(
      (acc, item) => {
        acc.totalQty += item.quantity;
        return acc;
      },
      {
        totalQty: 0,
      },
    );

    return {
      company: {
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
      },

      meta: {
        tglKirim: formatTanggalPanjang(
          transaction.completedAt ?? transaction.tanggalBooking ?? new Date(),
        ),
        ongkir: Number(transaction.ongkir),
      },

      customer: {
        nama: transaction.pelanggan?.nama ?? "-",
        noWa: transaction.pelanggan?.noWa ?? "-",
      },

      items,

      summary: {
        totalQty: summary.totalQty,
      },
    };
  }

  static async findTempoScheduleByTransactionId(params: {
    transactionId: number;
  }): Promise<IInvoiceKreditDataType | null> {
    const transaction = await prisma.transaction.findUnique({
      where: {
        id: params.transactionId,
      },
      select: {
        nomorTransaksi: true,

        completedAt: true,

        tanggalBooking: true,

        metodePembayaran: true,

        pelanggan: {
          select: {
            nama: true,
            noWa: true,
          },
        },

        kasir: {
          select: {
            nama: true,
          },
        },

        tempo: {
          select: {
            totalTagihan: true,

            uangMuka: true,

            periode: true,

            jumlahCicilan: true,

            status: true,

            installments: {
              orderBy: {
                cicilanKe: "asc",
              },

              select: {
                cicilanKe: true,
                jatuhTempo: true,
                nominal: true,
                status: true,
                tanggalLunas: true,
              },
            },
          },
        },
      },
    });

    if (!transaction?.tempo) {
      return null;
    }

    const tempo = transaction.tempo;

    const periodeWeeks = tempo.periode / 7;

    const tenorWeeks = (tempo.periode * tempo.jumlahCicilan) / 7;

    const tenorDays = tenorWeeks * 7;

    return {
      company: {
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
        phone: COMPANY_INFO.phone,
      },

      meta: {
        noTransaksi: transaction.nomorTransaksi ?? "-",

        tglPenjualan: formatTanggalPanjang(
          transaction.completedAt ?? transaction.tanggalBooking ?? new Date(),
        ),

        totalTagihan: Number(tempo.totalTagihan),

        uangMuka: Number(tempo.uangMuka),

        sisaTagihan: Number(tempo.totalTagihan) - Number(tempo.uangMuka),

        periodeWeeks,

        periodeDays: tempo.periode,

        jumlahCicilan: tempo.jumlahCicilan,

        tenorWeeks,

        tenorDays,
      },

      customer: {
        nama: transaction.pelanggan?.nama ?? "-",
        noWa: transaction.pelanggan?.noWa ?? "-",
      },

      kasir: {
        nama: transaction.kasir.nama,
      },

      items: tempo.installments.map((item, index) => ({
        no: index + 1,

        cicilanKe: item.cicilanKe,

        jatuhTempo: formatTanggalPanjang(item.jatuhTempo),

        nominal: Number(item.nominal),

        status: item.status === "PAID" ? "LUNAS" : "BELUM_LUNAS",

        tanggalLunas:
          item.status === "PAID" && item.tanggalLunas
            ? formatTanggalPanjang(item.tanggalLunas)
            : undefined,
      })),
    };
  }

  static async findInvoiceTempoPayment(params: {
    installmentId: number;
  }): Promise<IInvoiceTempoPaymentDataType | null> {
    const where: Prisma.TempoPaymentWhereInput = {
      tempoInstallmentId: params.installmentId,
    };

    const payments = await prisma.tempoPayment.findMany({
      where,
      orderBy: {
        tanggalBayar: "asc",
      },

      include: {
        kasir: {
          select: {
            nama: true,
          },
        },

        installment: {
          include: {
            tempo: {
              include: {
                transaction: {
                  select: {
                    nomorTransaksi: true,
                    completedAt: true,

                    pelanggan: {
                      select: {
                        nama: true,
                        noWa: true,
                      },
                    },
                  },
                },

                installments: {
                  select: {
                    id: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (payments.length === 0) {
      throw new AppError("Data pembayaran tidak ditemukan.");
    }

    const installmentIds = [
      ...new Set(payments.map((item) => item.tempoInstallmentId)),
    ];

    if (installmentIds.length > 1) {
      throw new AppError(
        "Pembayaran yang dipilih harus berasal dari cicilan yang sama.",
      );
    }

    const first = payments[0];

    const installment = first.installment;

    const tempo = installment.tempo;

    const transaction = tempo.transaction;

    const totalPembayaran = payments.reduce(
      (sum, item) => sum + Number(item.nominal),
      0,
    );

    const totalSudahDibayar = await prisma.tempoPayment.aggregate({
      where: {
        tempoInstallmentId: installment.id,
      },

      _sum: {
        nominal: true,
      },
    });

    const sudahDibayar = Number(totalSudahDibayar._sum.nominal ?? 0);

    // TAMBAHKAN SISA TAGIHAN

    return {
      company: {
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
        phone: COMPANY_INFO.phone,
      },

      meta: {
        noTransaksi: transaction.nomorTransaksi ?? "-",
        tglPenjualan: formatTanggalPanjang(transaction.completedAt!),
      },

      customer: {
        nama: transaction.pelanggan?.nama ?? "-",
        noWa: transaction.pelanggan?.noWa ?? "-",
      },

      kasir: {
        nama: first.kasir.nama,
      },

      installment: {
        status: installment.status === "PAID" ? "LUNAS" : "BELUM_LUNAS",

        cicilanKe: installment.cicilanKe,

        jatuhTempo: formatTanggalPanjang(installment.jatuhTempo),

        tagihan: Number(installment.nominal),
      },

      payments: payments.map((item, index) => ({
        no: index + 1,

        tanggal: formatTanggalPanjang(item.tanggalBayar),

        metodePembayaran: item.metodePembayaran as PAYMENT_METHOD_TYPE,

        dibayar: Number(item.nominal),
      })),

      summary: {
        totalPembayaran,

        sisaTagihan: Number(installment.nominal) - sudahDibayar,
      },
    };
  }
}
