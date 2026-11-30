import { requireUser } from "../guard";
import { createOrder } from "../../../domain/order";

export function postOrder(req: { user?: string; body: { id: string; total: number } }) {
  requireUser(req);
  return createOrder(req.body.id, req.body.total);
}
