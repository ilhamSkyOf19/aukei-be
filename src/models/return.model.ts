import { MetaType, RETURN_STATUS } from "../types/constant.types";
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
    "id" | "quantity" | "hargaJual" | "subtotal" | "diskon" | "hpp"
  > & {
    produkId: number;
  };
  hargaBeliRetur: number;
  quantityReturn: number;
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
  details?: IReturnDetailType[];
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
        | "hpp"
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
      "id" | "quantityReturn" | "totalRefund" | "hargaBeliRetur"
    > & {
      transactionDetail: Pick<
        ITransactionDetailType,
        "id" | "quantity" | "hargaJual" | "subtotal" | "hpp"
      > & {
        produk: Pick<IProduk, "id" | "kode" | "nama" | "hargaBeli">;
      };
    }
  >;
};

export interface RequestCreateReturnType {
  transactionId: number;
  keterangan?: string | null;
  customTotalRefund?: number;
  details: RequestCreateReturnDetailType[];
}

export interface RequestCreateReturnDetailType {
  transactionDetailId: number;
  quantityGood: number;
  quantityDamaged: number;
}

export interface RequestUpdateReturnType {
  keterangan?: string;
  customTotalRefund?: number;
  details: Array<
    RequestCreateReturnDetailType & {
      hargaJual: number;
    }
  >;
}

export interface ParamsUpdateReturnDetailType {
  returnTransactionId: number;
  returnDetailId: number;
}

export type ServiceReturnTransactionWithDetailType = Pick<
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
      "id" | "transactionDetailId" | "quantityReturn" | "hargaBeliRetur"
    > & {
      transactionDetail: Pick<
        ITransactionDetailType,
        "id" | "quantity" | "hargaJual" | "hpp"
      > & {
        produkId: number;
      };
    }
  >;
};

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

export type ResponseUpdateStatusReturnTransactionType = Pick<
  IReturnTransactionType,
  "id" | "status" | "kodeReferensi"
> & {
  tanggalDiAjukan: Date;
};

export interface ResponseRegularReturnTransactionWithMetaType {
  data: ResponseRegularReturnTransactionType[];
  meta: MetaType;
}

export interface ResponseDataReturBarangDetailType {
  id: number;
  kodeReferensi: string;
  customTotalRefund: number;
  keterangan: string | null;
  details: Array<
    Pick<
      IReturnDetailType,
      | "id"
      | "quantityReturn"
      | "totalRefund"
      | "transactionDetailId"
      | "hargaBeliRetur"
    >
  >;
}

export interface RequestAddReturnDetailType {
  transactionId: number;
  transactionDetailId: number;
}

export interface RequestAddReturnDetailByIdType {
  returnId: number;
  transactionId: number;
  transactionDetailId: number;
}

export interface ResponseAddReturnDetailType {
  returnTransactionId: number;
  returnDetailId: number;
  kodeReferensi: string;
  transactionDetail: {
    id: number;
    produkId: number;
    namaProduk: string;
    kodeProduk?: string | null;
    quantity: number;
    quantityAlreadyReturned: number;
    quantityAvailableToReturn: number;
    quantityReturn: number;
    hargaJual: number;
    totalRefund: number;
  };
}

export interface ParamsDeleteReturnDetailType {
  returnTransactionId: number;
  returnDetailId: number;
}

export interface RequestUpdateReturnDetailType {
  hargaBeliRetur: number;
  quantityReturn: number;
  totalRefund: number;
}

export interface ResponseUpdateReturnDetailType {
  returnTransactionId: number;
  returnDetailId: number;
  hargaBeliRetur: number;
  quantityReturn: number;
  totalRefund: number;
  hargaJual: number;
  quantityTransaction: number;
  quantityAlreadyReturned: number;
  quantityAvailableToReturn: number;
}

export interface ResponsePengajuanReturnType {
  id: number;
  kodeReferensi: string;
  status: RETURN_STATUS;
}

export interface ResponseFindAllReturnType {
  data: ResponseDataFindAllReturnType[];
  meta: MetaType;
}

export type ResponseDataFindAllReturnType = Pick<
  IReturnTransactionType,
  | "id"
  | "kodeReferensi"
  | "transactionId"
  | "status"
  | "totalRefundAll"
  | "tanggalReturn"
  | "createdAt"
  | "updatedAt"
> & {
  createdBy: Pick<IPenggunaInternalType, "id" | "nama" | "role">;
  verifiedBy?: Pick<IPenggunaInternalType, "id" | "nama" | "role"> | null;
  verifiedAt: Date | null;
  transaction: Pick<ITransactionType, "id" | "nomorTransaksi">;
  details: ResponseDataFindAllReturnDetailType[];
};

export type ResponseDataFindAllReturnDetailType = Pick<
  IReturnDetailType,
  | "id"
  | "transactionDetailId"
  | "quantityReturn"
  | "hargaBeliRetur"
  | "totalRefund"
> & {
  transactionDetail: Pick<
    ITransactionDetailType,
    "id" | "quantity" | "hargaJual"
  > & {
    produk: Pick<IProduk, "id" | "kode" | "nama">;
  };
};
