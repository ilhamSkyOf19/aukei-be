import { MetaType, PAYMENT_METHOD_TYPE } from "../types/constant.types";

export interface IStatistikType {
  totalKasMasuk: number;
  totalTransaksiSelesai: number;
  totalOmzetSelesai: number;
  rataRataTransaksiSelesai: number;
  totalModalSelesai: number;
  totalLabaSelesai: number;
  totalPiutang: number;

  totalProdukTerjual: number;
  totalItemTerjual: number;

  totalBookingAktif: number;
  totalPotensiOmzetBooking: number;
  totalDpBooking: number;
  totalSisaTagihanBooking: number;
  totalProdukBooking: number;
  totalItemBooking: number;

  totalKerugian: number;
  totalBarangRusak: number;
  totalBarangHilang: number;

  totalRefund: number;
  totalItemDiretur: number;
  totalOngkir: number;
  totalDiskon: number;
}

export type ResponseStatistikType = IStatistikType;

export interface IStatistikRingkasanType {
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

export type ResponseRingkasanStatistikType = IStatistikRingkasanType;

export interface IStatistikTrendType {
  total: number;
  persentase: number;
  trend: "up" | "down" | "same";
}

export interface IStatistikWithPersentaseType {
  totalKasMasuk: IStatistikTrendType;
  totalTransaksiSelesai: IStatistikTrendType;
  totalOngkir: IStatistikTrendType;
  totalOmzetSelesai: IStatistikTrendType;
  rataRataTransaksiSelesai: IStatistikTrendType;
  totalModalSelesai: IStatistikTrendType;
  totalLabaSelesai: IStatistikTrendType;
  totalPiutang: IStatistikTrendType;

  totalProdukTerjual: IStatistikTrendType;
  totalItemTerjual: IStatistikTrendType;

  totalBookingAktif: IStatistikTrendType;
  totalPotensiOmzetBooking: IStatistikTrendType;
  totalDpBooking: IStatistikTrendType;
  totalSisaTagihanBooking: IStatistikTrendType;
  totalProdukBooking: IStatistikTrendType;
  totalItemBooking: IStatistikTrendType;

  totalKerugian: IStatistikTrendType;
  totalBarangRusak: IStatistikTrendType;
  totalBarangHilang: IStatistikTrendType;

  totalRefund: IStatistikTrendType;
  totalDiskon: IStatistikTrendType;
}

export type ResponseStatistikWithPersentaseType = IStatistikWithPersentaseType;

export interface IChartType {
  date: string;
  value: number;
}

export type ResponseChartType = IChartType;

export const PAYMENT_METHODS = [
  PAYMENT_METHOD_TYPE.CASH,
  PAYMENT_METHOD_TYPE.TRANSFER,
  PAYMENT_METHOD_TYPE.QRIS,
  PAYMENT_METHOD_TYPE.TEMPO,
];

export interface IChartMetodePembayaranType {
  label: PAYMENT_METHOD_TYPE;
  value: number;
  persentase: number;
}

export type ResponseChartMetodePembayaranType = IChartMetodePembayaranType;

export interface IStatistikTopPelangganType {
  id: number;
  nama: string;
  totalTransaksi: number;
  totalBelanja: number;
}

export type ResponseStatistikTopPelangganType = IStatistikTopPelangganType;

export interface IStatistikTopProdukType {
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
}

export interface ResponseStatistikTopProdukWithMetaType {
  data: IStatistikTopProdukType[];
  meta: MetaType;
}

export interface IStatistikTopPelangganDetailType {
  id: number;
  nama: string;
  noWa: string;
  isActive: boolean;
  totalTransaksi: number;
  totalNilaiTransaksi: number;
  rankTransaksi: number | null;
  rankNilaiTransaksi: number | null;
}

export interface ResponseStatistikTopPelangganWithMetaType {
  data: IStatistikTopPelangganDetailType[];
  meta: MetaType;
}

export interface IStatistikKebutuhanBarangBookingType {
  totalProdukBooking: number;
  totalItemBooking: number;
  totalProdukPerluRestock: number;
  totalKebutuhanStok: number;
}

export type ResponseStatistikKebutuhanBarangBookingType =
  IStatistikKebutuhanBarangBookingType;

export interface IStatistikPantauanStokType {
  produkRestock: number;
  totalItemRestock: number;
}

export type ResponseStatistikPantauanStokType = IStatistikPantauanStokType;

export interface IReturnStatistikType {
  totalRefund: number;
  totalItemReturn: number;
  details: Map<number, number>;
}

export interface IStatistikKategoriStokType {
  kategoriId: number;
  namaKategori: string;
  totalProduk: number;
  totalStok: number;
  totalEstimasiOmzet: number;
  totalEstimasiModal: number;
}

export interface IStatistikStokModalType {
  totalStok: number;
  totalModal: number;
  totalEstimasiOmzet: number;
  kategori: IStatistikKategoriStokType[];
}

export type ResponseStatistikKategoriStokType = IStatistikKategoriStokType;

export type ResponseStatistikStokModalType = IStatistikStokModalType;

export interface IStatistikStokDetailProdukType {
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
}

export type ResponseStatistikStokDetailProdukType =
  IStatistikStokDetailProdukType;

export interface IStatistikStokDetailKategoriType {
  totalStok: number;
  totalModal: number;
  totalEstimasiOmzet: number;
  produk: IStatistikStokDetailProdukType[];
}

export type ResponseStatistikStokDetailKategoriType =
  IStatistikStokDetailKategoriType;

export interface ILaporanProdukDetailKategoriType {
  kategoriId: number;
  namaKategori: string;
  totalProdukTerjual: number;
  totalQtyTerjual: number;
  totalOmzet: number;
  totalLaba: number;
}

export interface ILaporanProdukKategoriType {
  totalProdukTerjual: number;
  totalQtyTerjual: number;
  totalLaba: number;
  totalOmzet: number;
  kategori: ILaporanProdukDetailKategoriType[];
}

export type ResponseLaporanProdukDetailByKategoriType =
  ILaporanProdukDetailKategoriType;

export type ResponseLaporanProdukByKategoriType = ILaporanProdukKategoriType;

export interface IDaftarLaporanProdukDetailKategoriType {
  id: number;
  nama: string;
  kode: string | null;
  img: string;
  totalQtyTerjual: number;
  totalOmzet: number;
  totalLaba: number;
}

export interface IDaftarLaporanProdukKategoriType {
  totalQtyTerjual: number;
  totalLaba: number;
  totalOmzet: number;
  produk: IDaftarLaporanProdukDetailKategoriType[];
}

export type ResponseDaftarLaporanProdukDetailByKategoriType =
  IDaftarLaporanProdukDetailKategoriType;

export type ResponseDaftarLaporanProdukByKategoriType =
  IDaftarLaporanProdukKategoriType;
