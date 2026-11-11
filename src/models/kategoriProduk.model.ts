import { MetaType } from "../types/constant.types";

export interface IKategoriProdukType {
  id: number;
  nama: string;
  keterangan: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreateKategoriProdukType = Pick<
  IKategoriProdukType,
  "nama"
> & {
  keterangan?: string;
};

export type RequestUpdateKategoriProdukType =
  Partial<RequestCreateKategoriProdukType>;

export type ResponseKategoriProdukType = IKategoriProdukType;

export interface ResponseKategoriProdukWithMetaType {
  meta: MetaType;
  data: ResponseKategoriProdukType[];
}

export type ResponseKategoriProdukOptionType = Pick<
  IKategoriProdukType,
  "id" | "nama"
>;
