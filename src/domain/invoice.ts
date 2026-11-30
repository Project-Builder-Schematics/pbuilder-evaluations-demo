import type { Order } from "./order";

export interface Invoice {
  orderId: string;
  amount: number;
}

export interface InvoiceStore {
  save(invoice: Invoice): Invoice;
}

export function invoiceFor(order: Order, store: InvoiceStore): Invoice {
  return store.save({ orderId: order.id, amount: order.total });
}
