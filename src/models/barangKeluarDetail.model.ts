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
  "barangKeluarId" | "jumlahStok"
> {
  produkId: number;
}

// update
export interface UpdateBarangKeluarDetailType extends Partial<
  Omit<CreateBarangKeluarDetailType, "barangKeluarId">
> {}

// response
export interface ResponseBarangKeluarDetailType extends IBarangKeluarDetailType {}

// to response
export const toResponseBarangKeluarDetail = (
  barangKeluarDetail: ResponseBarangKeluarDetailType,
): ResponseBarangKeluarDetailType => barangKeluarDetail;
