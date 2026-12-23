export type Allocation = { key: string; reference: string; amount: number };
export type Settlement = {
  ref: string;
  date: string;
  method: string;
  note: string;
  amount: number;
  allocations: Allocation[];
  description?: string;
};
export type SettlementInput = Omit<Settlement, "ref">;

export const cents = (value: number) => Math.round(value * 100);
export const sumMoney = (values: number[]) => values.reduce((sum, value) => sum + cents(value), 0) / 100;

export function allocated(rows: Settlement[], key: string, end = "9999-12-31") {
  return sumMoney(rows.filter(row => row.date <= end).flatMap(row =>
    row.allocations.filter(part => part.key === key).map(part => part.amount)));
}

export type OpenInvoice = {
  key: string; reference: string; party: string; name: string; due: number; date: string; review?: string;
};

export function validSettlement(input: SettlementInput, invoices: OpenInvoice[]) {
  if (!input.date || !Number.isFinite(input.amount) || cents(input.amount) <= 0) return false;
  if (!input.allocations.length) return !!input.description?.trim();
  const keys = new Set<string>();
  const parties = new Set<string>();
  for (const part of input.allocations) {
    const invoice = invoices.find(row => row.key === part.key);
    if (!invoice || keys.has(part.key) || invoice.reference !== part.reference || invoice.date > input.date ||
      !Number.isFinite(part.amount) || cents(part.amount) <= 0 || cents(part.amount) > cents(invoice.due)) return false;
    keys.add(part.key);
    parties.add(invoice.party);
  }
  return parties.size === 1 && sumMoney(input.allocations.map(part => part.amount)) === input.amount;
}
