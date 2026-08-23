"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceControllers = void 0;
const paginate_1 = require("../helpers/paginate");
const invoice_service_1 = require("../services/invoice.service");
const helpers_1 = require("../helpers/helpers");
const barangMasuk_service_1 = require("../services/barangMasuk.service");
const constant_types_1 = require("../types/constant.types");
const terbilang_1 = require("../helpers/terbilang");
const barangKeluar_service_1 = require("../services/barangKeluar.service");
const invoicePdf_service_1 = require("../services/invoicePdf.service");
const invoiceKreditPdf_service_1 = __importDefault(require("../services/invoiceKreditPdf.service"));
const invoiceBarangMasukPdf_service_1 = require("../services/invoiceBarangMasukPdf.service");
const invoiceKreditPaymentPdf_service_1 = __importDefault(require("../services/invoiceKreditPaymentPdf.service"));
const invoiceBarangKeluarPdf_service_1 = __importDefault(require("../services/invoiceBarangKeluarPdf.service"));
const currency_1 = require("../helpers/currency");
const response_type_1 = require("../types/response.type");
class InvoiceControllers {
    // render invoice print
    static renderInvoicePrint(invoice, res) {
        const pages = (0, paginate_1.paginate)(invoice.items, 12, 6);
        const totalPages = pages.length;
        res.render("invoice", {
            company: invoice.company,
            meta: invoice.meta,
            customer: {
                ...invoice.customer,
                noWa: (0, helpers_1.formatPhoneNumber)(invoice.customer.noWa),
            },
            payment: invoice.payment,
            kasir: invoice.kasir,
            summary: invoice.summary,
            pages,
            totalPages,
            formatAngka: currency_1.formatAngka,
        });
    }
    // render invoice kredit print
    static renderInvoicePrintKredit(invoice, res) {
        const pages = (0, paginate_1.paginateKredit)(invoice.items, 10);
        const totalPages = pages.length;
        res.render("invoice-kredit", {
            meta: invoice.meta,
            customer: {
                ...invoice.customer,
                noWa: (0, helpers_1.formatPhoneNumber)(invoice.customer.noWa),
            },
            kasir: invoice.kasir,
            installments: invoice.items,
            company: {
                name: "AUKEI",
                address: "Jl. Contoh Alamat No. 123, Kel. Dummy, Kec. Contoh, Kota Dummy 12345",
                phone: "0812-0000-0000",
            },
            pages,
            totalPages,
            formatRupiah: currency_1.formatRupiah,
        });
    }
    // render invoice kredit payment print
    static renderInvoicePrintKreditPayment(invoice, res) {
        const pages = (0, paginate_1.paginate)(invoice.payments, 12, 6);
        const totalPages = pages.length;
        res.render("invoice-payment", {
            meta: invoice.meta,
            customer: {
                ...invoice.customer,
                noWa: (0, helpers_1.formatPhoneNumber)(invoice.customer.noWa),
            },
            kasir: invoice.kasir,
            installment: {
                ...invoice.installment,
                status: invoice.installment.status === "LUNAS" ? "LUNAS" : "BELUM LUNAS",
            },
            payments: invoice.payments,
            company: {
                name: "AUKEI",
                address: "Jl. Contoh Alamat No. 123, Kel. Dummy, Kec. Contoh, Kota Dummy 12345",
                phone: "0812-0000-0000",
            },
            pages,
            totalPages,
            formatRupiah: currency_1.formatRupiah,
        });
    }
    // render invoice barang masuk
    static renderInvoiceBarangMasuk(invoice, res) {
        const pages = (0, paginate_1.paginate)(invoice.detailBarangMasuks, 12, 5);
        const totalPages = pages.length;
        res.render("invoice-barang-masuk", {
            meta: {
                kodeReferensi: invoice.kodeReferensi,
                tanggal: invoice.tanggalMasuk,
                author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
            },
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            items: invoice.detailBarangMasuks,
            sumary: {
                totalItem: invoice.detailBarangMasuks.reduce((total, item) => total + item.jumlahStok, 0),
                totalNilai: invoice.totalNilai,
                terbilang: (0, terbilang_1.terbilang)(invoice.totalNilai),
                keterangan: invoice.keterangan,
            },
            pages,
            totalPages,
            formatTanggalPanjang: helpers_1.formatTanggalPanjang,
            formatAngka: currency_1.formatAngka,
            formatRupiah: currency_1.formatRupiah,
        });
    }
    static renderInvoiceBarangKeluar(invoice, res) {
        const pages = (0, paginate_1.paginate)(invoice.detailBarangKeluars, 12, 5);
        const totalPages = pages.length;
        res.render("invoice-barang-keluar", {
            meta: {
                kodeReferensi: invoice.kodeReferensi,
                tanggal: invoice.tanggalKeluar,
                author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
                jenisKeluar: invoice.jenisKeluar.nama,
            },
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            items: invoice.detailBarangKeluars,
            sumary: {
                totalItem: invoice.detailBarangKeluars.reduce((total, item) => total + item.jumlahStok, 0),
                totalNilai: invoice.totalNilai,
                terbilang: (0, terbilang_1.terbilang)(invoice.totalNilai),
                keterangan: invoice.keterangan,
            },
            pages,
            totalPages,
            formatRupiah: currency_1.formatRupiah,
            formatTanggalPanjang: helpers_1.formatTanggalPanjang,
            formatAngka: currency_1.formatAngka,
        });
    }
    // print invoice
    static async print(_req, res) {
        // get id
        const { id } = res.locals.validatedParams;
        // service
        const invoice = await invoice_service_1.InvoiceServices.findInvoiceByTransactionId({
            transactionId: id,
        });
        if (!invoice) {
            return res.status(404).json({ message: "Invoice tidak ditemukan" });
        }
        _a.renderInvoicePrint(invoice, res);
    }
    // print kredit
    static async printInvoiceKredit(_req, res) {
        // get id
        const { id } = res.locals.validatedParams;
        // service
        const invoice = await invoice_service_1.InvoiceServices.findTempoScheduleByTransactionId({
            transactionId: id,
        });
        if (!invoice) {
            return res.status(404).json({ message: "Invoice tidak ditemukan" });
        }
        _a.renderInvoicePrintKredit(invoice, res);
    }
    // print kredit payment
    static async printInvoiceKreditPayment(_req, res) {
        // get id
        const { id: installmentId } = res.locals.validatedParams;
        // service
        const invoice = await invoice_service_1.InvoiceServices.findInvoiceTempoPayment({
            installmentId,
        });
        if (!invoice) {
            return res.status(404).json({ message: "Invoice tidak ditemukan" });
        }
        _a.renderInvoicePrintKreditPayment(invoice, res);
    }
    // print invoice barang masuk
    static async printInvoiceBarangMasuk(_req, res) {
        // get id
        const { id } = res.locals.validatedParams;
        // service
        const invoice = await barangMasuk_service_1.BarangMasukServices.findDetail(id);
        if (!invoice) {
            return response_type_1.ResponseResult.error(res, 404, "Data tidak ditemukan");
        }
        // result
        return _a.renderInvoiceBarangMasuk(invoice, res);
    }
    // print invoice barang keluar
    static async printInvoiceBarangKeluar(_req, res) {
        // get id
        const { id } = res.locals.validatedParams;
        // service
        const invoice = await barangKeluar_service_1.BarangKeluarServices.findDetail(id);
        if (!invoice) {
            return res.status(404).json({ message: "Data tidak ditemukan" });
        }
        _a.renderInvoiceBarangKeluar(invoice, res);
    }
}
exports.InvoiceControllers = InvoiceControllers;
_a = InvoiceControllers;
// PDF DOWNLOAD
InvoiceControllers.downloadInvoicePdf = async (_req, res) => {
    try {
        const id = res.locals.validatedParams.id;
        if (!Number.isInteger(id)) {
            res.status(400).json({
                message: "ID transaksi tidak valid",
            });
            return;
        }
        const invoice = await invoice_service_1.InvoiceServices.findInvoiceByTransactionId({
            transactionId: id,
        });
        if (!invoice) {
            res.status(404).json({
                message: "Invoice tidak ditemukan",
            });
            return;
        }
        const pdfBuffer = await (0, invoicePdf_service_1.generateInvoicePdf)({
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            payment: invoice.payment,
            meta: {
                jenisTransaksi: invoice.meta.jenisTransaksi === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED
                    ? invoice.payment.method === "TEMPO"
                        ? "TEMPO"
                        : "COMPLETED"
                    : "BOOKING",
                noTransaksi: invoice.meta.noTransaksi,
                tglPenjualan: invoice.meta.tglPenjualan,
            },
            customer: {
                ...invoice.customer,
                noWa: (0, helpers_1.formatPhoneNumber)(invoice.customer.noWa),
            },
            kasir: invoice.kasir,
            items: invoice.items,
            summary: invoice.summary,
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="invoice-${invoice.meta.noTransaksi}.pdf"`);
        res.setHeader("Content-Length", pdfBuffer.length);
        res.end(pdfBuffer);
    }
    catch (error) {
        console.error("Error download invoice PDF:", error);
        res.status(500).json({
            message: "Gagal membuat PDF invoice",
        });
    }
};
// download invoice kredit
InvoiceControllers.downloadInvoiceKreditPdf = async (_req, res) => {
    try {
        const id = res.locals.validatedParams.id;
        const invoice = await invoice_service_1.InvoiceServices.findTempoScheduleByTransactionId({
            transactionId: id,
        });
        if (!invoice) {
            res.status(404).json({
                message: "Invoice kredit tidak ditemukan",
            });
            return;
        }
        const pdfBuffer = await (0, invoiceKreditPdf_service_1.default)({
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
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
                noWa: (0, helpers_1.formatPhoneNumber)(invoice.customer.noWa),
            },
            kasir: {
                nama: invoice.kasir.nama,
            },
            installments: invoice.items,
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="invoice-kredit-${invoice.meta.noTransaksi}.pdf"`);
        res.setHeader("Content-Length", pdfBuffer.length);
        res.end(pdfBuffer);
    }
    catch (error) {
        console.error("Error download invoice kredit PDF:", error);
        res.status(500).json({
            message: "Gagal membuat PDF invoice kredit",
        });
    }
};
// download invoice barang masuk
InvoiceControllers.downloadInvoiceBarangMasukPdf = async (_req, res) => {
    try {
        const id = res.locals.validatedParams.id;
        // service
        const invoice = await barangMasuk_service_1.BarangMasukServices.findDetail(id);
        if (!invoice) {
            res.status(404).json({
                message: "Invoice barang masuk tidak ditemukan",
            });
            return;
        }
        const pdfBuffer = await (0, invoiceBarangMasukPdf_service_1.invoiceBarangMasukPdf)({
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            meta: {
                kodeReferensi: invoice.kodeReferensi,
                tanggal: invoice.tanggalMasuk,
                author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
            },
            items: invoice.detailBarangMasuks,
            sumary: {
                totalItem: invoice.detailBarangMasuks.reduce((total, item) => total + item.jumlahStok, 0),
                totalNilai: invoice.totalNilai,
                terbilang: (0, terbilang_1.terbilang)(invoice.totalNilai),
                keterangan: invoice.keterangan,
            },
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="invoice-barang-masuk-${invoice.kodeReferensi}.pdf"`);
        res.setHeader("Content-Length", pdfBuffer.length);
        res.end(pdfBuffer);
    }
    catch (error) {
        console.error("Error download invoice barang masuk PDF:", error);
        res.status(500).json({
            message: "Gagal membuat PDF invoice barang masuk",
        });
    }
};
// download invoice barang keluar
InvoiceControllers.downloadInvoiceBarangKeluarPdf = async (_req, res) => {
    try {
        const id = res.locals.validatedParams.id;
        // service
        const invoice = await barangKeluar_service_1.BarangKeluarServices.findDetail(id);
        if (!invoice) {
            res.status(404).json({
                message: "Invoice barang keluar tidak ditemukan",
            });
            return;
        }
        const pdfBuffer = await (0, invoiceBarangKeluarPdf_service_1.default)({
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            meta: {
                kodeReferensi: invoice.kodeReferensi,
                tanggal: (0, helpers_1.formatTanggalPanjang)(invoice.tanggalKeluar),
                author: invoice.author?.nama ?? invoice.ownerAuthor?.nama,
                jenisKeluar: invoice.jenisKeluar.nama,
            },
            items: invoice.detailBarangKeluars,
            summary: {
                totalItem: invoice.detailBarangKeluars.reduce((total, item) => total + item.jumlahStok, 0),
                totalNilai: invoice.totalNilai,
                terbilang: (0, terbilang_1.terbilang)(invoice.totalNilai),
                keterangan: invoice.keterangan,
            },
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="invoice-barang-masuk-${invoice.kodeReferensi}.pdf"`);
        res.setHeader("Content-Length", pdfBuffer.length);
        res.end(pdfBuffer);
    }
    catch (error) {
        console.error("Error download invoice barang masuk PDF:", error);
        res.status(500).json({
            message: "Gagal membuat PDF invoice barang masuk",
        });
    }
};
// download invoice payment
InvoiceControllers.downloadInvoiceKreditPaymentPdf = async (_req, res) => {
    try {
        const { id: installmentId } = res.locals.validatedParams;
        // service
        const invoice = await invoice_service_1.InvoiceServices.findInvoiceTempoPayment({
            installmentId,
        });
        if (!invoice) {
            res.status(404).json({
                message: "Invoice kredit payment tidak ditemukan",
            });
            return;
        }
        const pdfBuffer = await (0, invoiceKreditPaymentPdf_service_1.default)({
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            meta: invoice.meta,
            items: invoice.payments,
            customer: {
                ...invoice.customer,
                noWa: (0, helpers_1.formatPhoneNumber)(invoice.customer.noWa),
            },
            installment: invoice.installment,
            kasir: invoice.kasir,
        });
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="invoice-kredit-payment-${invoice.customer.nama}.pdf"`);
        res.setHeader("Content-Length", pdfBuffer.length);
        res.end(pdfBuffer);
    }
    catch (error) {
        console.error("Error download invoice kredit payment PDF:", error);
        res.status(500).json({
            message: "Gagal membuat PDF invoice kredit payment",
        });
    }
};
