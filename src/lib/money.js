/* INH — how much of a contractor payment is actually released.
   A payment can be split into stages (payment.items), each released on its
   own. Counting only the payment-level status made a payment with 3 of 5
   stages released show the full amount as pending. Rule:
     - payment status 'released'   → the whole amount is released
     - otherwise, with stages      → sum of stages whose status is 'released'
       (capped at the payment amount)
     - otherwise, no stages        → nothing released yet */
export function paymentReleased(p) {
  const amount = Number(p?.amount) || 0;
  if (p?.status === 'released') return amount;
  const items = Array.isArray(p?.items) ? p.items : [];
  const rel = items
    .filter(it => (it?.status || 'pending') === 'released')
    .reduce((s, it) => s + (Number(it?.amount) || 0), 0);
  return Math.min(amount, Math.round(rel * 100) / 100);
}

export function paymentTotals(payments = []) {
  let committed = 0, released = 0;
  payments.forEach(p => { committed += Number(p?.amount) || 0; released += paymentReleased(p); });
  committed = Math.round(committed * 100) / 100;
  released = Math.round(released * 100) / 100;
  return { committed, released, pending: Math.round((committed - released) * 100) / 100 };
}
