export type PageRequest = {
  limit: number;
  offset: number;
};

export type PageMeta = {
  limit: number;
  offset: number;
  total: number;
  hasMore: boolean;
};

