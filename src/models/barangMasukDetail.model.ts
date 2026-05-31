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
  produks: {
    id: number;
    jumlahBox: number;
  }[];
}

// update
export interface UpdateBarangMasukDetailType extends Partial<CreateBarangMasukDetailType> {}

// response
export interface BarangMasukDetailResponseType extends IBarangMasukDetailType {}
