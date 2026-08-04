import { Request, Response } from "express";
import PDFDocument from "pdfkit";
import { InvoiceDataType } from "../models/invoice.model";
import { paginate } from "../helpers/paginate";
import { formatAngka } from "../helpers/currency";
import { InvoiceServices } from "../services/invoice.service";

const MAX_ROWS_PER_PAGE = 12;
const MAX_ROWS_LAST_PAGE = 6;

export class InvoiceControllers {
  // render invoice print
  static renderInvoicePrint(invoice: InvoiceDataType, res: Response): void {
    const pages = paginate(
      invoice.items,
      MAX_ROWS_PER_PAGE,
      MAX_ROWS_LAST_PAGE,
    );
    const totalPages = pages.length;

    res.render("invoice", {
      company: invoice.company,
      meta: invoice.meta,
      customer: invoice.customer,
      payment: invoice.payment,
      kasir: invoice.kasir,
      summary: invoice.summary,
      pages, // array of array item, satu entri = satu halaman cetak
      totalPages,
      formatAngka, // dikirim sebagai local function, hindari require() di dalam template EJS
    });
  }

  // print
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
}
