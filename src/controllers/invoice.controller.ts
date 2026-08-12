import { NextFunction, Request, Response } from "express";
import PDFDocument from "pdfkit";
import {
  InvoiceDataType,
  InvoiceItem,
  InvoiceKreditDataType,
  InvoiceTempoPaymentDataType,
  PaymentDataType,
  TempoScheduleItem,
} from "../models/invoice.model";
import { paginate, paginateKredit } from "../helpers/paginate";
import { formatAngka, formatRupiah } from "../helpers/currency";
import { InvoiceServices } from "../services/invoice.service";
import { formatPhoneNumber, formatTanggalPanjang } from "../helpers/helpers";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { ResponseBarangMasukWithDetailType } from "../models/barangMasuk.model";
import { IBarangMasukDetailType } from "../models/barangMasukDetail.model";
import { COMPANY_INFO, TRANSACTION_STATUS_TYPE } from "../types/constant.types";
import { terbilang } from "../helpers/terbilang";
import { BarangKeluarDetailServices } from "../services/barangKeluarDetail.service";
import { ResponseBarangKeluarWithDetailType } from "../models/barangKeluar.model";
import { IBarangKeluarDetailType } from "../models/barangKeluarDetail.model";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { generateInvoicePdf } from "../services/invoicePdf.service";
import invoiceKreditPdf from "../services/invoiceKreditPdf.service";
import { invoiceBarangMasukPdf } from "../services/invoiceBarangMasukPdf.service";
import { invoiceBarangKeluarPdf } from "../services/invoiceBarangKeluarPdf.service";
import invoiceKreditPaymentPdf from "../services/invoiceKreditPaymentPdf.service";

// function buatJadwalCicilanDummy(jumlah: number): TempoScheduleItem[] {
//   const data: TempoScheduleItem[] = [];

//   const tanggalAwal = new Date("2026-08-10");

//   for (let i = 1; i <= jumlah; i++) {
//     const jatuhTempo = new Date(tanggalAwal);

//     // tambah 7 hari setiap cicilan
//     jatuhTempo.setDate(tanggalAwal.getDate() + (i - 1) * 7);

//     const status = i <= 2 ? "LUNAS" : "BELUM_LUNAS";

//     data.push({
//       no: i,
//       cicilanKe: i,
//       jatuhTempo: jatuhTempo.toLocaleDateString("id-ID", {
//         day: "2-digit",
//         month: "long",
//         year: "numeric",
//       }),
//       nominal: 1_000_000,
//       status,
//       tanggalLunas:
//         status === "LUNAS"
//           ? jatuhTempo.toLocaleDateString("id-ID", {
//               day: "2-digit",
//               month: "long",
//               year: "numeric",
//             })
//           : "-",
//     });
//   }

//   return data;
// }

export class InvoiceControllers {
  // render invoice print
  static renderInvoicePrint(invoice: InvoiceDataType, res: Response): void {
    const pages = paginate<InvoiceItem>(invoice.items, 12, 6);
    const totalPages = pages.length;

    res.render("invoice", {
      company: invoice.company,
      meta: invoice.meta,
      customer: {
        ...invoice.customer,
        noWa: formatPhoneNumber(invoice.customer.noWa),
      },
      payment: invoice.payment,
      kasir: invoice.kasir,
      summary: invoice.summary,
      pages, // array of array item, satu entri = satu halaman cetak
      totalPages,
      formatAngka, // dikirim sebagai local function, hindari require() di dalam template EJS
    });
  }

  // render invoice kredit print
  static renderInvoicePrintKredit(
    invoice: InvoiceKreditDataType,
    res: Response,
  ): void {
    const pages = paginateKredit<TempoScheduleItem>(invoice.items, 10);

    const totalPages = pages.length;

    res.render("invoice-kredit", {
      meta: invoice.meta,
      customer: {
        ...invoice.customer,
        noWa: formatPhoneNumber(invoice.customer.noWa),
      },
      kasir: invoice.kasir,
      installments: invoice.items,
      company: {
        name: "AUKEI",
        address:
          "Jl. Contoh Alamat No. 123, Kel. Dummy, Kec. Contoh, Kota Dummy 12345",
        phone: "0812-0000-0000",
      },
      pages,
      totalPages,
      formatRupiah,
    });
  }

