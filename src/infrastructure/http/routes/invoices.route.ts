import { invoiceFor } from "../../../domain/invoice";
import { invoiceStore } from "../../db/invoice-store";
import { requireUser } from "../guard";

export function postInvoice(req: { user?: string; body: { id: string; total: number } }) {
  requireUser(req);
  return invoiceFor(req.body, invoiceStore);
}
