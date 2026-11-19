import { Request, Response } from "express";
import {
  DiskonType,
  IInvoiceDataType,
  IInvoiceItemType,
  IInvoiceKirimDataType,
  IInvoiceKirimItemType,
  IInvoiceKreditDataType,
  IInvoiceTempoPaymentDataType,
  IPaymentDataType,
  ITempoScheduleItemType,
} from "../models/invoice.model";
import { paginate } from "../helpers/paginate";
import { InvoiceServices } from "../services/invoice.service";
import { formatTanggalPanjang } from "../helpers/date";
import { formatPhoneNumber } from "../helpers/helpers";
import { BarangMasukServices } from "../services/barangMasuk.service";
import { ResponseBarangMasukForInvoiceType } from "../models/barangMasuk.model";
import { IBarangMasukDetailType } from "../models/barangMasukDetail.model";
import {
  COMPANY_INFO,
  ROLE_INTERNAL_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { terbilang } from "../helpers/terbilang";
import { ResponseBarangKeluarWithDaftarProdukType } from "../models/barangKeluar.model";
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
  // RENDER INVOICE TRANSAKSI
  static renderInvoicePrint(invoice: IInvoiceDataType, res: Response): void {
    const pages = paginate<IInvoiceItemType>(invoice.items, 14, 7);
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

  // RENDER INVOICE PENGIRIMAN BARANG
  static renderInvoicePrintKirimBarang(
    invoice: IInvoiceKirimDataType,
    res: Response,
  ): void {
    const pages = paginate<IInvoiceKirimItemType>(invoice.items, 13, 8);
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

  // RENDER INVOICE KREDIT
  static renderInvoicePrintKredit(
    invoice: IInvoiceKreditDataType,
    res: Response,
  ): void {
    const pages = paginate<ITempoScheduleItemType>(invoice.items, 11, 6);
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
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
        phone: COMPANY_INFO.phone,
      },
      pages,
      totalPages,
      formatRupiah,
    });
  }

  // RENDER INVOICE PEMBAYARAN KREDIT
  static renderInvoicePrintKreditPayment(
    invoice: IInvoiceTempoPaymentDataType,
    res: Response,
  ): void {
    const pages = paginate<IPaymentDataType>(invoice.payments, 12, 6);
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
        name: COMPANY_INFO.name,
        address: COMPANY_INFO.address,
        phone: COMPANY_INFO.phone,
      },
      pages,
      totalPages,
      formatRupiah,
    });
  }

  // RENDER INVOICE BARANG MASUK
  static renderInvoiceBarangMasuk(
    invoice: ResponseBarangMasukForInvoiceType,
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

  // RENDER INVOICE BARANG KELUAR
  static renderInvoiceBarangKeluar(
    invoice: ResponseBarangKeluarWithDaftarProdukType,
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

  // CETAK INVOICE TRANSAKSI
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
    const { id } = res.locals.validatedParams;
    const { diskonType = "RUPIAH" } = res.locals.validatedQuery;

    const invoice = await InvoiceServices.findInvoiceByTransactionId({
      transactionId: id,
      diskonType,
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrint(invoice, res);
  }

  // CETAK INVOICE PENGIRIMAN BARANG
  static async printInvoiceKirimBarang(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    const { id } = res.locals.validatedParams;

    const invoice = await InvoiceServices.findInvoiceKirimByTransactionId({
      transactionId: id,
    });

    if (!invoice) {
      return res.status(404).json({ message: "Invoice tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrintKirimBarang(invoice, res);
  }

  // CETAK INVOICE KREDIT
  static async printInvoiceKredit(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    const { id } = res.locals.validatedParams;

    const invoice = await InvoiceServices.findTempoScheduleByTransactionId({
      transactionId: id,
    });

    if (!invoice) {
      return res
        .status(404)
        .json({ message: "Invoice kredit tidak ditemukan" });
    }

    InvoiceControllers.renderInvoicePrintKredit(invoice, res);
  }

  // CETAK INVOICE PEMBAYARAN KREDIT
  static async printInvoiceKreditPayment(
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    const { id: installmentId } = res.locals.validatedParams;

    const invoice = await InvoiceServices.findInvoiceTempoPayment({
      installmentId,
    });

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice pembayaran kredit tidak ditemukan",
      });
    }

    InvoiceControllers.renderInvoicePrintKreditPayment(invoice, res);
  }

  // CETAK INVOICE BARANG MASUK
  static async printInvoiceBarangMasuk(
    req: AuthRequest,
    res: Response<ResponseStructure<null>, { validatedParams: { id: number } }>,
  ) {
    const { id } = res.locals.validatedParams;
    const role = req.data?.role;

    const invoice = await BarangMasukServices.findDetailWithDaftarBarang(id);

    if (!invoice) {
      return ResponseResult.error(
        res,
        404,
        "Data barang masuk tidak ditemukan",
      );
    }

    return InvoiceControllers.renderInvoiceBarangMasuk(invoice, res, role);
  }

  // CETAK INVOICE BARANG KELUAR
  static async printInvoiceBarangKeluar(
    req: AuthRequest,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ) {
    const { id } = res.locals.validatedParams;
    const role = req.data?.role;

    const invoice = await BarangKeluarServices.findWithDaftarBarang(id);

    if (!invoice) {
      return res.status(404).json({
        message: "Data barang keluar tidak ditemukan",
      });
    }

    InvoiceControllers.renderInvoiceBarangKeluar(invoice, res, role);
  }

  // UNDUH PDF INVOICE TRANSAKSI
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
      console.error("Gagal mengunduh PDF invoice:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice",
      });
    }
  };

  // UNDUH PDF INVOICE KREDIT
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
      console.error("Gagal mengunduh PDF invoice kredit:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice kredit",
      });
    }
  };

  // UNDUH PDF INVOICE BARANG MASUK
  static downloadInvoiceBarangMasukPdf = async (
    req: AuthRequest,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;
      const role = req.data?.role;

      const invoice = await BarangMasukServices.findDetailWithDaftarBarang(id);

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
      console.error("Gagal mengunduh PDF invoice barang masuk:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice barang masuk",
      });
    }
  };

  // UNDUH PDF INVOICE BARANG KELUAR
  static downloadInvoiceBarangKeluarPdf = async (
    req: AuthRequest,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const id = res.locals.validatedParams.id;
      const role = req.data?.role;

      const invoice = await BarangKeluarServices.findWithDaftarBarang(id);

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
        `attachment; filename="invoice-barang-keluar-${invoice.kodeReferensi}.pdf"`,
      );
      res.setHeader("Content-Length", pdfBuffer.length);
      res.end(pdfBuffer);
    } catch (error) {
      console.error("Gagal mengunduh PDF invoice barang keluar:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice barang keluar",
      });
    }
  };

  // UNDUH PDF INVOICE PEMBAYARAN KREDIT
  static downloadInvoiceKreditPaymentPdf = async (
    _req: Request,
    res: Response<{ message: string }, { validatedParams: { id: number } }>,
  ): Promise<void> => {
    try {
      const { id: installmentId } = res.locals.validatedParams;

      const invoice = await InvoiceServices.findInvoiceTempoPayment({
        installmentId,
      });

      if (!invoice) {
        res.status(404).json({
          message: "Invoice pembayaran kredit tidak ditemukan",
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
        `attachment; filename="invoice-pembayaran-kredit-${invoice.customer.nama}.pdf"`,
      );
      res.setHeader("Content-Length", pdfBuffer.length);
      res.end(pdfBuffer);
    } catch (error) {
      console.error("Gagal mengunduh PDF invoice pembayaran kredit:", error);

      res.status(500).json({
        message: "Gagal membuat PDF invoice pembayaran kredit",
      });
    }
  };
}
