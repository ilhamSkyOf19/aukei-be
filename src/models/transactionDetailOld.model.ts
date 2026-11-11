export interface ITransactionDetailOldType {
  id: number;
  transactionDetailId: number;
  transactionId: number;
  produkId: number;
  namaProduk: string;
  kodeProduk: string | null;
  quantity: number;
  hargaJual: number;
  totalHarga: number;
  diskon: number;
  subtotal: number;
  hpp: number | null;
  laba: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreateTransactionDetailOldType = Omit<
  ITransactionDetailOldType,
  "id" | "createdAt" | "updatedAt" | "kodeProduk" | "hpp" | "laba"
> & {
  kodeProduk?: string | null;
  hpp?: number | null;
  laba?: number | null;
};

export type RequestCreateTransactionDetailsOldType =
  RequestCreateTransactionDetailOldType[];

export type ResponseTransactionDetailOldType = ITransactionDetailOldType;
