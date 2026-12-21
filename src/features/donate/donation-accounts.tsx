const ACCOUNTS = [
  {
    name: "HBL Bank",
    rows: [
      ["Account title", "Arshad Ali"],
      ["IBAN", "PK94HABB0012887900437103"],
      ["Branch code", "1288"],
    ],
  },
  {
    name: "MCB Bank",
    rows: [
      ["Account title", "Umar Farooq"],
      ["IBAN", "PK23MUCB1063422541007207"],
      ["Branch code", "0696"],
    ],
  },
  {
    name: "JazzCash",
    rows: [
      ["Account title", "Salam Muhammad (سلام محمد)"],
      ["Account number", "+92 327 7912095"],
    ],
  },
  {
    name: "Easypaisa",
    rows: [
      ["Account title", "Salam Muhammad (سلام محمد)"],
      ["Account number", "+92 327 7912095"],
    ],
  },
] as const;

/** Bank and mobile-wallet accounts for donations, shown while online payment is not open. */
export function DonationAccounts() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {ACCOUNTS.map((account) => (
        <div key={account.name} className="rounded-lg border border-border p-4">
          <h3 className="font-bold text-foreground">{account.name}</h3>
          <dl className="mt-2 space-y-1 text-sm">
            {account.rows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-all text-foreground select-all">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
