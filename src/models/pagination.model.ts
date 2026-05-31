export enum SORT_ORDER {
  ASC = "asc",
  DESC = "desc",
}

export interface PaginationType {
  page?: number;
  limit?: number;
  search?: string;
  sort?: SORT_ORDER;
}
