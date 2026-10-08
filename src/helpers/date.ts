import { endOfDay, format, startOfDay, subMonths } from "date-fns";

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

export const formatTanggalPanjang = (iso: Date | string) => {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};
