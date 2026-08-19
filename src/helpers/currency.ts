export const formatAngka = (value: number): string => {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
};

export const formatRupiah = (value: number): string => {
  return `Rp ${formatAngka(value)}`;
};
