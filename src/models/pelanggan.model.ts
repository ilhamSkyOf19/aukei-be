import { MetaType } from "../types/constant.types";

export interface IPelangganType {
  id: number;
  nama: string;
  noWa: string;
  isActive: boolean;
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
  pelanggan: ResponsePelangganType,
): ResponsePelangganType => pelanggan;

// response with meta
export interface ResponsePelangganWithMetaType {
  data: ResponsePelangganType[];
  meta: MetaType;
}

// response for keranjang
interface ResponsePelangganForKeranjangType extends Pick<
  IPelangganType,
  "id" | "nama" | "noWa"
> {
  totalItem: number;
  updatedAtCart: Date;
}

// response for keranjang with meta
export interface ResponsePResponsePelangganForKeranjangTypeelangganForKeranjangWithMetaType {
  data: ResponsePelangganForKeranjangType[];
  meta: MetaType;
}

// to response for keranjang
export const toResponsePelangganForKeranjang = (
  pelanggan: ResponsePelangganForKeranjangType,
): ResponsePelangganForKeranjangType => ({
  ...pelanggan,
});

// response pelanggan with riwayat
export interface ResponsePelangganWithRiwayatAndMetaType {
  data: (IPelangganType & {
    totalTransaction?: number;
    booking?: number;
    kredit?: {
      berjalan: number;
      selesai: number;
      terlambat: number;
    };
  })[];
  meta: MetaType;
}
