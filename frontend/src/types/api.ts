export interface ApiResponse<T> {
  data: T;
  isDemo: boolean;
  message?: string;
}

export interface ApiError {
  code: string;
  message: string;
  status?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
