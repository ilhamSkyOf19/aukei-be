import { MetaType } from "../types/constant.types";

export interface IPelangganType {
  id: number;
  nama: string;
  noWa: string;
  createdAt: Date;
  updatedAt: Date;
}

// create
export interface CreatePelangganType extends Pick<
  IPelangganType,
  "nama" | "noWa"
> {}

// update
export interface UpdatePelangganType extends Partial<CreatePelangganType> {}

// response
export interface ResponsePelangganType extends IPelangganType {}

// to response
export const toResponsePelanggan = (
  pelanggan: IPelangganType,
): ResponsePelangganType => pelanggan;

// response with meta
export interface ResponsePelangganWithMetaType {
  data: ResponsePelangganType[];
  meta: MetaType;
}

// to response with meta
export const toResponsePelangganWithMeta = (
  data: ResponsePelangganType[],
  meta: MetaType,
): ResponsePelangganWithMetaType => ({ meta, data });
