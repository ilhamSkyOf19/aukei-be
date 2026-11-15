import {
  MetaType,
  PAYMENT_METHOD_TYPE,
  TEMPO_STATUS_TYPE,
  TRANSACTION_STATUS_TYPE,
} from "../types/constant.types";
import { ResponseTransactionPaymentType } from "./paymentTransaction.model";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { ResponseRingkasanStatistikType } from "./statistik.model";
import { ITempo, ResponseTempoWithInstallmentType } from "./tempo.model";
import { ITempoInstallmentType } from "./tempoInstallment.model";
import {
  ServiceCreateTransactionDetailType,
  ITransactionDetailType,
} from "./transactionDetail.model";

// TRANSACTION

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

// REQUEST

export type RequestCreateTransactionDetailType = Pick<
  ITransactionDetailType,
  "diskon" | "hargaJual" | "quantity"
> & {
  produkId: number;
};

export interface RequestCreateTransactionType extends Pick<
  ITransactionType,
  "metodePembayaran" | "pelangganId"
> {
  status?: Exclude<TRANSACTION_STATUS_TYPE, "CANCELLED" | "CART">;
  metodePembayaranUangDp?: Exclude<PAYMENT_METHOD_TYPE, "TEMPO">;
  id?: number;
  diBayar: number;
  kembalian: number;
  kasirId: number;
  details: RequestCreateTransactionDetailType[];
}

export interface RequestAddTransactionDetailType {
  detail: RequestCreateTransactionDetailType;
  fromUpdateBooking?: boolean;
}

export interface RequestUpdateTransactionDetailType {
  hargaJual?: number;
  diskon?: number;
  qty?: number;
}

export interface RequestUpdateTransactionPaymentType {
  nominal: number;
  ongkir?: number;
}

export interface RequestUpdateUangMukaBookingType {
  uangMuka: number;
  metodePembayaran?: Exclude<PAYMENT_METHOD_TYPE, "TEMPO">;
}

// SERVICE

export interface ServiceCreateTransactionType extends Omit<
  ITransactionType,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "details"
  | "status"
  | "completedAt"
  | "totalDiBayar"
  | "tempo"
  | "tanggalBooking"
  | "paymentTransactions"
  | "ongkir"
> {
  id?: number;
  details: ServiceCreateTransactionDetailType[];
  status?: Exclude<TRANSACTION_STATUS_TYPE, "CANCELLED">;
  payment?: {
    metodePembayaran?: PAYMENT_METHOD_TYPE | null;
    dibayar: number;
    kembalian: number;
    keterangan?: string;
  };
}

export interface ServiceAddTransactionDetailType {
  transactionId: number;
  detail: ServiceCreateTransactionDetailType;
}

export interface ServiceUpdateUangMukaBookingType {
  metodePembayaran?: Exclude<PAYMENT_METHOD_TYPE, "TEMPO">;
  transactionId: number;
  uangMuka: number;
}

// RESPONSE

export interface ResponseTempoFieldType extends Pick<
  ITempo,
  "id" | "periode" | "totalTagihan" | "uangMuka" | "jumlahCicilan" | "status"
> {
  installments: Pick<
    ITempoInstallmentType,
    "id" | "cicilanKe" | "jatuhTempo" | "nominal" | "status"
  >[];
}

export interface ResponseTransactionType extends Omit<
  ITransactionType,
  "tempo" | "pelangganId" | "kasirId" | "details"
> {
  details: Array<
    Omit<ITransactionDetailType, "createdAt" | "updatedAt"> & {
      hargaJualOld: number;
      kategori: string;
      hargaJualTerakhir?: number | null;
    }
  >;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
  kasir: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "isActive" | "username"
  > | null;
  tempo: ResponseTempoFieldType | null;
}

export interface ResponseTransactionWithMetaType {
  meta: MetaType;
  data: (Omit<ResponseTransactionType, "tempo"> & {
    tempo: number | null;
  })[];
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
    totalPiutang: number;
    totalOngkir: number;
    totalDiskon: number;
  };
}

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
    transaksi?: Array<
      Pick<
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
      }
    >;
  };
  meta?: MetaType;
}

export interface ResponseTransaksiBookingDataType {
  id: number;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa">;
  totalTransaksiBooking: number;
  totalItemBooking: number;
  status: TRANSACTION_STATUS_TYPE;
}

export interface ResponseTransaksiBookingWithPelangganWithMetaType {
  data: ResponseTransaksiBookingDataType[];
  meta: MetaType;
}

export interface ResponseTransaksiBookingByPelangganType {
  data: {
    transaksi?: Array<
      Pick<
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
      }
    >;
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

export interface ResponseStatistikKebutuhanBarangType {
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

export interface ResponseTransactionForReturType extends Pick<
  ITransactionType,
  "id" | "nomorTransaksi" | "completedAt" | "status" | "details"
> {
  kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "isActive">;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
}

export interface ResponsePilihPelangganType extends Pick<
  ITransactionType,
  "id" | "status"
> {
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa" | "isActive">;
}

export interface ResponseTransactionDetailType {
  detail: Omit<ITransactionDetailType, "createdAt" | "updatedAt">;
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
      hargaJualOld: number;
    }
  >;
  pelanggan: Pick<IPelangganType, "id" | "nama" | "noWa"> | null;
  kasir: Pick<IPenggunaInternalType, "id" | "nama" | "username">;
  tempo?: Omit<ResponseTempoWithInstallmentType, "diskon"> | null;
}

export interface ResponseUpdateUangMukaBookingType {
  id: number;
  uangMuka: number;
  kembalian: number;
}
