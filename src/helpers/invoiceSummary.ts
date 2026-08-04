// import { InvoiceData, PaymentInfo } from "../models/invoice.model";
// import { PAYMENT_METHOD_TYPE } from "../types/constant.types";
// import { terbilang } from "./terbilang";

// /**
//  * Hasil kalkulasi/summary yang siap dipakai langsung oleh view (EJS),
//  * supaya template tidak perlu melakukan logika bisnis apa pun -
//  * template hanya bertugas menampilkan data (separation of concerns).
//  */
// export interface InvoiceSummary {
//   totalQty: number;
//   grandTotal: number;
//   terbilangText: string;
//   // Apakah peringatan "barang tidak dapat dikembalikan" perlu ditampilkan.
//   // Sesuai permintaan: hanya untuk metode CASH, TUNAI, dan QRIS.
//   showWarning: boolean;
//   // Apakah baris "Dibayar" & "Kembalian" perlu ditampilkan.
//   // Hanya relevan untuk pembayaran tunai (CASH/TUNAI), karena QRIS/TRANSFER
//   // pasti pas (tidak ada kembalian fisik).
//   showCashDetail: boolean;
//   kembalian: number;
// }

// const METODE_PEMICU_PERINGATAN: PaymentInfo["method"][] = [
//   PAYMENT_METHOD_TYPE.CASH,
//   PAYMENT_METHOD_TYPE.TRANSFER,
//   PAYMENT_METHOD_TYPE.QRIS,
// ];
// const METODE_TUNAI: PaymentInfo["method"][] = [PAYMENT_METHOD_TYPE.CASH];

// export function buildInvoiceSummary(invoice: InvoiceData): InvoiceSummary {
//   const totalQty = invoice.items.reduce((sum, item) => sum + item.qty, 0);
//   const grandTotal = invoice.items.reduce(
//     (sum, item) => sum + item.qty * item.harga - item.diskon,
//     0,
//   );

//   const isTunai = METODE_TUNAI.includes(invoice.payment.method);
//   const dibayar = invoice.payment.dibayar ?? 0;
//   const kembalian = isTunai ? Math.max(0, dibayar - grandTotal) : 0;

//   return {
//     totalQty,
//     grandTotal,
//     terbilangText: terbilang(grandTotal),
//     showWarning: METODE_PEMICU_PERINGATAN.includes(invoice.payment.method),
//     showCashDetail: isTunai,
//     kembalian,
//   };
// }
