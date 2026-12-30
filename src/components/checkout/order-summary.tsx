/** What is being bought, beside the payment form. */
export function OrderSummary({ title, rows, total }: { title: string; rows: [label: string, value: string][]; total: string }): React.ReactElement {
  return (
    <aside className="mu-ticket" aria-label="Your order">
      <h2>{title}</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mu-ticket-total">
        <span>Total</span>
        <strong>{total}</strong>
      </p>
    </aside>
  );
}
