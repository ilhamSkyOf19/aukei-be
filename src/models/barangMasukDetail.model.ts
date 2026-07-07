import { IProduk } from "./produk.model";

export interface IBarangMasukDetailType {
  id: number;
  barangMasukId: number;
  produk: Pick<
    IProduk,
    | "nama"
    | "kode"
    | "kategori"
    | "img"
    | "hargaBeli"
    | "isiPerBox"
    | "id"
    | "stok"
  >;
  jumlahBox: number;
  jumlahStok: number;
  sisaStok: number;
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreateBarangMasukDetailType extends Pick<
  IBarangMasukDetailType,
  "barangMasukId" | "jumlahBox"
> {
  hargaBeli?: number;
  produkId: number[];
}

// update
export interface UpdateBarangMasukDetailType extends Partial<
  Omit<CreateBarangMasukDetailType, "barangMasukId" | "produkId">
> {
  produkId?: number;
}

// response
export interface ResponseBarangMasukDetailType extends IBarangMasukDetailType {}

// to response
export const toResponseBarangMasukDetail = (
  barangMasukDetail: ResponseBarangMasukDetailType,
): ResponseBarangMasukDetailType => barangMasukDetail;
