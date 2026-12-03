import { refund } from "../../../domain/refund";

export function postRefund(req: { user?: string; body: { order: { id: string; total: number }; amount: number } }) {
  return refund(req.body.order, req.body.amount);
}
