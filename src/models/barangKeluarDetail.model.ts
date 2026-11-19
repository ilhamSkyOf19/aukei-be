import { MetaType } from "../types/constant.types";
import { IProduk } from "./produk.model";

export interface IBarangKeluarDetailType {
  id: number;
  barangKeluarId: number;
  produk: Pick<
    IProduk,
    | "id"
    | "nama"
    | "kode"
    | "kategori"
    | "img"
    | "stok"
    | "isActive"
    | "isiPerBox"
    | "hargaModalRataRata"
    | "stokMinimum"
  >;
  jumlahStok: number;
  hargaModalSatuan: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface RequestCreateBarangKeluarDetailType extends Pick<
  IBarangKeluarDetailType,
  "barangKeluarId" | "jumlahStok"
> {
  produkId: number;
}

export interface RequestUpdateBarangKeluarDetailType extends Partial<
  Omit<RequestCreateBarangKeluarDetailType, "barangKeluarId">
> {}

export interface ResponseBarangKeluarDetailType extends IBarangKeluarDetailType {}

export interface ResponseBarangKeluarDetailWithMetaType {
  detailBarangKeluars: Array<
    Omit<IBarangKeluarDetailType, "barangKeluarId"> & {
      stokMinimum?: number;
    }
  >;
  meta: MetaType;
}
