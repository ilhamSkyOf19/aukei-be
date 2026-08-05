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

  createdAt: Date;
  updatedAt: Date;
}

export interface IReturnTransactionType {
  id: number;

  kodeReferensi: string;

  transactionId: number;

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

  verificationNote?: string | null;

  details?: IReturnDetailType[];

  createdAt: Date;

  updatedAt: Date;
}
export type ResponseReturnType = IReturnTransactionType & {
  transaction?: Pick<
    ITransactionType,
    "id" | "nomorTransaksi" | "pelangganId" | "status" | "completedAt"
  >;

  createdBy?: Pick<IPenggunaInternalType, "id" | "nama">;

  verifiedBy?: Pick<IPenggunaInternalType, "id" | "nama"> | null;
};

export type ResponseReturnDetailType = ResponseReturnType & {
  details: Array<
    IReturnDetailType & {
      transactionDetail: Pick<
        ITransactionDetailType,
        "id" | "quantity" | "hargaJual" | "subtotal"
      > & {
        produk: Pick<IProduk, "id" | "kode" | "nama" | "hargaBeli">;
      };
    }
  >;
};

export interface CreateReturnDetailRequestType {
  transactionDetailId: number;

  quantityGood: number;

  quantityDamaged: number;
}

export interface CreateReturnRequestType {
  transactionId: number;

  keterangan?: string;

  details: CreateReturnDetailRequestType[];
}

export interface ResponseCreateReturnType {
  id: number;

  kodeReferensi: string;

  status: RETURN_STATUS;

  createdAt: Date;
}

export type ReturnTransactionWithDetailType = Pick<
  IReturnTransactionType,
  | "id"
  | "kodeReferensi"
  | "transactionId"
  | "status"
  | "createdById"
  | "verifiedById"
  | "verificationNote"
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
  totalRefund: number;
  verifiedBy?: Pick<IPenggunaInternalType, "id" | "nama" | "role"> | null;
  verifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
