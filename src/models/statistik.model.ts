import { MetaType, PAYMENT_METHOD_TYPE } from "../types/constant.types";

// response riwayat transaksi
export interface ResponseStatistikType {
  // ===========================
  // KEUANGAN (REALISASI)
  // ===========================

  /** Seluruh uang yang benar-benar diterima */
  totalKasMasuk: number;

  /** Jumlah transaksi yang sudah selesai */
  totalTransaksiSelesai: number;

  /** Omzet dari transaksi selesai */
  totalOmzetSelesai: number;

  /** Nilai rata-rata transaksi selesai */
  rataRataTransaksiSelesai: number;

  /** Total biaya modal transaksi selesai */
  totalModalSelesai: number;

  /** Total laba transaksi selesai */
  totalLabaSelesai: number;

  /** Total piutang yang belum lunas */
  totalPiutang: number;

  // ===========================
  // PENJUALAN
  // ===========================

  /** Jumlah produk unik yang berhasil terjual */
  totalProdukTerjual: number;

  /** Total item yang berhasil terjual */
  totalItemTerjual: number;

  // ===========================
  // BOOKING
  // ===========================

  /** Jumlah transaksi booking yang masih aktif */
  totalBookingAktif: number;

  /** Potensi omzet seluruh booking */
  totalPotensiOmzetBooking: number;

  /** Total DP yang sudah diterima dari booking */
  totalDpBooking: number;

  /** Total sisa tagihan booking */
  totalSisaTagihanBooking: number;

  /** Jumlah produk unik pada booking */
  totalProdukBooking: number;

  /** Total item pada booking */
  totalItemBooking: number;

  // ===========================
  // INVENTORI
  // ===========================

  /** Total kerugian akibat barang rusak / hilang */
  totalKerugian: number;

  totalBarangRusak: number;

  totalBarangHilang: number;

  // ===========================
  // REFUND
  // ===========================
  totalRefund: number;

  totalItemDiretur: number;

  totalOngkir: number;

  totalDiskon: number;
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
export interface StatistikTrendType {
  total: number;
  persentase: number;
  trend: "up" | "down" | "same";
}

export interface ResponseStatistikWithPersentaseType {
  // ===========================
  // KEUANGAN (REALISASI)
  // ===========================

  /** Seluruh uang yang benar-benar diterima */
  totalKasMasuk: StatistikTrendType;

  /** Jumlah transaksi yang sudah selesai */
  totalTransaksiSelesai: StatistikTrendType;

  // ongkir
  totalOngkir: StatistikTrendType;

  /** Omzet dari transaksi selesai */
  totalOmzetSelesai: StatistikTrendType;

  /** Nilai rata-rata transaksi selesai */
  rataRataTransaksiSelesai: StatistikTrendType;

  /** Total biaya modal transaksi selesai */
  totalModalSelesai: StatistikTrendType;

  /** Total laba transaksi selesai */
  totalLabaSelesai: StatistikTrendType;

  /** Total piutang yang belum lunas */
  totalPiutang: StatistikTrendType;

  // ===========================
  // PENJUALAN
  // ===========================

  /** Jumlah produk unik yang berhasil terjual */
  totalProdukTerjual: StatistikTrendType;

  /** Total item yang berhasil terjual */
  totalItemTerjual: StatistikTrendType;

  // ===========================
  // BOOKING
  // ===========================

  /** Jumlah transaksi booking yang masih aktif */
  totalBookingAktif: StatistikTrendType;

  /** Potensi omzet seluruh booking */
  totalPotensiOmzetBooking: StatistikTrendType;

  /** Total DP yang sudah diterima */
  totalDpBooking: StatistikTrendType;

  /** Total sisa tagihan booking */
  totalSisaTagihanBooking: StatistikTrendType;

  /** Jumlah produk unik pada booking */
  totalProdukBooking: StatistikTrendType;

  /** Total item pada booking */
  totalItemBooking: StatistikTrendType;

  // ===========================
  // INVENTORI
  // ===========================

  /** Total kerugian */
  totalKerugian: StatistikTrendType;

  /** Total barang rusak */
  totalBarangRusak: StatistikTrendType;

  /** Total barang hilang */
  totalBarangHilang: StatistikTrendType;

  totalRefund: StatistikTrendType;

  totalDiskon: StatistikTrendType;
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
export interface ResponseStatistikTopProdukWithMetaType {
  data: {
    id: number;
    nama: string;
    kode: string;
    totalTerjual: number;
    totalOmzet: number;
    value: number;
    img: string;
    kategori: string;
    rankOmzet: number | null;
    rankQty: number | null;
    rankKategori: number | null;
  }[];
  meta: MetaType;
}

export interface ResponseStatistikTopPelangganWithMetaType {
  data: {
    id: number;
    nama: string;
    noWa: string;
    isActive: boolean;
    totalTransaksi: number;
    totalNilaiTransaksi: number;
    rankTransaksi: number | null;
    rankNilaiTransaksi: number | null;
  }[];
  meta: MetaType;
}

// statistik kebutuha barang
export interface ResponseStatistikKebutuhanBarangBookingType {
  totalProdukBooking: number;
  totalItemBooking: number;
  totalProdukPerluRestock: number;
  totalKebutuhanStok: number;
}

// statistik pantauan stok
export interface ResponseStatistikPantauanStokType {
  produkRestock: number;
  totalItemRestock: number;
}

export type ReturnStatistik = {
  totalRefund: number;
  totalItemReturn: number;

  details: Map<number, number>;
};

export type ResponseStatistikKategoriStokType = {
  kategoriId: number;
  namaKategori: string;
  totalProduk: number;
  totalStok: number;
  totalEstimasiOmzet: number;
  totalEstimasiModal: number;
};

export type ResponseStatistikStokModalType = {
  totalStok: number;
  totalModal: number;
  totalEstimasiOmzet: number;

  kategori: ResponseStatistikKategoriStokType[];
};

export type ResponseStatistikStokDetailProdukType = {
  id: number;
  nama: string;
  kode: string | null;
  img: string;

  hargaModalRataRata: number;
  hargaJual: number;

  totalStok: number;
  totalModal: number;
  totalOmzet: number;
  totalLaba: number;
};

export type ResponseStatistikStokDetailKategoriType = {
  totalStok: number;
  totalModal: number;
  totalEstimasiOmzet: number;

  produk: ResponseStatistikStokDetailProdukType[];
};

export type ResponseLaporanProdukDetailByKategoriType = {
  kategoriId: number;
  namaKategori: string;
  totalProdukTerjual: number;
  totalQtyTerjual: number;
  totalOmzet: number;
  totalLaba: number;
};

export type ResponseLaporanProdukByKategoriType = {
  totalProdukTerjual: number;
  totalQtyTerjual: number;
  totalLaba: number;
  totalOmzet: number;

  kategori: ResponseLaporanProdukDetailByKategoriType[];
};

export type ResponseDaftarLaporanProdukDetailByKategoriType = {
  id: number;
  nama: string;
  kode: string | null;
  img: string;

  totalQtyTerjual: number;
  totalOmzet: number;
  totalLaba: number;
};

export type ResponseDaftarLaporanProdukByKategoriType = {
  totalQtyTerjual: number;
  totalLaba: number;
  totalOmzet: number;

  produk: ResponseDaftarLaporanProdukDetailByKategoriType[];
};
