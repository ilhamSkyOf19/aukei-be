import { RETURN_STATUS } from "../types/constant.types";
import { ResponseFifoDetailType } from "./fifo.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { IProduk } from "./produk.model";
import { ITransactionType } from "./transaction.model";
import { ITransactionDetailType } from "./transactionDetail.model";

export interface IReturnDetailType {
  id: number;

  returnTransactionId: number;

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

  createdBy?: Pick<IPenggunaInternalType, "id" | "nama" | "username">;

  tanggalReturn: Date;

  status: RETURN_STATUS;

  keterangan?: string | null;

  verifiedById?: number | null;

  verifiedBy?: Pick<IPenggunaInternalType, "id" | "nama" | "username"> | null;

  verifiedAt?: Date | null;

  details?: IReturnDetailType[];

  createdAt: Date;

  updatedAt: Date;
}
export type ResponseReturnType = Pick<
  IReturnTransactionType,
  | "id"
  | "createdBy"
  | "keterangan"
  | "kodeReferensi"
  | "status"
  | "tanggalReturn"
  | "verifiedBy"
  | "verifiedAt"
  | "details"
> & {
  transaction?: Pick<
    ITransactionType,
    "id" | "nomorTransaksi" | "pelangganId" | "status" | "completedAt"
  >;

  createdBy?: Pick<IPenggunaInternalType, "id" | "nama">;

  verifiedBy?: Pick<IPenggunaInternalType, "id" | "nama"> | null;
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

  keterangan?: string;

  customTotalRefund?: number;

  details: CreateReturnDetailRequestType[];
}

export interface CreateReturnDetailRequestType {
  transactionDetailId: number;

  quantityGood: number;

  quantityDamaged: number;
}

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
