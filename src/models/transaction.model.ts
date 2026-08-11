import {
  BOOKING_MODE,
  HPP_STATUS,
  MetaType,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { PaginationType } from "./pagination.model";
import { ResponseTransactionPaymentType } from "./paymentTransaction.model";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { ResponseRingkasanStatistikType } from "./statistik.model";
import { DataTempoType, ITempo } from "./tempo.model";
import { ITempoInstallmentType } from "./tempoInstallment.model";
import {
  CreateTransactionDetailForServiceType,
  ITransactionDetailType,
} from "./transactionDetail.model";

export interface ITransactionType {
  id: number;
  nomorTransaksi: string | null;
  pelangganId: number;
  kasirId: number;
  totalItem: number;
  totalDiskon: number;
  totalBayar: number;
  totalDiBayar: number;
  metodePembayaran: PAYMENT_METHOD_TYPE | null;
  details: Omit<ITransactionDetailType, "createdAt" | "updatedAt">[];
  tempo?: number;
  status: TRANSACTION_STATUS_TYPE;
  tanggalBooking?: Date | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  paymentTransactions?: Pick<
    ResponseTransactionPaymentType,
    | "id"
    | "jenis"
    | "kasir"
    | "keterangan"
    | "metodePembayaran"
    | "nominal"
    | "createdAt"
    | "diBayar"
    | "kembalian"
  >[];
}

// query
export interface QueryRiwayatTransactionType extends PaginationType {
  startDate?: string;
  endDate?: string;
  metodePembayaran?: PAYMENT_METHOD_TYPE;
}

export interface DetailsForCreate extends Pick<
  ITransactionDetailType,
  "diskon" | "hargaJual" | "quantity"
> {
  produkId: number;
}

// created transaction
export interface CreateTransactionForRequestType extends Pick<
  ITransactionType,
  "metodePembayaran" | "pelangganId"
> {
  status?: Exclude<TRANSACTION_STATUS_TYPE, "CANCELLED" | "CART">;
  metodePembayaranUangDp?: Exclude<PAYMENT_METHOD_TYPE, "TEMPO">;
  id?: number;
  diBayar: number;
  kembalian: number;
  kasirId: number;
  details: DetailsForCreate[];
  tempo?: DataTempoType;
}

// update transaction for request
// export interface UpdateTransactionForRequestType extends Partial<
//   Omit<CreateTransactionForRequestType, "details">
// > {
//   details?: (Pick<
//     ITransactionDetailType,
//     "diskon" | "hargaJual" | "quantity"
//   > & {
//     id?: number;
//     produkId: number;
//   })[];
// }

// created transaction for service
export interface CreateTransactionForServiceType extends Omit<
  ITransactionType,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "details"
  | "status"
  | "completedAt"
  | "diBayar"
  | "tempo"
  | "tanggalBooking"
  | "paymentTransactions"
  | "totalDiBayar"
> {
  id?: number;
  details: CreateTransactionDetailForServiceType[];
  status?: Exclude<TRANSACTION_STATUS_TYPE, "CANCELLED">;
  fifoUpdates: {
    batchId: number;
    quantity: number;
  }[];
  fifoDetails: {
    produkId: number;
    quantity: number;
    hargaBeli: number;
    subtotalHpp: number;
    detailBarangMasukId: number;
  }[];
  payment?: {
    metodePembayaran?: PAYMENT_METHOD_TYPE | null;

    dibayar: number;

    kembalian: number;

    keterangan?: string;
  };
}

// update transaction for service
export interface UpdateTransactionForServiceType extends Partial<
  Omit<CreateTransactionForServiceType, "details" | "nomorTransaksi">
> {
  details?: (CreateTransactionDetailForServiceType & { id?: number })[];
}

// response tempo
export interface ResponseFieldTempo extends Pick<
  ITempo,
  "id" | "periode" | "totalTagihan" | "uangMuka" | "jumlahCicilan" | "status"
> {
  installments: Pick<
    ITempoInstallmentType,
    "id" | "cicilanKe" | "jatuhTempo" | "nominal" | "status"
  >[];
}

// response
export interface ResponseTransactionType extends Omit<
  ITransactionType,
  "tempo" | "pelangganId" | "kasirId"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
  kasir: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "isActive" | "username"
  > | null;
  tempo: ResponseFieldTempo | null;
}

