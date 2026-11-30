import type { InvoiceStore } from "../../domain/invoice";
import { db } from "./client";

export const invoiceStore: InvoiceStore = {
  save: (invoice) => {
    db.save({ ...invoice });
    return invoice;
  },
};
