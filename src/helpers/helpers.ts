import {
  addDays,
  differenceInCalendarDays,
  endOfDay,
  format,
  startOfDay,
} from "date-fns";
import { JENIS_NOTIFIKASI_PRODUK_TYPE } from "../types/constant.types";
import { id } from "date-fns/locale";

// generate jenis notiikasi produk
export const generateJenisNotifikasiProduk = (params: {
  stokMinimum: number;
  stokCurrent: number;
}): JENIS_NOTIFIKASI_PRODUK_TYPE | null => {
  const { stokCurrent, stokMinimum } = params;

  if (stokCurrent === 0) {
    return JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_EMPTY;
  } else if (stokCurrent < 0) {
    return JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_MINUS;
  } else if (stokCurrent <= stokMinimum) {
    return JENIS_NOTIFIKASI_PRODUK_TYPE.STOK_MINIMUM;
  } else {
    return null;
  }
};

export const PRIORITY_NOTIFIKASI_PRODUK: Record<
  JENIS_NOTIFIKASI_PRODUK_TYPE,
  number
> = {
  STOK_MINUS: 1,
  STOK_EMPTY: 2,
  STOK_MINIMUM: 3,
};

// export const getComparisonPeriod = (startDate: Date, endDate: Date) => {
//   const MS_PER_DAY = 1000 * 60 * 60 * 24;

//   const totalDays =
//     Math.floor((endDate.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;

//   const previousEnd = new Date(startDate);
//   previousEnd.setDate(previousEnd.getDate() - 1);

//   const previousStart = new Date(previousEnd);
//   previousStart.setDate(previousStart.getDate() - totalDays + 1);

//   return {
//     totalDays,
//     current: {
//       startDate,
//       endDate,
//     },
//     previous: {
//       startDate: previousStart,
//       endDate: previousEnd,
//     },
//   };
// };

// export const calculatePercentage = (current: number, previous: number) => {
//   if (previous === 0) {
//     return current > 0 ? 100 : 0;
//   }

//   return ((current - previous) / previous) * 100;
// };
export interface ChartPeriodType {
  date: string;
  startDate: Date;
  endDate: Date;
}

export const getChartPoints = (
  startDate: Date,
  endDate: Date,
): ChartPeriodType[] => {
  const totalDays = differenceInCalendarDays(endDate, startDate) + 1;

  // <=7 hari tampilkan semua
  if (totalDays <= 7) {
    return Array.from({ length: totalDays }, (_, i) => {
      const date = addDays(startDate, i);

      return {
        date: format(date, "d MMM", {
          locale: id,
        }),
        startDate: startOfDay(date),
        endDate: endOfDay(date),
      };
    });
  }

  // >7 hari ambil 7 titik
  const result: ChartPeriodType[] = [];
  const step = (totalDays - 1) / 6;

  for (let i = 0; i < 7; i++) {
    const current = addDays(startDate, Math.round(i * step));

    result.push({
      date: format(current, "d MMM yyyy", {
        locale: id,
      }),
      startDate: startOfDay(current),
      endDate: endOfDay(current),
    });
  }

  return result;
};
