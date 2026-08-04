import { formatDate } from "date-fns";
import prisma from "../libs/prisma";
import { InvoiceDataType, InvoiceItem } from "../models/invoice.model";
import {
  PAYMENT_METHOD_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { formatTanggalPanjang } from "../helpers/helpers";
import { terbilang } from "../helpers/terbilang";

const COMPANY_INFO = {
  name: "AUKEI",
  address:
    "Jl. Contoh Alamat No. 123, Kel. Dummy, Kec. Contoh, Kota Dummy 12345",
  phone: "0812-0000-0000",
};

export class InvoiceServices {
  static async findInvoiceByTransactionId(params: {
    transactionId: number;
  }): Promise<InvoiceDataType | null> {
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
            kodeProduk: true,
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
          },
        },
      },
    });

    if (!transaction) {
      return null;
    }

    const payment = transaction.transactionPayments[0];

    const items: InvoiceItem[] = transaction.details.map((item, index) => ({
      no: index + 1,
      kodeBarang: item.kodeProduk,
      namaBarang: item.namaProduk,
      qty: item.quantity,
      harga: Number(item.hargaJual),
      diskon: Number(item.diskon),
      jumlah: Number(item.totalHarga),
    }));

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
            ? transaction?.tempo?.status === "PAID"
              ? true
              : false
            : undefined,
        dibayar: payment ? Number(payment.dibayar) : undefined,
      },

      summary: {
        totalQty: summary.totalQty,
        grandTotal: summary.grandTotal,
        pembayaran: Number(payment.dibayar),
        terbilangText: terbilang(summary.grandTotal),
        kembalian: payment ? Number(payment.kembalian) : undefined,
      },
    };
  }
}
