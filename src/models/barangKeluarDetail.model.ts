import { IProduk } from "./produk.model";

export interface IBarangKeluarDetailType {
  id: number;
  barangKeluarId: number;
  produk: Omit<
    IProduk,
    "createdAt" | "updatedAt" | "stokMinimum" | "hargaJual"
  >;
  jumlahStok: number;
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreateBarangKeluarDetailType extends Pick<
  IBarangKeluarDetailType,
  "barangKeluarId"
> {
  produks: {
    id: number;
    jumlahStok: number;
  }[];
}

// update
export interface UpdateBarangKeluarDetailType extends Partial<CreateBarangKeluarDetailType> {}
