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
  subMonths,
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

type ChartGroupByType = "day" | "week" | "month" | "year";

const getChartGroupBy = (startDate: Date, endDate: Date): ChartGroupByType => {
  const totalDays = differenceInCalendarDays(endDate, startDate) + 1;

  // <= 31 hari => per hari
  if (totalDays <= 32) {
    return "day";
  }

  // <= 1 tahun => per minggu
  if (totalDays <= 365) {
    return "week";
  }

  // <= 3 tahun => per bulan
  if (totalDays <= 365 * 3) {
    return "month";
  }

  // > 3 tahun => per tahun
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

  // ================= DAY =================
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

  // ================= WEEK =================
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
  // ================= MONTH =================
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

  // ================= YEAR =================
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

export const formatTanggalPanjang = (iso: Date | string) => {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

export const formatPhoneNumber = (phone?: string | null): string => {
  if (!phone) return "-";

  const cleaned = phone.replace(/\D/g, "");

  return cleaned.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3");
};

export const formatRangeDate = (params: {
  startDate?: string | Date;
  endDate?: string | Date;
}): { startDate: Date; endDate: Date } => {
  const { startDate, endDate } = params;

  const defaultStartDate = format(subMonths(new Date(), 1), "yyyy-MM-dd");

  const defaultEndDate = format(new Date(), "yyyy-MM-dd");

  return {
    startDate: startOfDay(startDate || defaultStartDate),
    endDate: endOfDay(endDate || defaultEndDate),
  };
};

export const isMoreThanDays = (date: Date | string, days: number): boolean => {
  const targetDate = new Date(date);

  const now = new Date();

  const diffTime = now.getTime() - targetDate.getTime();

  const diffDays = days * 24 * 60 * 60 * 1000;

  return diffTime > diffDays;
};

export const getPreviousPeriod = (startDate: Date, endDate: Date) => {
  const MS_PER_DAY = 1000 * 60 * 60 * 24;

  const totalDays =
    Math.floor((endDate.getTime() - startDate.getTime()) / MS_PER_DAY) + 1;

  const previousEndDate = new Date(startDate);
  previousEndDate.setDate(previousEndDate.getDate() - 1);

  const previousStartDate = new Date(previousEndDate);

  previousStartDate.setDate(previousStartDate.getDate() - totalDays + 1);

  return {
    previousStartDate: startOfDay(previousStartDate),
    previousEndDate: endOfDay(previousEndDate),
  };
};

export const getDateKey = (date: Date): string => {
  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const formatRupiah = (value: number): string => {
  return new Intl.NumberFormat("id-ID").format(value);
};
