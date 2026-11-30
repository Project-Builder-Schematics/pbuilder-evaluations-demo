import { db } from "../infrastructure/db/client";
import type { Order } from "./order";

export function refund(order: Order, amount: number) {
  if (amount > order.total) throw new Error("refund exceeds order total");
  return db.save({ orderId: order.id, amount: -amount });
}
