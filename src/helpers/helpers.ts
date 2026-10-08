import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isAfter,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";

import { JENIS_NOTIFIKASI_PRODUK_TYPE } from "../types/constant.types";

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

type ChartGroupByType = "day" | "week" | "month" | "year";

const getChartGroupBy = (startDate: Date, endDate: Date): ChartGroupByType => {
  const totalDays = differenceInCalendarDays(endDate, startDate) + 1;

  if (totalDays <= 32) {
    return "day";
  }

  if (totalDays <= 365) {
    return "week";
  }

  if (totalDays <= 365 * 3) {
    return "month";
  }

  return "year";
};

interface ChartPeriodType {
  date: string;
  startDate: Date;
  endDate: Date;
}

export const getChartPeriods = (
  startDate: Date,
  endDate: Date,
): ChartPeriodType[] => {
  const groupBy = getChartGroupBy(startDate, endDate);

  const periods: ChartPeriodType[] = [];

  if (groupBy === "day") {
    let current = startOfDay(startDate);

    while (!isAfter(current, endDate)) {
      const dayEnd = endOfDay(current);

      periods.push({
        date: format(current, "dd MMM"),
        startDate:
          current < startDate ? startOfDay(startDate) : startOfDay(current),
        endDate: dayEnd > endDate ? endOfDay(endDate) : dayEnd,
      });

      current = addDays(current, 1);
    }

    return periods;
  }

  if (groupBy === "week") {
    let current = startOfWeek(startDate, {
      weekStartsOn: 1,
    });

    while (!isAfter(current, endDate)) {
      const weekEnd = endOfWeek(current, {
        weekStartsOn: 1,
      });

      const periodEnd =
        weekEnd > endDate ? endOfDay(endDate) : endOfDay(weekEnd);

      periods.push({
        date:
          periodEnd.getTime() === endOfDay(endDate).getTime()
            ? format(endDate, "dd MMM")
            : format(current, "dd MMM"),

        startDate:
          current < startDate ? startOfDay(startDate) : startOfDay(current),

        endDate: periodEnd,
      });

      current = addWeeks(current, 1);
    }

    return periods;
  }
  if (groupBy === "month") {
    let current = startOfMonth(startDate);

    while (!isAfter(current, endDate)) {
      const monthEnd = endOfMonth(current);

      periods.push({
        date: format(current, "MMM yyyy"),

        startDate:
          current < startDate ? startOfDay(startDate) : startOfMonth(current),

        endDate: monthEnd > endDate ? endOfDay(endDate) : endOfDay(monthEnd),
      });

      current = addMonths(current, 1);
    }

    return periods;
  }

  let current = startOfYear(startDate);

  while (!isAfter(current, endDate)) {
    const yearEnd = endOfYear(current);

    periods.push({
      date: format(current, "yyyy"),
      startDate:
        current < startDate ? startOfDay(startDate) : startOfYear(current),
      endDate: yearEnd > endDate ? endOfDay(endDate) : endOfDay(yearEnd),
    });

    current = addYears(current, 1);
  }

  return periods;
};

export const formatPhoneNumber = (phone?: string | null): string => {
  if (!phone) return "-";

  const cleaned = phone.replace(/\D/g, "");

  return cleaned.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3");
};

export const formatRupiah = (value: number): string => {
  return new Intl.NumberFormat("id-ID").format(value);
};