  // render invoice kredit payment print
  static renderInvoicePrintKreditPayment(
    invoice: InvoiceTempoPaymentDataType,
    res: Response,
  ): void {
    const pages = paginate<PaymentDataType>(invoice.payments, 12, 6);

    const totalPages = pages.length;

    res.render("invoice-payment", {
      meta: invoice.meta,
      customer: {
        ...invoice.customer,
        noWa: formatPhoneNumber(invoice.customer.noWa),
      },
      kasir: invoice.kasir,
      installment: {
        ...invoice.installment,
        status:
          invoice.installment.status === "LUNAS" ? "LUNAS" : "BELUM LUNAS",
      },
      payments: invoice.payments,
      company: {
        name: "AUKEI",
        address:
          "Jl. Contoh Alamat No. 123, Kel. Dummy, Kec. Contoh, Kota Dummy 12345",
        phone: "0812-0000-0000",
      },
      pages,
      totalPages,
      formatRupiah,
    });
  }

  // render invoice barang masuk
  static renderInvoiceBarangMasuk(
    invoice: ResponseBarangMasukWithDetailType,
    res: Response,
  ): void {
    const pages = paginate<
      Omit<IBarangMasukDetailType, "barangMasukId"> & {
        stokMinimum?: number;
      }
    >(invoice.detailBarangMasuks, 12, 5);

    const totalPages = pages.length;

    res.render("invoice-barang-masuk", {
      meta: {
        kodeReferensi: invoice.kodeReferensi,
        tanggal: invoice.tanggalMasuk,
        author: invoice.author?.nama,
      },
      company: {
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
        phone: COMPANY_INFO.phone,
      },
      items: invoice.detailBarangMasuks,
      sumary: {
        totalItem: invoice.detailBarangMasuks.reduce(
          (total, item) => total + item.jumlahStok,
          0,
        ),
        totalNilai: invoice.totalNilai,
        terbilang: terbilang(invoice.totalNilai),
        keterangan: invoice.keterangan,
      },
      pages,
      totalPages,
      formatRupiah,
      formatTanggalPanjang,
      formatAngka,
    });
  }

  static renderInvoiceBarangKeluar(
    invoice: ResponseBarangKeluarWithDetailType,
    res: Response,
  ): void {
    const pages = paginate<
      Omit<IBarangKeluarDetailType, "barangKeluarId"> & {
        stokMinimum?: number;
      }
    >(invoice.detailBarangKeluars, 12, 5);

    const totalPages = pages.length;

    res.render("invoice-barang-keluar", {
      meta: {
        kodeReferensi: invoice.kodeReferensi,
        tanggal: invoice.tanggalKeluar,
        author: invoice.author?.nama,
        jenisKeluar: invoice.jenisKeluar.nama,
      },
      company: {
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
        phone: COMPANY_INFO.phone,
      },
      items: invoice.detailBarangKeluars,
      sumary: {
        totalItem: invoice.detailBarangKeluars.reduce(
          (total, item) => total + item.jumlahStok,
          0,
        ),
        totalNilai: invoice.totalNilai,
        terbilang: terbilang(invoice.totalNilai),
        keterangan: invoice.keterangan,
      },
      pages,
      totalPages,
      formatRupiah,
      formatTanggalPanjang,
      formatAngka,
    });
  }