// to response
export const toResponseTransaction = (
  transaction: ResponseTransactionType,
): ResponseTransactionType => transaction;

// response with meta
export interface ResponseTransactionWithMetaType {
  meta: MetaType;
  data: (Omit<ResponseTransactionType, "tempo"> & { tempo: number | null })[];
}

// to response
export const toResponseTransactionWithMeta = (
  transaction: ResponseTransactionWithMetaType,
): ResponseTransactionWithMetaType => transaction;

export interface ResponseRiwayatTransactionType {
  data: Array<
    Pick<
      ITransactionType,
      | "id"
      | "nomorTransaksi"
      | "completedAt"
      | "totalItem"
      | "totalBayar"
      | "metodePembayaran"
    > & {
      status: TRANSACTION_STATUS_TYPE;
      pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
      kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username"> | null;
    }
  >;
  meta: MetaType;
}

// response riwayat transaksi pelanggan
export interface ResponseRiwayatTransaksiPelangganType {
  data: {
    pelanggan: {
      id: number;
      nama: string;
      noWa: string;
      isActive: boolean;
    };
    statistik?: Pick<
      ResponseRingkasanStatistikType,
      | "totalTransaksi"
      | "totalOmzet"
      | "totalRataRataTransaksi"
      | "totalProdukTerjual"
      | "totalItemTerjual"
    >;
    transaksi?: (Pick<
      ITransactionType,
      | "id"
      | "nomorTransaksi"
      | "completedAt"
      | "totalItem"
      | "totalBayar"
      | "metodePembayaran"
    > & {
      pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
      status: TRANSACTION_STATUS_TYPE;
      statusTempo?: TEMPO_STATUS_TYPE;
    })[];
  };
  meta?: MetaType;
}

export interface DataTransaksiBookingForResponseType {
  id: number;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  totalTransaksiBooking: number;
  totalItemBooking: number;
  status: TRANSACTION_STATUS_TYPE;
}

// response tempo with pelanggan
export interface ResponseTransaksiBookingWithPelangganWithMetaType {
  data: DataTransaksiBookingForResponseType[];
  meta: MetaType;
}

// response transaksi booking by pelanggan
export interface ResponseTransaksiBookingByPelangganType {
  data: {
    transaksi?: (Pick<
      ITransactionType,
      | "id"
      | "nomorTransaksi"
      | "totalItem"
      | "totalBayar"
      | "metodePembayaran"
      | "tanggalBooking"
      | "totalDiBayar"
    > & {
      statusTempo?: TEMPO_STATUS_TYPE;
    })[];
  };
  meta?: MetaType;
}

export interface ResponseStatistikBookingType {
  pelanggan?: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
  totalBooking: number;
  totalItemBooking: number;

  estimasiOmzet: number;
  kasMasuk: number;
  sisaPembayaran: number;
}

// statistik kebutuhan barang
export interface ResponseStatistikKebutuhanBarang {
  produk: {
    id: number;
    nama: string;
    kode: string;
    stokBooking: number;
    stokTersedia: number;
    totalKebutuhanStok: number;
  };
  siapKirim: boolean;
}

// kebutuhan barang with meta
export interface ResponseStatistikKebutuhanBarangWithMetaType {
  data: {
    id: number;
    nama: string;
    kode: string;
    stokBooking: number;
    stokTersedia: number;
    totalKebutuhanStok: number;
    img: string;
    kategori: string;
    stokMinimum: number;
    isActive: boolean;
  }[];
  meta: MetaType;
}

// response for retur barang
export interface ResponseForReturBarang extends Pick<
  ITransactionType,
  "id" | "nomorTransaksi" | "completedAt" | "status" | "details"
> {
  kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "isActive">;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
}
