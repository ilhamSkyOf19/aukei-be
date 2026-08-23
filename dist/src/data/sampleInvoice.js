"use strict";
// // Identitas brand. Nomor telepon & alamat masih DUMMY sesuai permintaan,
// import { CompanyInfo, InvoiceData, InvoiceItem } from "../models/invoice.model";
// import { PAYMENT_METHOD_TYPE } from "../types/constant.types";
// // silakan diganti dengan data asli sebelum dipakai produksi.
// export const AUKEI_COMPANY: CompanyInfo = {
//   name: "AUKEI",
//   address:
//     "Jl. Contoh Alamat No. 123, Kel. Dummy, Kec. Contoh, Kota Dummy 12345",
//   phone: "0812-0000-0000",
// };
// // Contoh 1: identik dengan gambar referensi (1 item, pembayaran CASH pas).
// export const sampleInvoiceSingleItem: InvoiceData = {
//   company: AUKEI_COMPANY,
//   meta: {
//     noTransaksi: "E60F26050100005231",
//     tglPenjualan: "01 Mei 2026",
//     tglJatuhTempo: "-",
//     jenisTransaksi: "CASH",
//   },
//   customer: {
//     kepadaYth: "BP JUMADI",
//     sales: "kasir",
//   },
//   items: [
//     {
//       no: 1,
//       kodeBarang: "JVW002",
//       namaBarang: "SG 85/4M",
//       qty: 150,
//       harga: 45000,
//       diskon: 0,
//     },
//   ],
//   payment: {
//     method: PAYMENT_METHOD_TYPE.CASH,
//     dibayar: 6750000, // pas, tidak ada kembalian
//   },
// };
// // Contoh 2: banyak item untuk mendemonstrasikan pagination lintas halaman,
// // sekaligus pembayaran tunai dengan kembalian, agar keduanya bisa dites.
// function buatItemDummy(jumlah: number): InvoiceItem[] {
//   const items: InvoiceItem[] = [];
//   for (let i = 1; i <= jumlah; i++) {
//     items.push({
//       no: i,
//       kodeBarang: `BRG-${String(i).padStart(4, "0")}`,
//       namaBarang: `Barang Contoh ${i}`,
//       qty: 10 + (i % 5),
//       harga: 25000 + i * 500,
//       diskon: i % 7 === 0 ? 5000 : 0,
//     });
//   }
//   return items;
// }
// export const sampleInvoiceMultiPage: InvoiceData = {
//   company: AUKEI_COMPANY,
//   meta: {
//     noTransaksi: "E60F26050100005232",
//     tglPenjualan: "02 Mei 2026",
//     tglJatuhTempo: "-",
//     jenisTransaksi: "CASH",
//   },
//   customer: {
//     kepadaYth: "IBU SARTIKA",
//     sales: "kasir",
//   },
//   items: buatItemDummy(33),
//   payment: {
//     method: PAYMENT_METHOD_TYPE.CASH,
//     dibayar: 20_000_000,
//   },
// };
// // Contoh 3: pembayaran QRIS (tanpa kembalian, tapi tetap tampilkan peringatan).
// export const sampleInvoiceQris: InvoiceData = {
//   company: AUKEI_COMPANY,
//   meta: {
//     noTransaksi: "E60F26050100005233",
//     tglPenjualan: "03 Mei 2026",
//     tglJatuhTempo: "-",
//     jenisTransaksi: "QRIS",
//   },
//   customer: {
//     kepadaYth: "SDR. BUDI",
//     sales: "kasir",
//   },
//   items: [
//     {
//       no: 1,
//       kodeBarang: "JVW002",
//       namaBarang: "SG 85/4M",
//       qty: 150,
//       harga: 45000,
//       diskon: 0,
//     },
//     {
//       no: 2,
//       kodeBarang: "JVW002",
//       namaBarang: "SG 85/4M",
//       qty: 150,
//       harga: 45000,
//       diskon: 0,
//     },
//   ],
//   payment: {
//     method: PAYMENT_METHOD_TYPE.QRIS,
//     referensi: "QRIS-TRX-000921",
//   },
// };
