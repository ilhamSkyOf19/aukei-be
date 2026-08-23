import {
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
import {
  DataTempoType,
  ITempo,
  ResponseTempoWithInstallment,
} from "./tempo.model";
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
  ongkir: number;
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
  | "ongkir"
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
  statistik: {
    totalTransaksi: number;
    totalProdukTerjual: number;
    totalItemTerjual: number;
    totalOmzet: number;
    totalModal: number;
    totalLaba: number;
    totalKasMasuk: number;
  };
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

// response pilih pelanggan
export interface ResponsePilihPelangganType extends Pick<
  ITransactionType,
  "id" | "status"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
}

// tambah produk detail
export interface TambahProdukDetailForReqeustType {
  detail: DetailsForCreate;
}

// tambah produk detail for service
export interface TambahProdukDetailForServiceType {
  transactionId: number;
  detail: CreateTransactionDetailForServiceType;
}

// response tambah produk detail
export interface ResponseProdukDetailType {
  detail: Omit<ITransactionDetailType, "createdAt" | "updatedAt">;
}

// update produk details
export interface UpdateProdukDetail {
  hargaJual?: number;
  diskon?: number;
  qty?: number;
}

export interface ResponseTransaksiDraftType extends Pick<
  ITransactionType,
  "id" | "status" | "totalBayar" | "totalDiskon" | "totalItem" | "ongkir"
> {
  metodePembayaran: PAYMENT_METHOD_TYPE;
  details: Array<
    Omit<ITransactionDetailType, "createdAt" | "updatedAt" | "hpp" | "laba"> & {
      hargaJualTerakhir: number;
      stokTersisa: number;
    }
  >;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa"> | null;
  kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username">;
  tempo?: ResponseTempoWithInstallment | null;
}
