import { ResponseRingkasanStatistikType } from "../models/statistik.model";

export type RiwayatPelangganStatisticItem = {
  id: number;
  totalBayar: number;
  totalItem: number;
  produkIds: number[];
};

export const toRiwayatPelangganStatisticItem = <
  T extends {
    id: number;
    totalBayar: unknown;
    totalItem: number;
    details: {
      produkId: number;
    }[];
  },
>(
  transactions: T[],
): RiwayatPelangganStatisticItem[] => {
  return transactions.map((transaction) => ({
    id: transaction.id,

    totalBayar: Number(transaction.totalBayar),

    totalItem: transaction.totalItem,

    produkIds: transaction.details.map((detail) => detail.produkId),
  }));
};

export const hitungStatistikRiwayatPelanggan = (
  transactions: RiwayatPelangganStatisticItem[],
): Pick<
  ResponseRingkasanStatistikType,
  | "totalTransaksi"
  | "totalOmzet"
  | "totalRataRataTransaksi"
  | "totalProdukTerjual"
  | "totalItemTerjual"
> => {
  const totalTransaksi = transactions.length;

  const totalOmzet = transactions.reduce(
    (acc, transaction) => acc + transaction.totalBayar,
    0,
  );

  const totalRataRataTransaksi =
    totalTransaksi === 0 ? 0 : totalOmzet / totalTransaksi;

  const totalItemTerjual = transactions.reduce(
    (acc, transaction) => acc + transaction.totalItem,
    0,
  );

  const totalProdukTerjual = new Set(
    transactions.flatMap((transaction) => transaction.produkIds),
  ).size;

  return {
    totalTransaksi,

    totalOmzet,

    totalRataRataTransaksi,

    totalProdukTerjual,

    totalItemTerjual,
  };
};
