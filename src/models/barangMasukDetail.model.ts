import { IProduk } from "./produk.model";

export interface IBarangMasukDetailType {
  id: number;
  barangMasukId: number;
  produk: Omit<
    IProduk,
    "createdAt" | "updatedAt" | "stokMinimum" | "hargaJual"
  >;
  jumlahBox: number;
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreateBarangMasukDetailType extends Pick<
  IBarangMasukDetailType,
  "barangMasukId"
> {
  produkId: number;
  jumlahBox: number;
}

// update
export interface UpdateBarangMasukDetailType extends Omit<
  CreateBarangMasukDetailType,
  "barangMasukId"
> {}

// response
export interface ResponseBarangMasukDetailType extends IBarangMasukDetailType {}

// to response
export const toResponseBarangMasukDetail = (
  barangMasukDetail: ResponseBarangMasukDetailType,
): ResponseBarangMasukDetailType => barangMasukDetail;
