import { MetaType } from "../types/constant.types";

export interface IKategoriProdukType {
  id: number;
  nama: string;
  keterangan: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateKategoriProdukType extends Pick<
  IKategoriProdukType,
  "nama"
> {
  keterangan?: string;
}

export interface UpdateKategoriProdukType extends Partial<CreateKategoriProdukType> {}

export interface KategoriProdukResponseType extends IKategoriProdukType {}

export const toKategoriProdukResponse = (
  kategoriProduk: IKategoriProdukType,
): KategoriProdukResponseType => kategoriProduk;

export interface ResponseKategoriProdukWithMetaType {
  meta: MetaType;
  data: KategoriProdukResponseType[];
}

export interface ResponseKategoriProdukChooseType {
  id: number;
  nama: string;
}
