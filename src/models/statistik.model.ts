import { PAYMENT_METHOD_TYPE } from "../types/constant.types";

// response riwayat transaksi
export interface ResponseStatistikType {
  totalTransaksi: number;
  totalOmzet: number;
  totalRataRataTransaksi: number;
  totalModal: number;
  totalLaba: number;
  totalPiutang: number;
  totalProdukTerjual: number;
  totalItemTerjual: number;
  totalKerugian: number;
  totalBarangRusak: number;
  totalBarangHilang: number;
}

export interface ResponseRingkasanStatistikType {
  totalTransaksi: number;
  totalOmzet: number;
  totalRataRataTransaksi: number;
  totalModal: number;
  totalLaba: number;
  totalPiutangTempo?: number;
  totalProdukTerjual: number;
  totalItemTerjual: number;
  totalTransaksiBooking: number;
  totalNilaiBooking: number;
  totalBookingTerbayar: number;
  totalBookingBelumTerbayar: number;
  totalUangDiterima: number;
  totalUangKembalian: number;
  totalKasMasuk: number;
  totalPiutangKasMasuk: number;
}

// response statistik with persentase
export interface ResponseStatistikWithPersentaseType {
  totalTransaksi: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalOmzet: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalRataRataTransaksi: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalModal: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalLaba: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalPiutang: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalProdukTerjual: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalItemTerjual: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalKerugian: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalBarangRusak: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
  totalBarangHilang: {
    total: number;
    persentase: number;
    trend: "up" | "down" | "same";
  };
}

export interface ResponseChartType {
  date: string;
  value: number;
}

export const PAYMENT_METHODS = [
  PAYMENT_METHOD_TYPE.CASH,
  PAYMENT_METHOD_TYPE.TRANSFER,
  PAYMENT_METHOD_TYPE.QRIS,
  PAYMENT_METHOD_TYPE.TEMPO,
];

// response chart metode pembayaran
export interface ResponseChartMetodePembayaranType {
  label: PAYMENT_METHOD_TYPE;
  value: number;
  persentase: number;
}

export interface ResponseStatistikTopPelangganType {
  id: number;
  nama: string;
  totalTransaksi: number;
  totalBelanja: number;
}

// statistik top produk
export interface ResponseStatistikTopProdukType {
  id: number;
  nama: string;
  kode: string;
  totalTerjual: number;
  totalOmzet: number;
  value: number;
}