  // print invoice
  static async print(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // service
    const invoice = await InvoiceServices.findInvoiceByTransactionId({
      transactionId: id,
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrint(invoice, res);
  }

  // print kredit
  static async printInvoiceKredit(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // service
    const invoice = await InvoiceServices.findTempoScheduleByTransactionId({
      transactionId: id,
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrintKredit(invoice, res);
  }

  // print kredit payment
  static async printInvoiceKreditPayment(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id: installmentId } = res.locals.validatedParams;

    // service
    const invoice = await InvoiceServices.findInvoiceTempoPayment({
      installmentId,
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrintKreditPayment(invoice, res);
  }

  // print invoice barang masuk
  static async printInvoiceBarangMasuk(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // service
    const invoice = await BarangMasukServices.findDetail(id);

    if (!invoice) {
      return res.status(404).json({ message: "Data tidak ditemukan" });
    }

    InvoiceControllers.renderInvoiceBarangMasuk(invoice, res);
  }

  // print invoice barang keluar
  static async printInvoiceBarangKeluar(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // service
    const invoice = await BarangKeluarServices.findDetail(id);

    if (!invoice) {
      return res.status(404).json({ message: "Data tidak ditemukan" });
    }

    InvoiceControllers.renderInvoiceBarangKeluar(invoice, res);
  }

  // PDF DOWNLOAD
  static downloadInvoicePdf = async (
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;

      if (!Number.isInteger(id)) {
        res.status(400).json({
          message: "ID transaksi tidak valid",
        });
        return;
      }

      const invoice = await InvoiceServices.findInvoiceByTransactionId({
        transactionId: id,
      });

      if (!invoice) {
        res.status(404).json({
          message: "Invoice tidak ditemukan",
        });
        return;
      }

      const pdfBuffer = await generateInvoicePdf({
        company: {
          name: COMPANY_INFO.name,
          address: COMPANY_INFO.address,
          phone: COMPANY_INFO.phone,
        },

        payment: invoice.payment,

        meta: {
          jenisTransaksi:
            invoice.meta.jenisTransaksi === TRANSACTION_STATUS_TYPE.COMPLETED
              ? invoice.payment.method === "TEMPO"
                ? "TEMPO"
                : "COMPLETED"
              : "BOOKING",
          noTransaksi: invoice.meta.noTransaksi,
          tglPenjualan: invoice.meta.tglPenjualan,
        },

        customer: {
          ...invoice.customer,
          noWa: formatPhoneNumber(invoice.customer.noWa),
        },

        kasir: invoice.kasir,

        items: invoice.items,

        summary: invoice.summary,
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="invoice-${invoice.meta.noTransaksi}.pdf"`,
      );

      res.setHeader("Content-Length", pdfBuffer.length);

      res.end(pdfBuffer);
    } catch (error) {
      console.error("Error download invoice PDF:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice",
      });
    }
  };

  // download invoice kredit
  static downloadInvoiceKreditPdf = async (
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;

      const invoice = await InvoiceServices.findTempoScheduleByTransactionId({
        transactionId: id,
      });

      if (!invoice) {
        res.status(404).json({
          message: "Invoice kredit tidak ditemukan",
        });

        return;
      }

      const pdfBuffer = await invoiceKreditPdf({
        company: {
          name: COMPANY_INFO.name,
          address: COMPANY_INFO.address,
          phone: COMPANY_INFO.phone,
        },

        meta: {
          noTransaksi: invoice.meta.noTransaksi,

          tglPenjualan: invoice.meta.tglPenjualan,

          totalTagihan: Number(invoice.meta.totalTagihan),

          uangMuka: Number(invoice.meta.uangMuka),

          sisaTagihan: Number(invoice.meta.sisaTagihan),

          periodeWeeks: invoice.meta.periodeWeeks,

          periodeDays: invoice.meta.periodeDays,

          jumlahCicilan: invoice.meta.jumlahCicilan,

          tenorWeeks: invoice.meta.tenorWeeks,

          tenorDays: invoice.meta.tenorDays,
        },

        customer: {
          nama: invoice.customer.nama,

          noWa: formatPhoneNumber(invoice.customer.noWa),
        },

        kasir: {
          nama: invoice.kasir.nama,
        },

        installments: invoice.items,
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="invoice-kredit-${invoice.meta.noTransaksi}.pdf"`,
      );

      res.setHeader("Content-Length", pdfBuffer.length);

      res.end(pdfBuffer);
    } catch (error) {
      console.error("Error download invoice kredit PDF:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice kredit",
      });
    }
  };

  // download invoice barang masuk
  static downloadInvoiceBarangMasukPdf = async (
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;

      // service
      const invoice = await BarangMasukServices.findDetail(id);

      if (!invoice) {
        res.status(404).json({
          message: "Invoice barang masuk tidak ditemukan",
        });

        return;
      }

      const pdfBuffer = await invoiceBarangMasukPdf({
        company: {
          name: COMPANY_INFO.name,
          address: COMPANY_INFO.address,
          phone: COMPANY_INFO.phone,
        },

        meta: {
          kodeReferensi: invoice.kodeReferensi,
          tanggal: invoice.tanggalMasuk,
          author: invoice.author?.nama,
        },
        items: invoice.detailBarangMasuks,
        sumary: {
          totalItem: invoice.detailBarangMasuks.reduce(
            (total, item) => total + item.jumlahStok,
            0,
          ),
          totalNilai: invoice.totalNilai,
          terbilang: terbilang(invoice.totalNilai),
          keterangan: invoice.keterangan,
        },
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="invoice-barang-masuk-${invoice.kodeReferensi}.pdf"`,
      );

      res.setHeader("Content-Length", pdfBuffer.length);

      res.end(pdfBuffer);
    } catch (error) {
      console.error("Error download invoice barang masuk PDF:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice barang masuk",
      });
    }
  };

  // download invoice barang keluar
  static downloadInvoiceBarangKeluarPdf = async (
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;

      // service
      const invoice = await BarangKeluarServices.findDetail(id);

      if (!invoice) {
        res.status(404).json({
          message: "Invoice barang keluar tidak ditemukan",
        });

        return;
      }

      const pdfBuffer = await invoiceBarangKeluarPdf({
        company: {
          name: COMPANY_INFO.name,
          address: COMPANY_INFO.address,
          phone: COMPANY_INFO.phone,
        },

        meta: {
          kodeReferensi: invoice.kodeReferensi,
          tanggal: formatTanggalPanjang(invoice.tanggalKeluar),
          author: invoice.author?.nama,
          jenisKeluar: invoice.jenisKeluar.nama,
        },
        items: invoice.detailBarangKeluars,
        summary: {
          totalItem: invoice.detailBarangKeluars.reduce(
            (total, item) => total + item.jumlahStok,
            0,
          ),
          totalNilai: invoice.totalNilai,
          terbilang: terbilang(invoice.totalNilai),
          keterangan: invoice.keterangan,
        },
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="invoice-barang-masuk-${invoice.kodeReferensi}.pdf"`,
      );

      res.setHeader("Content-Length", pdfBuffer.length);

      res.end(pdfBuffer);
    } catch (error) {
      console.error("Error download invoice barang masuk PDF:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice barang masuk",
      });
    }
  };

  // download invoice payment
  static downloadInvoiceKreditPaymentPdf = async (
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const { id: installmentId } = res.locals.validatedParams;

      // service
      const invoice = await InvoiceServices.findInvoiceTempoPayment({
        installmentId,
      });

      if (!invoice) {
        res.status(404).json({
          message: "Invoice kredit payment tidak ditemukan",
        });

        return;
      }

      const pdfBuffer = await invoiceKreditPaymentPdf({
        company: {
          name: COMPANY_INFO.name,
          address: COMPANY_INFO.address,
          phone: COMPANY_INFO.phone,
        },

        meta: invoice.meta,
        items: invoice.payments,
        customer: {
          ...invoice.customer,
          noWa: formatPhoneNumber(invoice.customer.noWa),
        },
        installment: invoice.installment,
        kasir: invoice.kasir,
      });

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="invoice-kredit-payment-${invoice.customer.nama}.pdf"`,
      );

      res.setHeader("Content-Length", pdfBuffer.length);

      res.end(pdfBuffer);
    } catch (error) {
      console.error("Error download invoice kredit payment PDF:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice kredit payment",
      });
    }
  };
}
