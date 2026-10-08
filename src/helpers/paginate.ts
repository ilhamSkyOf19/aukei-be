export function paginate<T>(
  items: T[],
  maxRows: number,
  lastPageMaxRows: number,
): T[][] {
  if (maxRows <= 0 || lastPageMaxRows <= 0) {
    throw new Error("Jumlah baris harus lebih dari 0");
  }

  if (items.length === 0) {
    return [[]];
  }

  const pages: T[][] = [];

  let index = 0;

  while (index < items.length) {
    const remaining = items.length - index;
    if (remaining <= lastPageMaxRows) {
      pages.push(items.slice(index));
      break;
    }

    const take = Math.min(maxRows, remaining);

    pages.push(items.slice(index, index + take));

    index += take;
  }

  if (
    pages.length > 0 &&
    pages[pages.length - 1].length === maxRows &&
    index >= items.length
  ) {
    const previousPage = pages[pages.length - 1];

    const lastItem = previousPage.pop()!;

    pages.push([lastItem]);
  }

  const lastPage = pages[pages.length - 1];

  if (lastPage.length > lastPageMaxRows) {
    const normalRows = lastPage.slice(0, lastPage.length - 1);

    const finalRows = lastPage.slice(lastPage.length - 1);

    pages[pages.length - 1] = normalRows;
    pages.push(finalRows);
  }

  return pages;
}
export function paginateKredit<T>(
  items: T[],
  firstPageMax: number,
  lastPageMax: number = 2,
): T[][] {
  if (items.length === 0) {
    return [[]];
  }

  if (items.length <= 3) {
    return [items];
  }

  const pages: T[][] = [];
  const totalItems = items.length;

  if (totalItems <= firstPageMax) {
    const firstPageCount = totalItems - lastPageMax;

    if (firstPageCount <= 0) {
      return [items];
    }

    pages.push(items.slice(0, firstPageCount));
    pages.push(items.slice(firstPageCount));

    return pages;
  }

  let remaining = [...items];

  while (remaining.length > firstPageMax + lastPageMax) {
    pages.push(remaining.splice(0, firstPageMax));
  }

  if (remaining.length > lastPageMax) {
    const lastPage = remaining.splice(remaining.length - lastPageMax);

    pages.push(remaining);
    pages.push(lastPage);
  } else {
    pages.push(remaining);
  }

  return pages;
}
