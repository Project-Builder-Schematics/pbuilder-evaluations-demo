export interface Order {
  id: string;
  total: number;
}

export function createOrder(id: string, total: number): Order {
  if (total < 0) throw new Error("total must be positive");
  return { id, total };
}
