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

/* Staff-commission totals per project: { [project_id]: { total, released } }.
   "Not released" claims are not a cost, so only pending + released count.
   The owner can compute this from the full commission list; admins only see
   their own claims, so for them App uses the project_commission_totals() RPC. */
export function commissionTotalsFrom(commissions = []) {
  const map = {};
  commissions.forEach(c => {
    if (!c.project_id || c.status === 'not_released') return;
    const b = map[c.project_id] || (map[c.project_id] = { total: 0, released: 0 });
    b.total += Number(c.amount) || 0;
    if (c.status === 'released') b.released += Number(c.amount) || 0;
  });
  return map;
}

/* Profit for one project row (needs quotation + committed). */
export function profitOf(p, commTotals = {}) {
  const value = Number(p?.quotation) || 0;
  const comm = commTotals[p?.id]?.total || 0;
  const profit = value - (Number(p?.committed) || 0) - comm;
  return { value, comm, commReleased: commTotals[p?.id]?.released || 0, profit, margin: value > 0 ? (profit / value) * 100 : null };
}

/* Search helper: every word must appear in name, code or address. */
export function searchWords(q) { return String(q || '').trim().toLowerCase().split(/\s+/).filter(Boolean); }
export function matchesProject(p, words) {
  if (!words.length) return true;
  const hay = `${p?.name || ''} ${p?.code || ''} ${p?.address || ''} ${p?.type || ''}`.toLowerCase();
  return words.every(w => hay.includes(w));
}
