import { MetaType, RETURN_STATUS } from "../types/constant.types";
import { IPelangganType } from "./pelanggan.model";
import { IPenggunaInternalType } from "./penggunaInternal.model";
import { IProduk } from "./produk.model";
import { ITransactionType } from "./transaction.model";
import { ITransactionDetailType } from "./transactionDetail.model";

/**
 * ============================================================
 * RETURN DETAIL
 * ============================================================
 */

export interface IReturnDetailType {
  id: number;

  transactionDetailId: number;

  transactionDetail?: Pick<
    ITransactionDetailType,
    "id" | "quantity" | "hargaJual" | "subtotal" | "diskon" | "hpp"
  > & {
    produkId: number;
  };

  /**
   * Snapshot HPP/modal barang pada saat retur.
   *
   * Pada sistem non-FIFO, nilai ini berasal dari
   * TransactionDetail.hpp.
   */
  hargaBeliRetur: number;

  quantityReturn: number;

  totalRefund: number;

  createdAt: Date;

  updatedAt: Date;
}

/**
 * ============================================================
 * RETURN TRANSACTION
 * ============================================================
 */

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

/**
 * ============================================================
 * RESPONSE FIND BY ID
 * ============================================================
 */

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

/**
 * ============================================================
 * RESPONSE RETURN DETAIL
 * ============================================================
 */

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

/**
 * ============================================================
 * CREATE RETURN
 * ============================================================
 */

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

/**
 * ============================================================
 * UPDATE RETURN
 * ============================================================
 */

export interface UpdateReturnRequestType {
  keterangan?: string;

  customTotalRefund?: number;

  details: Array<
    CreateReturnDetailRequestType & {
      hargaJual: number;
    }
  >;
}

export interface UpdateReturnDetailParamsType {
  returnTransactionId: number;

  returnDetailId: number;
}

/**
 * ============================================================
 * RETURN TRANSACTION WITH DETAIL
 * ============================================================
 */

export type ReturnTransactionWithDetailType = Pick<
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

/**
 * ============================================================
 * RESPONSE UPDATE STATUS
 * ============================================================
 */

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

export interface ResponseUpdateStatusReturnTransactionType extends Pick<
  IReturnTransactionType,
  "id" | "status" | "kodeReferensi"
> {
  tanggalDiAjukan: Date;
}

export interface ResponseRegularReturnTransactionWithMetaType {
  data: ResponseRegularReturnTransactionType[];

  meta: MetaType;
}

/**
 * ============================================================
 * RETURN DRAFT
 * ============================================================
 */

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

/**
 * ============================================================
 * ADD RETURN DETAIL
 * ============================================================
 */

export interface AddReturnDetailRequestType {
  transactionId: number;

  transactionDetailId: number;
}

export interface AddReturnDetailByIdRequestType {
  returnId: number;

  transactionId: number;

  transactionDetailId: number;
}

export interface AddReturnDetailResponseType {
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

/**
 * ============================================================
 * DELETE RETURN DETAIL
 * ============================================================
 */

export interface DeleteReturnDetailParamsType {
  returnTransactionId: number;

  returnDetailId: number;
}

/**
 * ============================================================
 * UPDATE RETURN DETAIL
 * ============================================================
 */

export interface UpdateReturnDetailRequestType {
  hargaBeliRetur: number;

  quantityReturn: number;

  totalRefund: number;
}

export interface UpdateReturnDetailResponseType {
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

/**
 * ============================================================
 * PENGAJUAN RETURN
 * ============================================================
 */

export interface ResponsePengajuanReturnType {
  id: number;

  kodeReferensi: string;

  status: RETURN_STATUS;
}

/**
 * ============================================================
 * FIND ALL RETURN
 * ============================================================
 */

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
