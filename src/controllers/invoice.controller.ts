import { Request, Response } from "express";
import {
  DiskonType,
  InvoiceDataType,
  InvoiceItem,
  InvoiceKirimDataType,
  InvoiceKirimItem,
  InvoiceKreditDataType,
  InvoiceTempoPaymentDataType,
  PaymentDataType,
  TempoScheduleItem,
} from "../models/invoice.model";
import { paginate } from "../helpers/paginate";
import { InvoiceServices } from "../services/invoice.service";
import { formatTanggalPanjang } from "../helpers/date";
import { formatPhoneNumber } from "../helpers/helpers";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { ResponseBarangMasukWithDetailType } from "../models/barangMasuk.model";
import { IBarangMasukDetailType } from "../models/barangMasukDetail.model";
import {
  COMPANY_INFO,
  ROLE_INTERNAL_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { terbilang } from "../helpers/terbilang";
import { ResponseBarangKeluarWithDetailType } from "../models/barangKeluar.model";
import { IBarangKeluarDetailType } from "../models/barangKeluarDetail.model";
import { BarangKeluarServices } from "../services/barangKeluar.service";
import { generateInvoicePdf } from "../services/invoicePdf.service";
import invoiceKreditPdf from "../services/invoiceKreditPdf.service";
import { invoiceBarangMasukPdf } from "../services/invoiceBarangMasukPdf.service";
import invoiceKreditPaymentPdf from "../services/invoiceKreditPaymentPdf.service";
import invoiceBarangKeluarPdf from "../services/invoiceBarangKeluarPdf.service";
import { formatAngka, formatRupiah } from "../helpers/currency";
import { ResponseResult, ResponseStructure } from "../types/response.type";
import { AuthRequest } from "../types/request.type";

export class InvoiceControllers {
  // render invoice print
  static renderInvoicePrint(invoice: InvoiceDataType, res: Response): void {
    const pages = paginate<InvoiceItem>(invoice.items, 14, 7);
    const totalPages = pages.length;

    res.render("invoice", {
      diskonType: invoice.diskonType,
      company: invoice.company,
      meta: invoice.meta,
      customer: {
        ...invoice.customer,
        noWa: formatPhoneNumber(invoice.customer.noWa),
      },
      payment: invoice.payment,
      kasir: invoice.kasir,
      summary: invoice.summary,
      pages,
      totalPages,
      formatAngka,
    });
  }

  // render invoice kirim barang
  static renderInvoicePrintKirimBarang(
    invoice: InvoiceKirimDataType,
    res: Response,
  ): void {
    const pages = paginate<InvoiceKirimItem>(invoice.items, 13, 8);
    const totalPages = pages.length;

    res.render("invoice-kirim-barang", {
      company: invoice.company,
      meta: invoice.meta,
      customer: {
        ...invoice.customer,
        noWa: formatPhoneNumber(invoice.customer.noWa),
      },
      summary: invoice.summary,
      pages,
      totalPages,
      formatAngka,
    });
  }

  // render invoice kredit print
  static renderInvoicePrintKredit(
    invoice: InvoiceKreditDataType,
    res: Response,
  ): void {
    const pages = paginate<TempoScheduleItem>(invoice.items, 11, 6);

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
          "Jl. Ethanol, Tunggal Warga, Kec. Banjar Agung, Kab. Tulang Bawang, Lampung 34684",
        phone: "0821-8409-0302",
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
          "Jl. Ethanol, Tunggal Warga, Kec. Banjar Agung, Kab. Tulang Bawang, Lampung 34684",
        phone: "0821-8409-0302",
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
    role?: ROLE_INTERNAL_TYPE,
  ): void {
    const pages = paginate<
      Omit<IBarangMasukDetailType, "barangMasukId"> & {
        stokMinimum?: number;
      }
    >(invoice.detailBarangMasuks, 14, 8);

    const totalPages = pages.length;

    res.render("invoice-barang-masuk", {
      owner: role === ROLE_INTERNAL_TYPE.OWNER,
      meta: {
        kodeReferensi: invoice.kodeReferensi,
        tanggal: invoice.tanggalMasuk,
        author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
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
        totalBox: invoice.detailBarangMasuks.reduce(
          (total, item) => total + item.jumlahBox,
          0,
        ),
        totalNilai: invoice.totalNilai,
        terbilang: terbilang(invoice.totalNilai),
        keterangan: invoice.keterangan,
      },
      pages,
      totalPages,
      formatTanggalPanjang,
      formatAngka,
      formatRupiah,
    });
  }

  static renderInvoiceBarangKeluar(
    invoice: ResponseBarangKeluarWithDetailType,
    res: Response,
    role?: ROLE_INTERNAL_TYPE,
  ): void {
    const pages = paginate<
      Omit<IBarangKeluarDetailType, "barangKeluarId"> & {
        stokMinimum?: number;
      }
    >(invoice.detailBarangKeluars, 13, 6);

    const totalPages = pages.length;

    res.render("invoice-barang-keluar", {
      owner: role === ROLE_INTERNAL_TYPE.OWNER,
      meta: {
        kodeReferensi: invoice.kodeReferensi,
        tanggal: invoice.tanggalKeluar,
        author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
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
    res: Response<
      { message: string },
      {
        validatedParams: { id: number };
        validatedQuery: { diskonType?: DiskonType };
      }
    >,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // get diskon type from query
    const { diskonType = "RUPIAH" } = res.locals.validatedQuery;

    // service
    const invoice = await InvoiceServices.findInvoiceByTransactionId({
      transactionId: id,
      diskonType,
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrint(invoice, res);
  }

  // print invoice
  static async printInvoiceKirimBarang(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // service
    const invoice = await InvoiceServices.findInvoiceKirimByTransactionId({
      transactionId: id,
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrintKirimBarang(invoice, res);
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
    req: AuthRequest,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // get role
    const role = req?.data?.role;

    // service
    const invoice = await BarangMasukServices.findDetail(id);

    if (!invoice) {
      return ResponseResult.error(res, 404, "Data tidak ditemukan");
    }

    // result
    return InvoiceControllers.renderInvoiceBarangMasuk(invoice, res, role);
  }

  // print invoice barang keluar
  static async printInvoiceBarangKeluar(
    req: AuthRequest,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    // get id
    const { id } = res.locals.validatedParams;

    // get role
    const role = req?.data?.role;

    // service
    const invoice = await BarangKeluarServices.findDetail(id);

    if (!invoice) {
      return res.status(404).json({ message: "Data tidak ditemukan" });
    }

    InvoiceControllers.renderInvoiceBarangKeluar(invoice, res, role);
  }

  // PDF DOWNLOAD
  static downloadInvoicePdf = async (
    _req: Request,
    res: Response<
      { message: string },
      {
        validatedParams: { id: number };
        validatedQuery: { diskonType: DiskonType };
      }
    >,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;

      const { diskonType } = res.locals.validatedQuery;

      if (!Number.isInteger(id)) {
        res.status(400).json({
          message: "ID transaksi tidak valid",
        });
        return;
      }

      const invoice = await InvoiceServices.findInvoiceByTransactionId({
        transactionId: id,
        diskonType,
      });

      if (!invoice) {
        res.status(404).json({
          message: "Invoice tidak ditemukan",
        });
        return;
      }

      const pdfBuffer = await generateInvoicePdf({
        diskonType: invoice.diskonType,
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
    req: AuthRequest,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;

      // get role
      const role = req?.data?.role;

      // service
      const invoice = await BarangMasukServices.findDetail(id);

      if (!invoice) {
        res.status(404).json({
          message: "Invoice barang masuk tidak ditemukan",
        });

        return;
      }

      const pdfBuffer = await invoiceBarangMasukPdf({
        owner: role === ROLE_INTERNAL_TYPE.OWNER,
        company: {
          name: COMPANY_INFO.name,
          address: COMPANY_INFO.address,
          phone: COMPANY_INFO.phone,
        },

        meta: {
          kodeReferensi: invoice.kodeReferensi,
          tanggal: invoice.tanggalMasuk,
          author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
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
    req: AuthRequest,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;

      // get role
      const role = req?.data?.role;

      // service
      const invoice = await BarangKeluarServices.findDetail(id);

      if (!invoice) {
        res.status(404).json({
          message: "Invoice barang keluar tidak ditemukan",
        });

        return;
      }

      const pdfBuffer = await invoiceBarangKeluarPdf({
        owner: role === ROLE_INTERNAL_TYPE.OWNER,
        company: {
          name: COMPANY_INFO.name,
          address: COMPANY_INFO.address,
          phone: COMPANY_INFO.phone,
        },

        meta: {
          kodeReferensi: invoice.kodeReferensi,
          tanggal: formatTanggalPanjang(invoice.tanggalKeluar),
          author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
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
