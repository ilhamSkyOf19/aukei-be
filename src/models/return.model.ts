import { MetaType, RETURN_STATUS } from "../types/constant.types";
import { ResponseFifoDetailType } from "./fifo.model";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { IProduk } from "./produk.model";
import { ITransactionType } from "./transaction.model";
import { ITransactionDetailType } from "./transactionDetail.model";

export interface IReturnDetailType {
  id: number;

  transactionDetailId: number;

  transactionDetail?: Pick<
    ITransactionDetailType,
    "id" | "quantity" | "hargaJual" | "subtotal" | "diskon"
  > & {
    produkId: number;
  };

  quantityReturn: number;

  quantityGood: number;

  quantityDamaged: number;

  totalRefund: number;

  createdAt: Date;
  updatedAt: Date;
}

export interface IReturnTransactionType {
  id: number;

  kodeReferensi: string;

  transactionId: number;

  totalRefundAll: number;

  transaction?: Pick<
    ITransactionType,
    | "id"
    | "nomorTransaksi"
    | "pelangganId"
    | "totalBayar"
    | "status"
    | "completedAt"
  >;

  createdById: number;

  createdBy?: Pick<IPenggunaInternalType, "id" | "nama" | "username" | "role">;

  tanggalReturn: Date;

  status: RETURN_STATUS;

  keterangan?: string | null;

  verifiedById?: number | null;

  verifiedBy?: Pick<
    IPenggunaInternalType,
    "id" | "nama" | "username" | "role"
  > | null;

  verifiedAt?: Date | null;

  details?: Pick<
    IReturnDetailType,
    | "id"
    | "createdAt"
    | "quantityDamaged"
    | "quantityGood"
    | "quantityReturn"
    | "totalRefund"
    | "updatedAt"
  >[];

  createdAt: Date;

  updatedAt: Date;
}
export type ResponseReturnForByIdType = Pick<
  IReturnTransactionType,
  | "id"
  | "createdBy"
  | "keterangan"
  | "kodeReferensi"
  | "status"
  | "tanggalReturn"
  | "verifiedBy"
  | "verifiedAt"
  | "totalRefundAll"
> & {
  returDetails: Omit<IReturnDetailType, "transactionDetail">[];
  transaction: Pick<
    ITransactionType,
    "id" | "nomorTransaksi" | "status" | "completedAt"
  > & {
    details: Array<
      Pick<
        ITransactionDetailType,
        | "id"
        | "hargaJual"
        | "produk"
        | "totalRetur"
        | "diskon"
        | "quantity"
        | "subtotal"
        | "totalHarga"
      >
    >;
    pelanggan: Pick<IPelangganType, "id" | "noWa" | "nama" | "isActive">;
  };
};

export type ResponseReturnDetailType = Pick<
  IReturnTransactionType,
  | "id"
  | "kodeReferensi"
  | "transactionId"
  | "status"
  | "createdById"
  | "verifiedById"
  | "createdAt"
> & {
  totalRefundAll: number;
  details: Array<
    Pick<
      IReturnDetailType,
      | "id"
      | "quantityGood"
      | "quantityDamaged"
      | "quantityReturn"
      | "totalRefund"
    > & {
      transactionDetail: Pick<
        ITransactionDetailType,
        "id" | "quantity" | "hargaJual" | "subtotal"
      > & {
        produk: Pick<IProduk, "id" | "kode" | "nama" | "hargaBeli">;
      };
    }
  >;
};

export interface CreateReturnRequestType {
  transactionId: number;

  keterangan?: string | null;

  customTotalRefund?: number;

  details: CreateReturnDetailRequestType[];
}

export interface CreateReturnDetailRequestType {
  transactionDetailId: number;

  quantityGood: number;

  quantityDamaged: number;
}

// update
export interface UpdateReturnRequestType extends CreateReturnRequestType {}

export type ReturnTransactionWithDetailFifoType = Pick<
  IReturnTransactionType,
  | "id"
  | "kodeReferensi"
  | "transactionId"
  | "status"
  | "createdById"
  | "verifiedById"
> & {
  details: Array<
    Pick<
      IReturnDetailType,
      | "id"
      | "transactionDetailId"
      | "quantityReturn"
      | "quantityGood"
      | "quantityDamaged"
    > & {
      transactionDetail: Pick<
        ITransactionDetailType,
        "id" | "quantity" | "hargaJual"
      > & {
        produkId: number;
        fifos: (Pick<
          ResponseFifoDetailType,
          "id" | "quantity" | "hargaBeli" | "subTotalHpp"
        > & {
          detailBarangMasukId: number;
        })[];
      };
    }
  >;
};

// response update status
export interface ResponseRegularReturnTransactionType {
  id: number;
  kodeReferensi: string;
  transactionId: number;
  createdBy: Pick<IPenggunaInternalType, "id" | "nama" | "role">;
  tanggalReturn: Date;
  status: RETURN_STATUS;
  keterangan?: string | null;
  totalRefundAll: number;
  verifiedBy?: Pick<IPenggunaInternalType, "id" | "nama" | "role"> | null;
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// response update status
export interface ResponseUpdateStatusReturnTransactionType extends Pick<
  IReturnTransactionType,
  "id" | "status" | "kodeReferensi"
> {
  tanggalDiAjukan: Date;
}

// response with meta
export interface ResponseRegularReturnTransactionWithMetaType {
  data: Array<ResponseRegularReturnTransactionType>;
  meta: MetaType;
}

export interface ResponseDataReturBarangDetailType {
  customTotalRefund: number;
  keterangan: string | null;
  details: Array<
    Pick<
      IReturnDetailType,
      | "id"
      | "quantityDamaged"
      | "quantityGood"
      | "quantityReturn"
      | "totalRefund"
      | "transactionDetailId"
    >
  >;
}

export type UpdateReturnDetailRequestType = {
  transactionDetailId: number;
  quantityGood: number;
  quantityDamaged: number;
  hargaJual: number;
};

export interface UpdateReturnRequestType {
  keterangan?: string;
  customTotalRefund?: number;
  details: Array<
    CreateReturnDetailRequestType & {
      hargaJual: number;
    }
  >;
}
