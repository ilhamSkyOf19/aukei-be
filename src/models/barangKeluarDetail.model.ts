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
  >;
  jumlahStok: number;
  hargaModalSatuan: number;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreateBarangKeluarDetailType = Pick<
  IBarangKeluarDetailType,
  "barangKeluarId" | "jumlahStok"
> & {
  produkId: number;
};

export type RequestUpdateBarangKeluarDetailType = Partial<
  Omit<RequestCreateBarangKeluarDetailType, "barangKeluarId">
>;

export type ResponseBarangKeluarDetailType = IBarangKeluarDetailType;
