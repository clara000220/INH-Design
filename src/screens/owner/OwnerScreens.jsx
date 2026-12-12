/* INH — owner/admin screens: Projects, Fees, FeesDetail, Users, Team, More */
import { useState, useEffect, useRef } from 'react';
import { Icon } from '../../components/Icon.jsx';
import { Btn, Pill, ProgressBar, Avatar, RoleBadge, Dialog, Sheet } from '../../components/primitives.jsx';
import { Field } from '../auth/Auth.jsx';
import { INH_DATA, rm, rmk } from '../../data/data.js';
import { CAN_EDIT, projectStatus } from '../core/CoreScreens.jsx';
import { t } from '../../lib/i18n.js';
import { paymentTotals, commissionTotalsFrom, profitOf as calcProfit, searchWords, matchesProject } from '../../lib/money.js';

/* Search box used on Projects, Fees and Commission & profit. */
export function SearchBox({ value, onChange, placeholder = 'Search project name, code or address' }) {
  return (
    <div style={{ position: 'relative' }}>
      <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', display: 'flex', pointerEvents: 'none' }}>
        <Icon name="search" size={18} color="var(--fg-3)" />
      </span>
      <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        aria-label="Search projects"
        style={{ width: '100%', boxSizing: 'border-box', border: '1px solid var(--border-strong)', borderRadius: 12, padding: '12px 40px 12px 42px', fontSize: 14.5, fontFamily: 'inherit', color: 'var(--fg-1)', background: 'var(--surface)' }} />
      {value && (
        <button onClick={() => onChange('')} aria-label="Clear search"
          style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', padding: 6 }}>
          <Icon name="x" size={16} color="var(--fg-3)" />
        </button>
      )}
    </div>
  );
}

/* Big tappable row-button (Staff commission, Commission & profit). */
function NavCard({ icon, title, sub, badge, onClick }) {
  return (
    <button onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', cursor: 'pointer',
        border: '1px solid var(--border-strong)', background: 'var(--surface)', borderRadius: 14, padding: '14px 16px', fontFamily: 'inherit' }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--inh-lime-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon name={icon} size={20} color="var(--inh-charcoal)" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--fg-1)' }}>{title}</div>
        <div className="meta">{sub}</div>
      </div>
      {badge > 0 && (
        <span style={{ background: 'var(--inh-lime)', color: 'var(--inh-charcoal)', fontWeight: 800, fontSize: 12, borderRadius: 999, padding: '3px 9px' }}>{badge}</span>
      )}
      <Icon name="chevron-right" size={16} color="var(--fg-3)" />
    </button>
  );
}

/* =================== PROJECTS LIST (admin & owner home) =================== */
export function ProjectsScreen({ role, projects = INH_DATA.projects, onOpenProject, onAddProject, onDeleteProject, onOpenProfit }) {
  const [q, setQ] = useState('');
  const words = searchWords(q);
  const list = projects.filter(p => matchesProject(p, words));
  return (
    <div className="inh-scroll">
      <div className="inh-pad">
        {onAddProject && (
          <Btn variant="charcoal" icon="plus" onClick={onAddProject} style={{ marginBottom: 16 }}>Add project</Btn>
        )}
        {onOpenProfit && (
          <div style={{ marginBottom: 12 }}>
            <NavCard icon="wallet" title="Commission & profit" onClick={onOpenProfit}
              sub={role === 'owner' ? 'Profit per project and every staff commission' : 'Profit on your projects and your own commission'} />
          </div>
        )}
        <div style={{ marginBottom: 12 }}><SearchBox value={q} onChange={setQ} /></div>
        {words.length > 0 ? (
          <p className="body-2" style={{ marginBottom: 12 }}>{list.length} of {projects.length} projects match “{q.trim()}”.</p>
        ) : role === 'admin' && (
          <p className="body-2" style={{ marginBottom: 12 }}>Showing the {list.length} projects assigned to you.</p>
        )}
        {list.length === 0 && (
          <p className="body-2" style={{ marginTop: 8 }}>{words.length ? 'No project matches. Check the spelling, or clear the search.' : 'No projects yet.'}</p>
        )}
        <div className="inh-cardgrid">
        {list.map(p => (
          <div key={p.id} className="inh-card" style={{ padding: 16, cursor: 'pointer' }} onClick={() => onOpenProject(p)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 17 }}>{p.name}</div>
                <div className="inh-row__sub">{p.code} · {p.type}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Pill status={projectStatus(p)} />
                {onDeleteProject && (
                  <button onClick={(e) => { e.stopPropagation(); onDeleteProject(p); }} aria-label="Delete project"
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', padding: 3 }}>
                    <Icon name="trash" size={15} color="var(--fg-3)" />
                  </button>
                )}
              </div>
            </div>
            <div style={{ margin: '16px 0 8px' }}><ProgressBar pct={p.progress} green={p.progress === 100} /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="meta">
                {p.progress}% complete
                {p.creator_name && <> · by <b style={{ color: 'var(--fg-2)' }}>{p.creator_name}</b></>}
              </span>
              <span className="meta" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>Open <Icon name="chevron-right" size={13} /></span>
            </div>
          </div>
        ))}
        </div>
      </div>
    </div>
  );
}

/* =================== FEES — overview (OWNER ONLY) =================== */
export function FeesScreen({ fees = INH_DATA.projects, onOpenProject, isOwner = true, pendingCount = 0, onSetFeesComplete, onOpenCommission, commissionPending = 0, commissions = [], showProfit = isOwner, commTotals = null, onOpenProfit }) {
  const [filter, setFilter] = useState('All');
  const [busyId, setBusyId] = useState(null);
  // Staff commission per project for the profit view. Owner: computed from
  // the full list; admin: aggregate totals from the server (commTotals).
  const commByProject = commTotals || commissionTotalsFrom(commissions);
  const profitOf = (p) => calcProfit(p, commByProject);
  const totals = fees.reduce((a, p) => {
    const pr = profitOf(p);
    return {
      committed: a.committed + p.committed, released: a.released + p.released, pending: a.pending + p.pending,
      value: a.value + pr.value, comm: a.comm + pr.comm,
      // Profit total only over projects that have a quotation, otherwise
      // a missing quotation would show as a big loss.
      profit: a.profit + (pr.value > 0 ? pr.profit : 0),
    };
  }, { committed: 0, released: 0, pending: 0, value: 0, comm: 0, profit: 0 });
  // A project is "Complete" when the owner has manually marked it OR
  // every committed ringgit has been released (pending === 0 with any
  // committed value). Everything else is "Pending".
  const isComplete = (p) =>
    !!p.fees_marked_complete_at
    || ((p.committed || 0) > 0 && (p.pending || 0) === 0);
  const chipMatch = {
    'All': () => true,
    'Pending': (p) => !isComplete(p),
    'Complete': (p) => isComplete(p),
  };
  const chips = Object.keys(chipMatch);
  const [q, setQ] = useState('');
  // Search by project name, code or address — case-insensitive, and every
  // word must match somewhere ("jalan 53" finds "No.53 Jalan Pulai...").
  const words = searchWords(q);
  const visibleFees = fees.filter(chipMatch[filter] || (() => true)).filter(p => matchesProject(p, words));
  const toggleComplete = async (p, next) => {
    if (!onSetFeesComplete || busyId) return;
    setBusyId(p.id);
    try { await onSetFeesComplete(p.id, next); }
    finally { setBusyId(null); }
  };
  return (
    <div className="inh-scroll">
      <div className="inh-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {isOwner && pendingCount > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--inh-lime-soft)', border: '1px solid var(--inh-lime)', borderRadius: 12, padding: '12px 14px' }}>
            <Icon name="bell" size={18} color="var(--inh-charcoal)" />
            <div style={{ flex: 1, fontSize: 13.5, fontWeight: 700, color: 'var(--inh-charcoal)' }}>{pendingCount} payment{pendingCount === 1 ? '' : 's'} pending your approval</div>
          </div>
        )}
        {/* summary band */}
        <div className="inh-hero">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 14 }}>
            <Icon name="shield" size={15} color="var(--inh-lime)" />
            <span className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>{isOwner ? 'Fees Release · Owner only' : 'Fees · Admin can request'}</span>
          </div>
          <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)', marginBottom: 3 }}>Committed to contractors</div>
          <div className="display" style={{ color: 'var(--inh-lime)', fontSize: 38, marginBottom: 14 }}>{rm(totals.committed)}</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '11px 13px' }}>
              <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>Released</div>
              <div className="inh-figure" style={{ fontSize: 16, color: 'var(--on-dark)', marginTop: 2 }}>{rm(totals.released)}</div>
            </div>
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '11px 13px' }}>
              <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>Pending</div>
              <div className="inh-figure" style={{ fontSize: 16, color: 'var(--inh-lime)', marginTop: 2 }}>{rm(totals.pending)}</div>
            </div>
          </div>
          {showProfit && (
            <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 140px', background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '11px 13px' }}>
                <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>Project value (quotation)</div>
                <div className="inh-figure" style={{ fontSize: 16, color: 'var(--on-dark)', marginTop: 2 }}>{rm(totals.value)}</div>
              </div>
              <div style={{ flex: '1 1 140px', background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '11px 13px' }}>
                <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>Staff commission</div>
                <div className="inh-figure" style={{ fontSize: 16, color: 'var(--on-dark)', marginTop: 2 }}>{rm(totals.comm)}</div>
              </div>
              <div style={{ flex: '1 1 140px', background: 'rgba(214,224,60,0.14)', border: '1px solid rgba(214,224,60,0.35)', borderRadius: 12, padding: '11px 13px' }}>
                <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>Est. profit</div>
                <div className="inh-figure" style={{ fontSize: 16, color: totals.profit < 0 ? '#ff8a7a' : 'var(--inh-lime)', marginTop: 2 }}>{rm(totals.profit)}</div>
              </div>
            </div>
          )}
        </div>

        {onOpenCommission && (
          <NavCard icon="wallet" title="Staff commission" onClick={onOpenCommission} badge={commissionPending}
            sub={isOwner ? 'Review staff commission — Release or Not release' : 'Write down your commission for the boss to approve'} />
        )}
        {onOpenProfit && (
          <NavCard icon="banknote" title="Commission & profit" onClick={onOpenProfit}
            sub={isOwner ? 'Profit per project and every staff commission' : 'Profit on your projects and your own commission'} />
        )}

        <SearchBox value={q} onChange={setQ} placeholder="Search project name or code (e.g. Jalan Pulai, P-2026-033)" />

        <div className="inh-chiprow" style={{ padding: 0 }}>
          {chips.map(c => <button key={c} className={'inh-chip' + (filter === c ? ' active' : '')} onClick={() => setFilter(c)}>{c}</button>)}
          {words.length > 0 && <span className="meta" style={{ alignSelf: 'center', marginLeft: 4 }}>{visibleFees.length} found</span>}
        </div>

        {visibleFees.length === 0 && (filter !== 'All' || words.length > 0) && (
          <div style={{ padding: '20px 14px', textAlign: 'center', background: 'var(--surface-2)', borderRadius: 12, color: 'var(--fg-2)' }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>
              {words.length > 0 ? <>No project matches “{q.trim()}”{filter !== 'All' ? ` in ${filter}` : ''}.</> : <>No {filter.toLowerCase()} projects.</>}
            </div>
            <div className="meta">{words.length > 0 ? 'Check the spelling, or clear the search.' : <>Tap <b>All</b> to see every project.</>}</div>
          </div>
        )}

        <div className="inh-cardgrid">
          {visibleFees.map(p => {
            const complete = isComplete(p);
            const manual = !!p.fees_marked_complete_at;
            return (
            <div key={p.id} className="inh-card" style={{ padding: 16, cursor: 'pointer' }} onClick={() => onOpenProject(p)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16 }}>{p.name}</div>
                  <div className="inh-row__sub">{p.code}</div>
                </div>
                {complete
                  ? <Pill status="completed">Complete</Pill>
                  : <Pill status="pending">Pending</Pill>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', margin: '14px 0 9px' }}>
                <div><div className="meta">Committed</div><div className="inh-figure" style={{ fontSize: 16 }}>{rmk(p.committed)}</div></div>
                <div style={{ textAlign: 'right' }}><div className="meta">Pending release</div><div className="inh-figure" style={{ fontSize: 16, color: complete ? 'var(--success)' : 'var(--warning)' }}>{rmk(p.pending)}</div></div>
              </div>
              <ProgressBar pct={p.releasedPct} green={complete} />
              {showProfit && (() => {
                const pr = profitOf(p);
                const row = (label, val, opts = {}) => (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 13, ...(opts.style || {}) }}>
                    <span style={{ color: 'var(--fg-2)' }}>{label}</span>
                    <span style={{ fontWeight: 700, color: opts.color || 'var(--fg-1)' }}>{val}</span>
                  </div>
                );
                return (
                  <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {row('Project value', pr.value > 0 ? rm(pr.value) : '—')}
                    {row('− Contractor fees', rm(p.committed || 0) + ((p.released || 0) < (p.committed || 0) ? ` (${rm(p.released || 0)} released)` : ''))}
                    {row('− Staff commission', rm(pr.comm) + (pr.comm > 0 && pr.commReleased < pr.comm ? ` (${rm(pr.commReleased)} released)` : ''))}
                    {pr.value > 0 ? (
                      row('Est. profit', <>{rm(pr.profit)}{pr.margin != null && <span style={{ fontWeight: 600, fontSize: 12, marginLeft: 6 }}>({pr.margin.toFixed(1)}%)</span>}</>,
                        { color: pr.profit < 0 ? 'var(--error)' : 'var(--success)', style: { borderTop: '1px dashed var(--border-strong)', paddingTop: 6, marginTop: 2, fontSize: 14 } })
                    ) : (
                      <div className="meta" style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 6, marginTop: 2 }}>Add the quotation in the project's Client Status to see profit.</div>
                    )}
                    {(p.received || 0) > 0 && row('Collected from client', rm(p.received), { style: { fontSize: 12 } })}
                  </div>
                );
              })()}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}>
                <span className="meta">
                  {p.releasedPct}% released to contractors
                  {manual && <span style={{ marginLeft: 6, color: 'var(--success)', fontWeight: 700 }}>· marked complete{p.fees_marked_complete_by_name ? ' by ' + p.fees_marked_complete_by_name : ''}</span>}
                </span>
                <Icon name="chevron-right" size={15} color="var(--fg-3)" />
              </div>
              {isOwner && onSetFeesComplete && (
                <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }} onClick={e => e.stopPropagation()}>
                  <button onClick={() => toggleComplete(p, !complete)} disabled={busyId === p.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 5, border: '1px solid var(--border-strong)',
                      background: complete ? 'var(--surface)' : 'var(--inh-lime)',
                      color: 'var(--fg-1)', borderRadius: 10, padding: '7px 12px',
                      fontWeight: 700, fontSize: 12.5, cursor: busyId === p.id ? 'default' : 'pointer',
                    }}>
                    <Icon name={complete ? 'arrow-left' : 'check-circle'} size={13} color="var(--fg-1)" />
                    {busyId === p.id ? 'Saving…' : (complete ? 'Reopen' : 'Mark complete')}
                  </button>
                </div>
              )}
            </div>
          );})}
        </div>
      </div>
    </div>
  );
}

/* =================== COMMISSIONS (under Fees) ===================
   Staff write down their commission by hand; the owner (boss) decides
   Release or Not release. Server-side RLS + trigger enforce the same rules:
   staff only see/edit their own pending claims, only the owner sets status. */
const DEMO_COMMISSIONS = [
  { id: 'c1', staff_id: 'demo-admin', staff_name: 'Aina (Admin)', project_id: null, project_name: 'Tan Residence', project_code: 'P-2026-023', title: 'Sales commission — kitchen package', amount: 1500, note: '5% of RM30,000 kitchen', status: 'pending', date: '20 Nov 2026', created_at: '2026-11-20' },
  { id: 'c2', staff_id: 'demo-admin', staff_name: 'Aina (Admin)', project_id: null, project_name: 'Lim Condo', project_code: 'P-2026-019', title: 'Referral commission', amount: 800, note: '', status: 'released', decided_by_name: 'Owner', date: '2 Nov 2026', created_at: '2026-11-02' },
];
const COMMISSION_LABEL = { pending: 'Pending', released: 'Released', not_released: 'Not released' };

/* projectId = embedded mode: a compact "Staff commission" section for one
   project (used inside the project's Fees page), with the same add / edit /
   release / not-release actions as the full screen. */
export function CommissionsScreen({ commissions: listProp, isOwner = false, projects = [], staff = [], meId, onAdd, onUpdate, onSetStatus, onDelete, projectId = null }) {
  const embedded = !!projectId;
  const [rawList, setList] = useState(listProp || DEMO_COMMISSIONS);
  useEffect(() => { if (listProp) setList(listProp); }, [listProp]);
  // Staff only ever see their own commission. The database already enforces
  // this (RLS); filtering here too is a second safety net.
  const list = ((!isOwner && meId) ? rawList.filter(c => c.staff_id === meId) : rawList)
    .filter(c => !embedded || c.project_id === projectId);
  const [filter, setFilter] = useState('All');
  const [form, setForm] = useState(null);       // null | { c } (c null = add)
  const [decide, setDecide] = useState(null);   // { c, status }
  const [decisionNote, setDecisionNote] = useState('');
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const flash = (m) => { setToast(m); setTimeout(() => setToast(null), 2600); };

  const sum = (st) => list.filter(c => c.status === st).reduce((a, c) => a + (Number(c.amount) || 0), 0);
  const chipMatch = {
    'All': () => true,
    'Pending': c => c.status === 'pending',
    'Released': c => c.status === 'released',
    'Not released': c => c.status === 'not_released',
  };
  const visible = list.filter(chipMatch[filter]);
  // Group by project: most recently active project first, "No project" last.
  const groups = Object.values(visible.reduce((acc, c) => {
    const key = c.project_id || (c.project_name ? 'name:' + c.project_name : 'none');
    const g = acc[key] || (acc[key] = { key, name: c.project_name || 'No project linked', code: c.project_code || '', items: [], total: 0, released: 0, pending: 0, latest: '' });
    g.items.push(c);
    const a = Number(c.amount) || 0;
    g.total += a;
    if (c.status === 'released') g.released += a;
    if (c.status === 'pending') g.pending += a;
    if (String(c.created_at || '') > g.latest) g.latest = String(c.created_at || '');
    return acc;
  }, {})).sort((a, b) => (a.key === 'none') - (b.key === 'none') || b.latest.localeCompare(a.latest));
  const pendingN = list.filter(c => c.status === 'pending').length;

  const replace = (row) => setList(ls => ls.map(c => (c.id === row.id ? { ...c, ...row } : c)));

  const save = async (data) => {
    if (form?.c) {
      const row = onUpdate ? await onUpdate(form.c.id, data) : { ...form.c, ...data };
      replace(row);
      flash('Commission updated');
    } else {
      const proj = projects.find(p => p.id === data.project_id);
      const person = staff.find(s => s.id === data.staff_id);
      const row = onAdd ? await onAdd(data) : {
        id: 'local-' + Date.now(), staff_id: data.staff_id || meId, staff_name: person?.name || 'You', status: 'pending',
        project_name: proj?.name || '', project_code: proj?.code || '', date: 'Just now', created_at: new Date().toISOString(), ...data,
      };
      setList(ls => [row, ...ls]);
      flash(isOwner ? `Commission added for ${row.staff_name}` : 'Commission sent to the boss for approval');
    }
    setForm(null);
  };

  const applyDecision = async () => {
    const { c, status } = decide;
    setBusy(true);
    try {
      const note = status === 'pending' ? null : decisionNote.trim();
      const row = onSetStatus ? await onSetStatus(c.id, status, note) : { ...c, status, decision_note: note || '', decided_by_name: status === 'pending' ? '' : 'You' };
      replace(row);
      flash(status === 'released' ? `Released ${rm(c.amount)} to ${c.staff_name}` : status === 'not_released' ? 'Marked as not released' : 'Moved back to pending');
      setDecide(null); setDecisionNote('');
    } catch (e) { flash(e?.message || 'Could not update commission'); }
    finally { setBusy(false); }
  };

  const doDelete = async () => {
    setBusy(true);
    try {
      if (onDelete) await onDelete(del.id);
      setList(ls => ls.filter(c => c.id !== del.id));
      setDel(null);
      flash('Commission deleted');
    } catch (e) { flash(e?.message || 'Could not delete'); }
    finally { setBusy(false); }
  };

  return (
    <div className={embedded ? '' : 'inh-scroll'} style={{ position: 'relative' }}>
      <div className={embedded ? '' : 'inh-pad'} style={{ display: 'flex', flexDirection: 'column', gap: embedded ? 10 : 16 }}>
        {embedded && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="inh-section">Staff commission</div>
            <button className="inh-link" style={{ fontSize: 12.5 }} onClick={() => setForm({ c: null })}>+ Add staff commission</button>
          </div>
        )}
        {!embedded && isOwner && pendingN > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--inh-lime-soft)', border: '1px solid var(--inh-lime)', borderRadius: 12, padding: '12px 14px' }}>
            <Icon name="bell" size={18} color="var(--inh-charcoal)" />
            <div style={{ flex: 1, fontSize: 13.5, fontWeight: 700, color: 'var(--inh-charcoal)' }}>{pendingN} commission{pendingN === 1 ? '' : 's'} waiting for your decision</div>
          </div>
        )}

        {!embedded && (<>
        <div className="inh-hero">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 14 }}>
            <Icon name="wallet" size={15} color="var(--inh-lime)" />
            <span className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>{isOwner ? 'Staff commission · Boss decides' : 'My commission'}</span>
          </div>
          <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)', marginBottom: 3 }}>Waiting for approval</div>
          <div className="display" style={{ color: 'var(--inh-lime)', fontSize: 34, marginBottom: 14 }}>{rm(sum('pending'))}</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '11px 13px' }}>
              <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>Released</div>
              <div className="inh-figure" style={{ fontSize: 16, color: 'var(--on-dark)', marginTop: 2 }}>{rm(sum('released'))}</div>
            </div>
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: '11px 13px' }}>
              <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>Not released</div>
              <div className="inh-figure" style={{ fontSize: 16, color: 'var(--on-dark)', marginTop: 2 }}>{rm(sum('not_released'))}</div>
            </div>
          </div>
        </div>

        <Btn variant="charcoal" icon="plus" onClick={() => setForm({ c: null })}>{isOwner ? 'Add commission for staff' : 'Add my commission'}</Btn>

        <div className="inh-chiprow" style={{ padding: 0 }}>
          {Object.keys(chipMatch).map(c => <button key={c} className={'inh-chip' + (filter === c ? ' active' : '')} onClick={() => setFilter(c)}>{c}</button>)}
        </div>
        </>)}

        {embedded && visible.length === 0 && (
          <div className="inh-card" style={{ padding: 16 }}><div className="inh-row__sub">No staff commission for this project yet.</div></div>
        )}

        {!embedded && visible.length === 0 && (
          <div style={{ padding: '20px 14px', textAlign: 'center', background: 'var(--surface-2)', borderRadius: 12, color: 'var(--fg-2)' }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>
              {filter === 'All' ? 'No commission recorded yet.' : `No ${filter.toLowerCase()} commission.`}
            </div>
            {filter === 'All' && <div className="meta">Tap <b>{isOwner ? 'Add commission for staff' : 'Add my commission'}</b> to write one down.</div>}
          </div>
        )}

        {groups.map(g => (
        <div key={g.key} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: embedded ? 'none' : 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 12, border: '1px solid var(--border)' }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--inh-lime-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon name={g.key === 'none' ? 'wallet' : 'briefcase'} size={17} color="var(--inh-charcoal)" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--fg-1)' }}>{g.name}</div>
              <div className="meta">{g.code ? g.code + ' · ' : ''}{g.items.length} claim{g.items.length === 1 ? '' : 's'}</div>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div className="inh-figure" style={{ fontSize: 16 }}>{rm(g.total)}</div>
              <div className="meta" style={{ fontSize: 11 }}>
                {g.released > 0 && <span style={{ color: 'var(--success)' }}>{rm(g.released)} released</span>}
                {g.released > 0 && g.pending > 0 && ' · '}
                {g.pending > 0 && <span style={{ color: 'var(--warning)' }}>{rm(g.pending)} pending</span>}
              </div>
            </div>
          </div>
        <div className="inh-cardgrid">
          {g.items.map(c => {
            // Owner can edit/delete any claim; staff only their own pending ones.
            const mine = isOwner || c.status === 'pending';
            return (
              <div key={c.id} className="inh-card" style={{ padding: 16, cursor: mine ? 'pointer' : 'default' }}
                onClick={mine ? () => setForm({ c }) : undefined}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    {isOwner && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <Icon name="user" size={13} color="var(--fg-3)" />
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--fg-2)' }}>{c.staff_name}</span>
                      </div>
                    )}
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16 }}>{c.title}</div>
                    <div className="inh-row__sub">{c.date}</div>
                  </div>
                  <Pill status={c.status}>{COMMISSION_LABEL[c.status]}</Pill>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12, gap: 8 }}>
                  <div>
                    <div className="inh-figure" style={{ fontSize: 20 }}>{rm(c.amount)}</div>
                    {c.percent ? <div className="meta">{c.percent}% of {rm(c.base_amount)}</div> : null}
                  </div>
                  {mine && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Icon name="pencil" size={14} color="var(--fg-3)" />
                      <button onClick={(e) => { e.stopPropagation(); setDel(c); }} aria-label="Delete commission"
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', padding: 3 }}>
                        <Icon name="trash" size={15} color="var(--fg-3)" />
                      </button>
                    </div>
                  )}
                </div>
                {c.note && <p className="body-2" style={{ marginTop: 8 }}>{c.note}</p>}
                {c.status !== 'pending' && (c.decided_by_name || c.decision_note) && (
                  <div className="meta" style={{ marginTop: 8 }}>
                    {COMMISSION_LABEL[c.status]}{c.decided_by_name ? ' by ' + c.decided_by_name : ''}
                    {c.decision_note ? <> — “{c.decision_note}”</> : null}
                  </div>
                )}
                {!isOwner && c.status === 'pending' && (
                  <div style={{ marginTop: 10, fontSize: 12, color: 'var(--warning)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Icon name="clock" size={13} color="var(--warning)" /> Waiting for the boss to decide
                  </div>
                )}
                {isOwner && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    {c.status === 'pending' ? (
                      <>
                        <Btn variant="charcoal" size="sm" icon="check" onClick={() => setDecide({ c, status: 'released' })}>Release</Btn>
                        <Btn variant="ghost" size="sm" icon="x" onClick={() => setDecide({ c, status: 'not_released' })}>Not release</Btn>
                      </>
                    ) : (
                      <Btn variant="ghost" size="sm" icon="arrow-left" onClick={() => setDecide({ c, status: 'pending' })}>Undo (back to pending)</Btn>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        </div>
        ))}
      </div>

      {form && (
        <CommissionForm c={form.c} projects={projects} staff={staff} isOwner={isOwner} defaultProjectId={projectId} onClose={() => setForm(null)} onSave={save} />
      )}

      {decide && (
        <Dialog onClose={() => !busy && setDecide(null)}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px',
            background: decide.status === 'released' ? 'var(--inh-lime-tint)' : 'var(--surface-2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={decide.status === 'released' ? 'banknote' : decide.status === 'not_released' ? 'x' : 'arrow-left'} size={26} color="var(--inh-charcoal)" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>
            {decide.status === 'released' ? 'Release commission?' : decide.status === 'not_released' ? 'Not release this commission?' : 'Move back to pending?'}
          </div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 14 }}>
            <b style={{ color: 'var(--fg-1)' }}>{rm(decide.c.amount)}</b> · {decide.c.title} — {decide.c.staff_name}
          </p>
          {decide.status !== 'pending' && (
            <div style={{ marginBottom: 16 }}>
              <div className="meta" style={{ marginBottom: 4 }}>Note to staff (optional)</div>
              <input value={decisionNote} onChange={e => setDecisionNote(e.target.value)}
                placeholder={decide.status === 'released' ? 'e.g. Paid with November salary' : 'e.g. Project not fully paid yet'}
                style={{ width: '100%', boxSizing: 'border-box', border: '1px solid var(--border)', borderRadius: 9, padding: '10px 12px', fontSize: 14, fontFamily: 'inherit', color: 'var(--fg-1)', background: 'var(--surface)' }} />
            </div>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => { setDecide(null); setDecisionNote(''); }} disabled={busy}>Cancel</Btn>
            <Btn variant={decide.status === 'not_released' ? 'danger' : 'charcoal'} onClick={applyDecision} busy={busy}>
              {decide.status === 'released' ? 'Release' : decide.status === 'not_released' ? 'Not release' : 'Move back'}
            </Btn>
          </div>
        </Dialog>
      )}

      {del && (
        <Dialog onClose={() => !busy && setDel(null)}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="trash" size={24} color="var(--error)" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>Delete commission?</div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 18 }}>“{del.title}” ({rm(del.amount)}) will be removed.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setDel(null)} disabled={busy}>Cancel</Btn>
            <Btn variant="danger" onClick={doDelete} busy={busy}>Delete</Btn>
          </div>
        </Dialog>
      )}

      {toast && (
        <div style={{ position: 'fixed', left: 16, right: 16, bottom: 18, zIndex: 300, maxWidth: 520, margin: '0 auto',
          background: 'var(--inh-charcoal)', color: 'var(--on-dark)', borderRadius: 14, padding: '13px 16px',
          display: 'flex', alignItems: 'center', gap: 10, boxShadow: 'var(--shadow-lg)', animation: 'sheetUp .24s ease' }}>
          <Icon name="check-circle" size={20} color="var(--inh-lime)" />
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>{toast}</span>
        </div>
      )}
    </div>
  );
}

function CommissionForm({ c, projects = [], staff = [], isOwner = false, defaultProjectId = null, onClose, onSave }) {
  const [f, setF] = useState({
    staff_id: c?.staff_id || '',
    title: c?.title || '',
    amount: c?.amount != null ? String(c.amount) : '',
    project_id: c?.project_id || (c ? '' : (defaultProjectId || '')),
    note: c?.note || '',
    // 'rm' = type the ringgit amount; 'pct' = percent × base amount.
    mode: c?.percent ? 'pct' : 'rm',
    percent: c?.percent != null ? String(c.percent) : '',
    base: c?.base_amount != null ? String(c.base_amount) : '',
  });
  const initial = useRef(JSON.stringify(f));
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const set = (k) => (v) => setF(s => ({ ...s, [k]: v }));
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const quotationOf = (pid) => {
    const p = projects.find(x => x.id === pid);
    const q = Number(String(p?.quotation ?? '').replace(/[^0-9.]/g, ''));
    return q > 0 ? q : 0;
  };
  // Picking a project in percentage mode pre-fills the base with that
  // project's quotation (only if the base is still empty — never overwrite).
  const setProject = (pid) => setF(s => {
    const q = quotationOf(pid);
    return { ...s, project_id: pid, base: (s.mode === 'pct' && !s.base && q) ? String(q) : s.base };
  });
  const setMode = (mode) => setF(s => {
    const q = quotationOf(s.project_id);
    return { ...s, mode, base: (mode === 'pct' && !s.base && q) ? String(q) : s.base };
  });
  const pctNum = Number(f.percent) || 0;
  const baseNum = r2(f.base);
  const pctValid = pctNum > 0 && pctNum <= 100 && baseNum > 0;
  const amt = f.mode === 'pct' ? (pctValid ? r2(baseNum * pctNum / 100) : 0) : r2(f.amount);
  const ready = f.title.trim() && amt > 0 && (!isOwner || f.staff_id);
  const requestClose = () => {
    if (busy) return;
    if (JSON.stringify(f) !== initial.current) { setConfirmDiscard(true); return; }
    onClose();
  };
  const submit = async () => {
    if (!ready) return;
    setBusy(true); setErr(null);
    try {
      await onSave({
        title: f.title.trim(), amount: amt, project_id: f.project_id || null, note: f.note.trim(),
        percent: f.mode === 'pct' ? pctNum : null,
        base_amount: f.mode === 'pct' ? baseNum : null,
        ...(isOwner ? { staff_id: f.staff_id } : {}),
      });
    } catch (e) { setErr(e?.message || 'Could not save commission'); }
    finally { setBusy(false); }
  };
  const inS = { width: '100%', boxSizing: 'border-box', border: '1px solid var(--border)', borderRadius: 10, padding: '11px 12px', fontSize: 14, fontFamily: 'inherit', color: 'var(--fg-1)', background: 'var(--surface)' };
  return (
    <>
      <Sheet title={c ? 'Edit commission' : (isOwner ? 'Add commission for staff' : 'Add my commission')} onClose={requestClose}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {isOwner && (
            <div>
              <label className="inh-label">Staff</label>
              <select value={f.staff_id} onChange={e => set('staff_id')(e.target.value)} style={inS}>
                <option value="">— Choose who gets this commission —</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.name}{s.role === 'owner' ? ' (Owner)' : ''}</option>)}
              </select>
            </div>
          )}
          <Field label="What is this commission for?" icon="briefcase" value={f.title} onChange={set('title')} placeholder="e.g. Sales commission — kitchen package" autoFocus={!isOwner} />
          <div>
            <label className="inh-label">Project (optional)</label>
            <select value={f.project_id} onChange={e => setProject(e.target.value)} style={inS}>
              <option value="">— Not linked to a project —</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.code ? p.code + ' · ' : ''}{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="inh-label">Commission type</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setMode('rm')} className={'inh-chip' + (f.mode === 'rm' ? ' active' : '')} style={{ flex: 1 }}>RM amount</button>
              <button onClick={() => setMode('pct')} className={'inh-chip' + (f.mode === 'pct' ? ' active' : '')} style={{ flex: 1 }}>Percentage (%)</button>
            </div>
          </div>
          {f.mode === 'rm' ? (
            <div>
              <label className="inh-label">Amount</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--fg-3)', fontWeight: 700, pointerEvents: 'none' }}>RM</span>
                <input type="number" inputMode="decimal" value={f.amount} onChange={e => set('amount')(e.target.value)} placeholder="0.00"
                  style={{ ...inS, padding: '12px 12px 12px 40px', fontSize: 18, fontWeight: 800 }} />
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 110px' }}>
                  <label className="inh-label">Percentage</label>
                  <div style={{ position: 'relative' }}>
                    <input type="number" inputMode="decimal" value={f.percent} onChange={e => set('percent')(e.target.value)} placeholder="5"
                      style={{ ...inS, padding: '12px 34px 12px 12px', fontSize: 18, fontWeight: 800 }} />
                    <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 15, color: 'var(--fg-3)', fontWeight: 800, pointerEvents: 'none' }}>%</span>
                  </div>
                </div>
                <div style={{ flex: '2 1 180px' }}>
                  <label className="inh-label">Of amount (e.g. quotation / sale)</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--fg-3)', fontWeight: 700, pointerEvents: 'none' }}>RM</span>
                    <input type="number" inputMode="decimal" value={f.base} onChange={e => set('base')(e.target.value)} placeholder="30000.00"
                      style={{ ...inS, padding: '12px 12px 12px 40px', fontSize: 18, fontWeight: 800 }} />
                  </div>
                </div>
              </div>
              {pctNum > 100 && <div style={{ color: 'var(--error)', fontSize: 12.5 }}>Percentage can't be more than 100%.</div>}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--inh-lime-tint)', borderRadius: 12, padding: '12px 14px' }}>
                <span style={{ fontSize: 13, color: 'var(--fg-2)', fontWeight: 600 }}>
                  {pctValid ? <>{pctNum}% of {rm(baseNum)}</> : 'Commission amount'}
                </span>
                <span className="inh-figure" style={{ fontSize: 20, color: 'var(--fg-1)' }}>{rm(amt)}</span>
              </div>
            </div>
          )}
          <div>
            <label className="inh-label">Note (optional)</label>
            <textarea value={f.note} onChange={e => set('note')(e.target.value)} rows={3} placeholder="e.g. kitchen package, invoice no."
              style={{ ...inS, resize: 'vertical' }} />
          </div>
          <p className="body-2" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="clock" size={15} color="var(--warning)" />
            {isOwner
              ? <span>It starts as <b style={{ color: 'var(--fg-1)' }}>Pending</b> — tap <b style={{ color: 'var(--fg-1)' }}>Release</b> or <b style={{ color: 'var(--fg-1)' }}>Not release</b> on it when ready.</span>
              : <span>The boss will choose <b style={{ color: 'var(--fg-1)' }}>Release</b> or <b style={{ color: 'var(--fg-1)' }}>Not release</b>.</span>}
          </p>
        </div>
        {err && <p style={{ color: 'var(--error)', fontSize: 12.5, marginTop: 10 }}>{err}</p>}
        <div style={{ marginTop: 18 }}>
          <Btn variant="primary" icon="check" onClick={submit} disabled={!ready} busy={busy}>{c ? 'Save changes' : (isOwner ? 'Add commission' : 'Send to boss')}</Btn>
        </div>
      </Sheet>
      {confirmDiscard && (
        <Dialog onClose={() => setConfirmDiscard(false)}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>Discard your changes?</div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 18 }}>What you typed hasn't been saved yet.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setConfirmDiscard(false)}>Keep editing</Btn>
            <Btn variant="danger" onClick={() => { setConfirmDiscard(false); onClose(); }}>Discard</Btn>
          </div>
        </Dialog>
      )}
    </>
  );
}

/* Add / edit a contractor payment. No bank account numbers are stored — only
   a method label (e.g. "Bank transfer") and the amount. */
function PaymentForm({ pay, onClose, onSave, onApprove, isOwner = false, canSetStatus = true }) {
  const approvedAt = pay?.approved_at || null;
  // Amount is locked once the owner has approved — for admins only.
  // Owners can still change it; changing it doesn't auto-unapprove, but the
  // owner can hit "Revoke approval" if they want to signal it's back open.
  const amountLocked = !!approvedAt && !isOwner;
  // Admins editing an existing payment can only add new stages — the
  // contractor + existing stages are frozen (DB trigger also enforces this,
  // this is just the matching UI gate). isEditingAsAdmin captures that
  // state once at mount; a fresh "Add payment" has no `pay` and is fully
  // open to admins.
  const isEditingAsAdmin = !isOwner && !!pay;
  const originalItemCount = pay?.items?.length || 0;
  const [f, setF] = useState({
    contractor: pay?.contractor || '', stage: pay?.stage || '',
    amount: pay?.amount != null ? String(pay.amount) : '',
    method: pay?.method || 'Bank transfer',
    due_date: pay?.due_date ? String(pay.due_date).slice(0, 10) : '',
    status: canSetStatus ? (pay?.status || 'pending') : 'pending',
  });
  // Seed one blank stage row when creating a new payment so the user can
  // start typing immediately — no "+ Add" click needed for the common case.
  // Stages carry their own date + method + note now so the owner can log
  // "wiring paid by DuitNow on 12 Aug, deposit paid by bank transfer on
  // 20 Aug" in a single payment record.
  const emptyStage = { title: '', amount: '', status: 'pending', date: '', method: '', note: '' };
  const [items, setItems] = useState(
    pay?.items?.length
      ? pay.items.map(it => ({
          title: it.title || '',
          amount: it.amount != null ? String(it.amount) : '',
          status: it.status || 'pending',
          date: it.date ? String(it.date).slice(0, 10) : '',
          method: it.method || '',
          note: it.note || '',
        }))
      : (pay ? [] : [{ ...emptyStage }])
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  // Snapshot the initial values so we can tell "user typed something" vs
  // "user just opened the sheet". Used to decide whether closing needs
  // a discard-changes confirmation.
  const initialRef = useRef({ f, items });
  const isDirty = () => {
    const a = initialRef.current;
    if (JSON.stringify(a.f) !== JSON.stringify(f)) return true;
    if (JSON.stringify(a.items) !== JSON.stringify(items)) return true;
    return false;
  };
  const requestClose = () => {
    if (busy) return;
    if (isDirty()) { setConfirmDiscard(true); return; }
    onClose();
  };
  const set = (k) => (v) => setF(s => ({ ...s, [k]: v }));
  const addItem = () => setItems(s => [...s, { ...emptyStage }]);
  const setItem = (i, k, v) => setItems(s => s.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));
  const removeItem = (i) => setItems(s => s.filter((_, idx) => idx !== i));
  const itemsTotal = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
  // Total is derived: if any stages have amounts, use their sum; otherwise
  // fall back to the legacy top-level amount (edit-mode compat for older rows
  // that never used the breakdown).
  const derivedAmount = itemsTotal > 0 ? itemsTotal : Number(f.amount) || 0;
  // Ready to save when there's a contractor AND at least one stage row has
  // a non-zero amount (OR an existing legacy amount on an edit).
  const hasAmount = itemsTotal > 0 || (Number(f.amount) || 0) > 0;
  const ready = f.contractor.trim() && hasAmount;
  const [savedFlash, setSavedFlash] = useState(false);
  const doSave = async (thenReset) => {
    if (!ready) return;
    setBusy(true); setErr(null);
    // Only keep stages that have an amount (title can be blank — "Stage 1").
    const cleanItems = items
      .map(it => ({
        title: it.title.trim(),
        amount: Number(it.amount) || 0,
        status: it.status || 'pending',
        date: it.date || '',
        method: it.method || '',
        note: (it.note || '').trim(),
      }))
      .filter(it => it.amount > 0);
    try {
      // Derive top-level method + due_date from the first stage that has
      // one, so downstream reports (which read payment.method / due_date)
      // still get a sensible value for stage-based payments.
      const firstMethod = cleanItems.find(it => it.method)?.method || f.method || 'Bank transfer';
      const firstDate = cleanItems.find(it => it.date)?.date || f.due_date || '';
      await onSave({ contractor: f.contractor.trim(), stage: f.stage.trim(), amount: derivedAmount, method: firstMethod, due_date: firstDate, status: f.status, items: cleanItems });
      if (thenReset) {
        // Keep the contractor + stage + method — the point of "add another" is
        // logging a second progress payment to the same person quickly.
        const nextF = { ...f, amount: '', due_date: '', status: canSetStatus ? 'pending' : 'pending' };
        const nextItems = [{ ...emptyStage }];
        setF(nextF); setItems(nextItems);
        // Re-baseline so the discard guard doesn't flag the fresh form.
        initialRef.current = { f: nextF, items: nextItems };
        setSavedFlash(true);
        setTimeout(() => setSavedFlash(false), 1600);
      } else {
        onClose();
      }
    } catch (e) { setErr(e?.message || 'Could not save payment'); }
    finally { setBusy(false); }
  };
  const save = () => doSave(false);
  const saveAndAdd = () => doSave(true);
  return (
    <>
    <Sheet title={pay ? 'Edit payment' : 'Add payment'} onClose={requestClose}>
      {approvedAt && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', background: 'var(--success-tint)', border: '1px solid var(--success)', borderRadius: 10, marginBottom: 12 }}>
          <Icon name="shield-check" size={18} color="var(--success)" />
          <div style={{ flex: 1, fontSize: 12.5, color: 'var(--fg-1)' }}>
            <b>Owner-approved</b> · Amount is locked. {isOwner ? 'You (owner) can still change it.' : 'Ask the owner to unlock or revise.'}
          </div>
        </div>
      )}
      {isEditingAsAdmin && !approvedAt && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', background: 'var(--info-tint)', border: '1px solid var(--info)', borderRadius: 10, marginBottom: 12 }}>
          <Icon name="shield" size={18} color="var(--info)" />
          <div style={{ flex: 1, fontSize: 12.5, color: 'var(--fg-1)' }}>
            <b>Admin edit</b> · You can <b>add new stages</b> below, but existing contractor name and stage amounts are locked. Ask the owner to change money figures.
          </div>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label={isEditingAsAdmin ? 'Contractor (locked)' : 'Contractor'} icon="hard-hat" value={f.contractor} onChange={isEditingAsAdmin ? (() => {}) : set('contractor')} placeholder="e.g. Ah Seng Tiling" autoFocus />
        <Field label="Stage / work" icon="briefcase" value={f.stage} onChange={set('stage')} placeholder="e.g. Tiling & flooring" />
        {/* Payment breakdown — one row per stage of work. The total is
            auto-summed at the top and used as the payment's amount on save,
            so there's no separate "Total amount" input to keep in sync. */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 6 }}>
            <label className="inh-label" style={{ margin: 0 }}>Stages of work</label>
            <div style={{ textAlign: 'right' }}>
              <div className="meta" style={{ fontSize: 10.5 }}>TOTAL</div>
              <div className="inh-figure" style={{ fontSize: 18, color: amountLocked ? 'var(--fg-3)' : 'var(--fg-1)' }}>{rm(itemsTotal)}{amountLocked && ' 🔒'}</div>
            </div>
          </div>
          <p className="meta" style={{ marginTop: -2, marginBottom: 10 }}>
            List each stage of the work with its amount. Tap the status pill to release each stage as it completes.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 10 }}>
            {items.map((it, i) => {
              const st = it.status || 'pending';
              const stCycle = { pending: 'released', released: 'hold', hold: 'pending' };
              const isLast = i === items.length - 1;
              const methods = ['Bank transfer', 'DuitNow', 'Cash'];
              // Admin editing: existing stages (index < originalItemCount)
              // are frozen client-side to match the DB trigger. New rows the
              // admin appends in this session are freely editable.
              const stageLocked = amountLocked || (isEditingAsAdmin && i < originalItemCount);
              const inS = { border: '1px solid var(--border)', borderRadius: 9, padding: '9px 11px', fontSize: 13, fontFamily: 'inherit', color: 'var(--fg-1)', boxSizing: 'border-box', background: stageLocked ? 'var(--surface-2)' : 'var(--surface)' };
              return (
                <div key={i} style={{ border: '1px solid var(--border-strong)', borderRadius: 14, padding: 12, background: stageLocked ? 'var(--surface-2)' : 'var(--surface)', display: 'flex', flexDirection: 'column', gap: 10, position: 'relative' }}>
                  {/* Top row: # + stage name + status pill + × */}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ width: 26, height: 26, borderRadius: 999, background: stageLocked ? 'var(--border)' : 'var(--inh-lime-tint)', color: 'var(--inh-charcoal)', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</div>
                    <input value={it.title} onChange={e => setItem(i, 'title', e.target.value)} placeholder="Stage name (e.g. Wiring)"
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); const amt = document.querySelector(`input[data-amt-idx="${i}"]`); amt && amt.focus(); } }}
                      disabled={stageLocked}
                      style={{ ...inS, flex: 1, minWidth: 0, fontSize: 14, fontWeight: 700 }} />
                    {canSetStatus ? (
                      <button onClick={() => setItem(i, 'status', stCycle[st] || 'pending')} title="Tap to change status"
                        style={{ flexShrink: 0, cursor: 'pointer', border: 'none', background: 'transparent', padding: 0 }}>
                        <Pill status={st}>{st === 'pending' ? 'Pending' : st === 'released' ? 'Released' : 'On hold'}</Pill>
                      </button>
                    ) : (
                      <Pill status={st}>{st === 'pending' ? 'Pending' : st === 'released' ? 'Released' : 'On hold'}</Pill>
                    )}
                    <button onClick={() => (items.length > 1 ? removeItem(i) : (setItem(i, 'title', ''), setItem(i, 'amount', '')))} aria-label="Remove stage" disabled={stageLocked}
                      style={{ border: 'none', background: 'transparent', cursor: stageLocked ? 'default' : 'pointer', display: 'flex', padding: 4, flexShrink: 0, opacity: stageLocked ? 0.3 : 1 }}>
                      <Icon name="x" size={15} color="var(--fg-3)" />
                    </button>
                  </div>

                  {/* Amount row — big, prominent */}
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'var(--fg-3)', fontWeight: 700, pointerEvents: 'none' }}>RM</span>
                    <input data-amt-idx={i} value={it.amount} onChange={e => setItem(i, 'amount', e.target.value)} placeholder="0.00" type="number"
                      onKeyDown={e => { if (e.key === 'Enter' && Number(it.amount) > 0) { e.preventDefault(); if (isLast) { addItem(); setTimeout(() => { const next = document.querySelector(`input[placeholder="Stage name (e.g. Wiring)"]:nth-of-type(${i + 2})`); next && next.focus(); }, 30); } } }}
                      disabled={stageLocked}
                      style={{ ...inS, width: '100%', padding: '10px 12px 10px 38px', fontSize: 16, fontWeight: 800 }} />
                  </div>

                  {/* Date + method row */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 140px', minWidth: 130 }}>
                      <div className="meta" style={{ marginBottom: 4, fontSize: 11 }}>Paid on</div>
                      <input type="date" value={it.date || ''} onChange={e => setItem(i, 'date', e.target.value)} disabled={stageLocked}
                        style={{ ...inS, width: '100%' }} />
                    </div>
                    <div style={{ flex: '2 1 200px', minWidth: 200 }}>
                      <div className="meta" style={{ marginBottom: 4, fontSize: 11 }}>Method</div>
                      <div style={{ display: 'flex', gap: 5 }}>
                        {methods.map(m => (
                          <button key={m} onClick={() => setItem(i, 'method', it.method === m ? '' : m)} disabled={stageLocked}
                            className={'inh-chip' + (it.method === m ? ' active' : '')}
                            style={{ flex: 1, fontSize: 12, padding: '7px 6px', whiteSpace: 'nowrap' }}>{m}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Note row */}
                  <div>
                    <div className="meta" style={{ marginBottom: 4, fontSize: 11 }}>Note (optional)</div>
                    <input value={it.note || ''} onChange={e => setItem(i, 'note', e.target.value)} placeholder="e.g. ref no, invoice #, milestone" disabled={stageLocked}
                      style={{ ...inS, width: '100%' }} />
                  </div>
                </div>
              );
            })}
          </div>
          {!amountLocked && (
            <button onClick={addItem} style={{ display: 'flex', alignItems: 'center', gap: 5, border: '1px dashed var(--border-strong)', background: 'transparent', borderRadius: 9, padding: '7px 12px', cursor: 'pointer', fontSize: 12.5, fontWeight: 700, color: 'var(--fg-2)' }}>
              <Icon name="plus" size={13} color="var(--fg-2)" /> Add another stage
            </button>
          )}
        </div>
        {/* Top-level Method + Due date removed — each stage carries its own
            paid-on date + method now, so these were duplicated. Payment.method
            and payment.due_date are still written on save (from the first
            stage's values) so downstream code that reads them keeps working. */}
        {canSetStatus ? (
          <div>
            <label className="inh-label">Status</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[['pending', 'Pending'], ['released', 'Released'], ['hold', 'On hold'], ['overdue', 'Overdue']].map(([v, l]) => (
                <button key={v} onClick={() => set('status')(v)} className={'inh-chip' + (f.status === v ? ' active' : '')} style={{ flex: 1 }}>{l}</button>
              ))}
            </div>
          </div>
        ) : (
          <p className="body-2" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Icon name="clock" size={15} color="var(--warning)" /> This is sent to the owner as a <b style={{ color: 'var(--fg-1)' }}>pending</b> request to approve.
          </p>
        )}
      </div>
      {err && <p style={{ color: 'var(--error)', fontSize: 12.5, marginTop: 10 }}>{err}</p>}
      {savedFlash && (
        <p style={{ color: 'var(--success)', fontSize: 12.5, marginTop: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
          <Icon name="check-circle" size={14} color="var(--success)" /> Saved. Enter the next payment for {f.contractor || 'this contractor'} below.
        </p>
      )}
      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Btn variant="primary" icon="check" onClick={save} disabled={busy || !ready}>{busy ? 'Saving…' : (pay ? 'Save changes' : (canSetStatus ? 'Add payment' : 'Request payment'))}</Btn>
        {!pay && (
          <Btn variant="ghost" icon="plus" onClick={saveAndAdd} disabled={busy || !ready}>Save &amp; add another for {f.contractor.trim() || 'this contractor'}</Btn>
        )}
        {pay && isOwner && onApprove && (
          approvedAt ? (
            <Btn variant="ghost" icon="x" onClick={async () => { setBusy(true); setErr(null); try { await onApprove(pay.id, false); onClose(); } catch (e) { setErr(e?.message || 'Could not revoke approval'); } finally { setBusy(false); } }} disabled={busy}>
              Revoke approval (unlock amount)
            </Btn>
          ) : (
            <Btn variant="charcoal" icon="shield-check" onClick={async () => { setBusy(true); setErr(null); try { await onApprove(pay.id, true); onClose(); } catch (e) { setErr(e?.message || 'Could not approve'); } finally { setBusy(false); } }} disabled={busy}>
              Approve payment (lock the amount)
            </Btn>
          )
        )}
      </div>
    </Sheet>
    {confirmDiscard && (
      <Dialog onClose={() => setConfirmDiscard(false)}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px', background: 'var(--warning-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="alert-triangle" size={26} color="var(--warning)" />
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>Discard your changes?</div>
        <p className="body-2" style={{ textAlign: 'center', marginBottom: 18 }}>You've typed something that hasn't been saved yet. Close without saving?</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn variant="ghost" onClick={() => setConfirmDiscard(false)}>Keep editing</Btn>
          <Btn variant="danger" onClick={() => { setConfirmDiscard(false); onClose(); }}>Discard</Btn>
        </div>
      </Dialog>
    )}
    </>
  );
}

/* =================== FEES — project payment detail =================== */
export function FeesDetailScreen({ project, payments: paymentsProp = INH_DATA.payments, audit = INH_DATA.audit, onSetStatus, onAdd, onEdit, onDelete, onApprove, isOwner = false, canSetStatus = true, commissions = [], commissionSection = null, showProfit = isOwner, commTotal = null, meId = null }) {
  const [confirm, setConfirm] = useState(null); // {pay, action}
  const [payments, setPayments] = useState(paymentsProp);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null);       // null | { pay } (pay null = add)
  const [del, setDel] = useState(null);         // payment pending delete confirm

  useEffect(() => { setPayments(paymentsProp); }, [paymentsProp]);
  // Contractor totals from the payments on this screen (same rule as the
  // Fees list: a payment counts as released when its status is released).
  const fx = (() => {
    // Stage-aware totals (lib/money.js): released stages count as released
    // even while the payment as a whole is still pending.
    const { committed, released } = paymentTotals(payments);
    return { committed, released, releasedPct: committed ? Math.round((released / committed) * 100) : 0 };
  })();

  const act = async () => {
    const { pay, action, itemIndex } = confirm;
    const status = action === 'release' ? 'released' : 'hold';
    setBusy(true);
    try {
      if (itemIndex != null) {
        // release/hold a single sub-item (progress payment)
        const newItems = (pay.items || []).map((it, i) => (i === itemIndex ? { ...it, status } : it));
        const allReleased = newItems.length > 0 && newItems.every(it => (it.status || 'pending') === 'released');
        const patch = allReleased ? { items: newItems, status: 'released' } : { items: newItems };
        if (onEdit) await onEdit(pay.id, patch);
        setPayments(ps => ps.map(p => (p.id === pay.id ? { ...p, ...patch } : p)));
        { const nm = String(pay.items[itemIndex].title || '').trim() || (pay.items.length > 1 ? `Stage ${itemIndex + 1}` : pay.contractor); setToast(action === 'release' ? `Released ${rm(pay.items[itemIndex].amount)} · ${nm}` : `${nm} on hold`); }
      } else {
        if (onSetStatus) await onSetStatus(pay.id, status);
        setPayments(ps => ps.map(p => (p.id === pay.id ? { ...p, status, date: action === 'release' ? 'Released just now' : 'On hold' } : p)));
        setToast(action === 'release' ? `Released ${rm(pay.amount)} to ${pay.contractor}` : `${pay.contractor} put on hold`);
      }
    } catch (e) {
      setToast(e?.message || 'Could not update payment');
    } finally {
      setBusy(false);
      setConfirm(null);
      setTimeout(() => setToast(null), 2600);
    }
  };

  return (
    <div className="inh-scroll" style={{ position: 'relative' }}>
      <div className="inh-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="inh-hero" style={{ padding: 18 }}>
          <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>{project.code}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 19, color: 'var(--on-dark)', margin: '3px 0 14px' }}>{project.name}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div><div className="meta" style={{ color: 'var(--on-dark-2)' }}>Committed</div><div className="inh-figure" style={{ color: 'var(--on-dark)', fontSize: 17 }}>{rmk(fx.committed)}</div></div>
            <div style={{ textAlign: 'center' }}><div className="meta" style={{ color: 'var(--on-dark-2)' }}>Released</div><div className="inh-figure" style={{ color: 'var(--inh-lime)', fontSize: 17 }}>{fx.releasedPct}%</div></div>
            <div style={{ textAlign: 'right' }}><div className="meta" style={{ color: 'var(--on-dark-2)' }}>Pending</div><div className="inh-figure" style={{ color: 'var(--on-dark)', fontSize: 17 }}>{rmk(Math.round((fx.committed - fx.released) * 100) / 100)}</div></div>
          </div>
          {showProfit && (() => {
            // Live figures from this screen's data so they update as soon as
            // a payment or commission is added / released here.
            const { committed, released } = fx;
            const proj = commissions.filter(c => c.project_id === project.id && c.status !== 'not_released');
            // Admins only receive their own claims, so the project total comes
            // from the server aggregate (commTotal) when provided.
            const comm = commTotal ? commTotal.total : proj.reduce((s, c) => s + (Number(c.amount) || 0), 0);
            const commRel = commTotal ? commTotal.released : proj.filter(c => c.status === 'released').reduce((s, c) => s + (Number(c.amount) || 0), 0);
            const mine = commTotal ? proj.filter(c => !meId || c.staff_id === meId).reduce((s, c) => s + (Number(c.amount) || 0), 0) : null;
            const value = Number(project.quotation) || 0;
            const profit = value - committed - comm;
            const tile = (label, val, sub, hi) => (
              <div style={{ flex: '1 1 130px', background: hi ? 'rgba(214,224,60,0.14)' : 'rgba(255,255,255,0.06)', border: hi ? '1px solid rgba(214,224,60,0.35)' : 'none', borderRadius: 12, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>{label}</div>
                <div className="inh-figure" style={{ fontSize: 16, color: hi ? (profit < 0 ? '#ff8a7a' : 'var(--inh-lime)') : 'var(--on-dark)', marginTop: 2 }}>{val}</div>
                {sub && <div style={{ fontSize: 10.5, color: 'var(--on-dark-2)', marginTop: 1 }}>{sub}</div>}
              </div>
            );
            return (
              <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                {tile('Project value', value > 0 ? rm(value) : '—', value > 0 ? 'Quotation' : 'Add quotation in Client Status')}
                {tile('Contractor fees', rm(committed), `${rm(released)} released`)}
                {tile('Staff commission', rm(comm), mine != null ? `Yours: ${rm(mine)} · ${rm(commRel)} released` : `${rm(commRel)} released`)}
                {tile('Est. profit', value > 0 ? rm(profit) : '—', value > 0 ? `${((profit / value) * 100).toFixed(1)}% margin` : 'Needs quotation', true)}
              </div>
            );
          })()}
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="inh-section">Contractor payments</div>
            {onAdd && <button className="inh-link" style={{ fontSize: 12.5 }} onClick={() => setForm({ pay: null })}>+ Add payment</button>}
          </div>
          <div className="inh-card" style={{ overflow: 'hidden' }}>
            {payments.length === 0 && <div style={{ padding: 16 }}><div className="inh-row__sub">No payments yet.</div></div>}
            {payments.map(p => (
              <div key={p.id} style={{ padding: 16, borderTop: '1px solid var(--border)', cursor: onEdit ? 'pointer' : 'default' }} className="pay-block"
                onClick={onEdit ? () => setForm({ pay: p }) : undefined}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div className="inh-row__ico" style={{ marginTop: 2 }}><Icon name="hard-hat" size={20} /></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div className="inh-row__title">{p.contractor}</div>
                        {p.approved_at && (
                          <span title="Owner-approved — amount locked" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--success-tint)', color: '#357a4c', fontSize: 10.5, fontWeight: 800, padding: '2px 7px', borderRadius: 999 }}>
                            <Icon name="shield-check" size={11} color="#357a4c" /> Approved
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="inh-figure" style={{ fontSize: 15 }}>{rm(p.amount)}</div>
                        {onEdit && <Icon name="pencil" size={13} color="var(--fg-3)" />}
                        {onDelete && (
                          <button onClick={(e) => { e.stopPropagation(); setDel(p); }} aria-label="Delete payment" style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', padding: 3 }}>
                            <Icon name="trash" size={14} color="var(--fg-3)" />
                          </button>
                        )}
                      </div>
                    </div>
                    {p.stage && <div className="inh-row__sub">{p.stage}</div>}
                    {(() => {
                      const items = Array.isArray(p.items) ? p.items : [];
                      const open = (st) => st === 'pending' || st === 'overdue' || st === 'hold';
                      // One unnamed stage for the full amount is just the payment
                      // itself — don't repeat the amount and pill twice.
                      const single = items.length === 1 && !String(items[0].title || '').trim()
                        && Math.abs((Number(items[0].amount) || 0) - (Number(p.amount) || 0)) < 0.005;
                      const showItems = items.length > 0 && !single;
                      const status = single ? (items[0].status || p.status) : p.status;
                      const relN = items.filter(it => it.status === 'released').length;
                      const actionIx = single ? 0 : undefined;
                      return (
                        <>
                          {showItems && (
                            <div style={{ marginTop: 10, background: 'var(--surface-2)', borderRadius: 10, padding: '2px 12px' }}>
                              {items.map((it, ix) => {
                                const st = it.status || 'pending';
                                const label = String(it.title || '').trim() || `Stage ${ix + 1}`;
                                return (
                                  <div key={ix} style={{ padding: '8px 0', borderTop: ix ? '1px dashed var(--border-strong)' : 'none' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 13 }}>
                                      <span style={{ color: String(it.title || '').trim() ? 'var(--fg-1)' : 'var(--fg-2)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                                        <span style={{ fontWeight: 700 }}>{rm(it.amount)}</span>
                                        <Pill status={st} />
                                      </div>
                                    </div>
                                    {onSetStatus && open(st) && (
                                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                                        <Btn variant="charcoal" size="sm" icon="check" onClick={(e) => { e.stopPropagation(); setConfirm({ pay: p, action: 'release', itemIndex: ix }); }}>Release</Btn>
                                        {st !== 'hold' && <Btn variant="ghost" size="sm" icon="pause" onClick={(e) => { e.stopPropagation(); setConfirm({ pay: p, action: 'hold', itemIndex: ix }); }}>Hold</Btn>}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 10 }}>
                            <span className="meta">
                              {[p.date, p.method].filter(Boolean).join(' · ')}
                              {showItems && <> · {relN} of {items.length} {items.length === 1 ? "stage" : "stages"} released</>}
                            </span>
                            <Pill status={status} />
                          </div>
                          {onSetStatus && !showItems && open(status) && (
                            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                              <Btn variant="charcoal" size="sm" icon="check" onClick={(e) => { e.stopPropagation(); setConfirm({ pay: p, action: 'release', itemIndex: actionIx }); }}>Approve &amp; release</Btn>
                              {status !== 'hold' && <Btn variant="ghost" size="sm" icon="pause" onClick={(e) => { e.stopPropagation(); setConfirm({ pay: p, action: 'hold', itemIndex: actionIx }); }}>Hold</Btn>}
                            </div>
                          )}
                        </>
                      );
                    })()}
                    {!onSetStatus && p.status === 'pending' && (
                      <div style={{ marginTop: 10, fontSize: 12, color: 'var(--warning)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Icon name="clock" size={13} color="var(--warning)" /> Awaiting owner approval
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {commissionSection}

        {/* Audit trail removed from this view — the server still writes every
            release / edit to audit_log for compliance, but it doesn't need to
            take up space on the day-to-day Fees screen. */}
      </div>

      {confirm && (
        <Dialog onClose={() => setConfirm(null)}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px',
            background: confirm.action === 'release' ? 'var(--inh-lime-tint)' : 'var(--surface-2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={confirm.action === 'release' ? 'banknote' : 'pause'} size={26} color="var(--inh-charcoal)" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>
            {confirm.action === 'release' ? 'Release payment?' : 'Put on hold?'}
          </div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 18 }}>
            {(() => {
              const isItem = confirm.itemIndex != null;
              const amt = isItem ? confirm.pay.items[confirm.itemIndex].amount : confirm.pay.amount;
              const itTitle = isItem ? String(confirm.pay.items[confirm.itemIndex].title || '').trim() : '';
              const to = isItem && itTitle ? `${itTitle} — ${confirm.pay.contractor}` : isItem && confirm.pay.items.length > 1 ? `Stage ${confirm.itemIndex + 1} — ${confirm.pay.contractor}` : confirm.pay.contractor;
              return confirm.action === 'release'
                ? <>You're releasing <b style={{ color: 'var(--fg-1)' }}>{rm(amt)}</b> to {to}. This is logged and cannot be undone.</>
                : <>Hold the {rm(amt)} payment to {to}? You can release it later.</>;
            })()}
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setConfirm(null)} disabled={busy}>Cancel</Btn>
            <Btn variant={confirm.action === 'release' ? 'charcoal' : 'danger'} onClick={act} disabled={busy}>
              {busy ? 'Working…' : confirm.action === 'release' ? 'Release' : 'Put on hold'}
            </Btn>
          </div>
        </Dialog>
      )}

      {toast && (
        <div style={{ position: 'fixed', left: 16, right: 16, bottom: 18, zIndex: 300, maxWidth: 520, margin: '0 auto',
          background: 'var(--inh-charcoal)', color: 'var(--on-dark)', borderRadius: 14, padding: '13px 16px',
          display: 'flex', alignItems: 'center', gap: 10, boxShadow: 'var(--shadow-lg)', animation: 'sheetUp .24s ease' }}>
          <Icon name="check-circle" size={20} color="var(--inh-lime)" />
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>{toast}</span>
        </div>
      )}

      {form && (
        <PaymentForm pay={form.pay} canSetStatus={canSetStatus} onClose={() => setForm(null)}
          isOwner={isOwner} onApprove={onApprove}
          onSave={(data) => (form.pay ? onEdit(form.pay.id, data) : onAdd(data))} />
      )}

      {del && (
        <Dialog onClose={() => setDel(null)}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="trash" size={24} color="var(--error)" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>Delete payment?</div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 18 }}>The {rm(del.amount)} payment to {del.contractor} will be removed.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setDel(null)} disabled={busy}>Cancel</Btn>
            <Btn variant="danger" onClick={async () => { setBusy(true); try { await onDelete(del.id); setDel(null); } catch (e) { setToast(e?.message || 'Could not delete'); setTimeout(() => setToast(null), 2600); } finally { setBusy(false); } }} disabled={busy}>{busy ? 'Working…' : 'Delete'}</Btn>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/* =================== USERS DIRECTORY (owner, under More) =================== */
const ROLE_OPTIONS = ['owner', 'admin', 'homeowner'];

export function UsersScreen({ users = INH_DATA.users, onInvite, onChangeRole, onDeleteUser, onResetPassword, projects = [], onUserProjects, onAssignProject, onUnassignProject, meId, storageBytes = 0 }) {
  const count = users.length;
  const internal = users.filter(u => u.role === 'owner' || u.role === 'admin').length;
  const storagePct = Math.min(100, Math.round((storageBytes / (10 * GB)) * 100));
  const [edit, setEdit] = useState(null);   // user being edited
  const [delUser, setDelUser] = useState(null);   // user pending delete confirm
  const [resetUser, setResetUser] = useState(null);   // user pending password reset confirm
  const [resetResult, setResetResult] = useState(null); // { user, login, password } after a successful reset
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [memberIds, setMemberIds] = useState(null);   // project ids the edited user is in
  const [mBusy, setMBusy] = useState(null);           // project id being toggled

  useEffect(() => {
    if (!edit || !onUserProjects) { setMemberIds(null); return; }
    let active = true;
    setMemberIds(null);
    onUserProjects(edit.id)
      .then(ids => { if (active) setMemberIds(new Set(ids)); })
      .catch(() => { if (active) setMemberIds(new Set()); });
    return () => { active = false; };
  }, [edit]);

  const toggleProject = async (pid) => {
    if (!memberIds) return;
    const isMember = memberIds.has(pid);
    setMBusy(pid); setErr(null);
    try {
      if (isMember) await onUnassignProject(pid, edit.id);
      else await onAssignProject(pid, edit.id);
      setMemberIds(s => { const n = new Set(s); isMember ? n.delete(pid) : n.add(pid); return n; });
    } catch (e) { setErr(e?.message || 'Could not update access'); }
    finally { setMBusy(null); }
  };

  const removeUser = async () => {
    if (!delUser || !onDeleteUser) return;
    setBusy(true); setErr(null);
    try { await onDeleteUser(delUser.id); setDelUser(null); setEdit(null); }
    catch (e) { setErr(e?.message || 'Could not delete user'); setDelUser(null); }
    finally { setBusy(false); }
  };

  const doResetPassword = async () => {
    if (!resetUser || !onResetPassword) return;
    setBusy(true); setErr(null);
    try {
      const r = await onResetPassword(resetUser.id);
      if (!r?.password) throw new Error('Reset did not return a new password');
      setResetResult({ user: resetUser, login: r.login, password: r.password });
      setResetUser(null); setEdit(null);
    } catch (e) {
      setErr(e?.message || 'Could not reset password');
      setResetUser(null);
    } finally { setBusy(false); }
  };
  const [revealed, setRevealed] = useState(() => new Set());
  const [copied, setCopied] = useState(null);
  const canEdit = !!onChangeRole;           // live + owner

  const toggleReveal = (id) => setRevealed(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const copy = (id, text) => { try { navigator.clipboard?.writeText(text); setCopied(id); setTimeout(() => setCopied(c => (c === id ? null : c)), 1500); } catch { /* ignore */ } };

  const apply = async (role) => {
    if (!edit || role === edit.role) { setEdit(null); return; }
    setBusy(true); setErr(null);
    try { await onChangeRole(edit.id, role); setEdit(null); }
    catch (e) { setErr(e?.message || 'Could not change role'); }
    finally { setBusy(false); }
  };

  return (
    <div className="inh-scroll">
      <div className="inh-pad">
        <Btn variant="charcoal" icon="user-plus" onClick={onInvite} style={{ marginBottom: 16 }}>{t('Add account')}</Btn>
        <div className="inh-hero" style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <div className="display" style={{ color: 'var(--inh-lime)', fontSize: 30, lineHeight: 1 }}>{internal}</div>
              <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)', marginTop: 5 }}>Internal users (owner / admin)</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="inh-figure" style={{ color: 'var(--on-dark)', fontSize: 17 }}>{count}</div>
              <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>{t('registered')}</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, color: 'var(--on-dark-2)', fontSize: 12 }}>
            <span>Storage</span><span>{fmtBytes(storageBytes)} / 10 GB</span>
          </div>
          <div style={{ height: 7, background: 'rgba(255,255,255,.16)', borderRadius: 5, marginTop: 6, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: storagePct + '%', background: storagePct > 90 ? 'var(--warning)' : 'var(--inh-lime)' }} />
          </div>
        </div>
        <div className="inh-card" style={{ overflow: 'hidden' }}>
          {users.map(u => {
            const isMe = u.id === meId;
            const tappable = canEdit && !isMe;
            return (
              <div key={u.id} className="inh-row" style={{ cursor: tappable ? 'pointer' : 'default' }}
                onClick={tappable ? () => { setErr(null); setEdit(u); } : undefined}>
                <Avatar initials={u.initials} light={u.role !== 'owner'} />
                <div className="inh-row__main">
                  <div className="inh-row__title" style={{ fontSize: 14.5 }}>{u.name}{isMe && <span className="inh-row__sub" style={{ marginLeft: 6 }}>(you)</span>}</div>
                  <div className="inh-row__sub">{u.contact} · {u.projects} {u.projects === 1 ? 'project' : 'projects'}</div>
                  {u.tempPassword && (
                    <div style={{ marginTop: 7, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }} onClick={e => e.stopPropagation()}>
                      <span className="inh-chip" style={{ padding: '3px 9px', fontSize: 11.5 }}>ID: {u.login || u.contact}</span>
                      <span className="inh-chip" style={{ padding: '3px 9px', fontSize: 11.5, fontFamily: 'var(--font-display)', letterSpacing: 0.3, minWidth: 78, textAlign: 'center' }}>
                        {revealed.has(u.id) ? u.tempPassword : '••••••••'}
                      </span>
                      <button onClick={() => toggleReveal(u.id)} aria-label={revealed.has(u.id) ? 'Hide password' : 'Show password'}
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', padding: 3 }}>
                        <Icon name={revealed.has(u.id) ? 'eye-off' : 'eye'} size={15} color="var(--fg-3)" />
                      </button>
                      <button onClick={() => copy(u.id, u.tempPassword)} aria-label="Copy password"
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', padding: 3, alignItems: 'center', gap: 4 }}>
                        <Icon name="copy" size={14} color="var(--fg-3)" />
                        {copied === u.id && <span style={{ fontSize: 11, color: 'var(--success)', fontWeight: 600 }}>Copied</span>}
                      </button>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                  <RoleBadge role={u.role} />
                  {tappable && <Icon name="chevron-right" size={16} color="var(--fg-3)" />}
                </div>
              </div>
            );
          })}
        </div>
        {canEdit && <p className="meta" style={{ marginTop: 10 }}>Tap a user to change their role. You can't change your own.</p>}
      </div>

      {edit && (
        <Sheet title={t('Change role')} onClose={() => setEdit(null)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <Avatar initials={edit.initials} light={edit.role !== 'owner'} />
            <div>
              <div className="inh-row__title" style={{ fontSize: 15 }}>{edit.name}</div>
              <div className="inh-row__sub">{edit.contact}</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ROLE_OPTIONS.map(r => {
              const meta = INH_DATA.roleMeta[r];
              const active = edit.role === r;
              return (
                <button key={r} onClick={() => apply(r)} disabled={busy} className="inh-row"
                  style={{ borderRadius: 12, border: '1px solid var(--border)', background: active ? 'var(--inh-lime-soft)' : 'transparent', cursor: busy ? 'default' : 'pointer', textAlign: 'left' }}>
                  <div className="inh-row__ico" style={{ background: 'var(--inh-lime-tint)' }}>
                    <Icon name={r === 'owner' ? 'shield-check' : r === 'admin' ? 'briefcase' : 'home'} size={19} color="var(--inh-charcoal)" />
                  </div>
                  <div className="inh-row__main">
                    <div className="inh-row__title" style={{ fontSize: 14.5 }}>{meta.label}</div>
                    <div className="inh-row__sub">{r === 'owner' ? 'Full access, incl. Fees Release' : r === 'admin' ? 'Manage assigned projects' : 'Views their own project'}</div>
                  </div>
                  {active ? <Icon name="check" size={18} color="var(--inh-charcoal)" stroke={2.6} /> : <span style={{ width: 18 }} />}
                </button>
              );
            })}
          </div>
          {onAssignProject && (
            <div style={{ marginTop: 18 }}>
              <label className="inh-label">Assigned projects</label>
              {edit.role === 'owner' ? (
                <p className="body-2">Owners can access all projects.</p>
              ) : !memberIds ? (
                <p className="body-2">Loading…</p>
              ) : projects.length === 0 ? (
                <p className="body-2">No projects yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {projects.map(p => {
                    const isM = memberIds.has(p.id);
                    return (
                      <button key={p.id} onClick={() => toggleProject(p.id)} disabled={mBusy === p.id} className="inh-row"
                        style={{ borderRadius: 12, border: '1px solid var(--border)', background: isM ? 'var(--inh-lime-soft)' : 'transparent', cursor: 'pointer', textAlign: 'left' }}>
                        <div className="inh-row__ico" style={{ background: 'var(--surface-2)' }}><Icon name="building" size={18} color="var(--fg-2)" /></div>
                        <div className="inh-row__main"><div className="inh-row__title" style={{ fontSize: 14 }}>{p.name}</div><div className="inh-row__sub">{p.code}</div></div>
                        <Icon name={isM ? 'check-circle' : 'circle'} size={20} color={isM ? 'var(--success)' : 'var(--fg-3)'} stroke={isM ? 2.2 : 1.8} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {err && <p style={{ color: 'var(--error)', fontSize: 12.5, marginTop: 12 }}>{err}</p>}
          {busy && <p className="meta" style={{ marginTop: 10 }}>Saving…</p>}
          {onResetPassword && edit.role !== 'owner' && (
            <button onClick={() => setResetUser(edit)} disabled={busy}
              style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', color: 'var(--fg-1)', fontWeight: 600, fontSize: 13, cursor: 'pointer', padding: 0 }}>
              <Icon name="lock" size={15} color="var(--fg-1)" /> Reset password
            </button>
          )}
          {onDeleteUser && (
            <button onClick={() => setDelUser(edit)} disabled={busy}
              style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', color: 'var(--error)', fontWeight: 600, fontSize: 13, cursor: 'pointer', padding: 0 }}>
              <Icon name="trash" size={15} color="var(--error)" /> Delete user
            </button>
          )}
        </Sheet>
      )}

      {delUser && (
        <Dialog onClose={() => setDelUser(null)}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="trash" size={24} color="var(--error)" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>Delete this user?</div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 18 }}><b style={{ color: 'var(--fg-1)' }}>{delUser.name}</b> and their access will be permanently removed. This can't be undone.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setDelUser(null)} disabled={busy}>Cancel</Btn>
            <Btn variant="danger" onClick={removeUser} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</Btn>
          </div>
        </Dialog>
      )}

      {resetUser && (
        <Dialog onClose={() => setResetUser(null)}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px', background: 'var(--inh-lime-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="lock" size={24} color="var(--inh-charcoal)" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 6 }}>Reset this password?</div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 18 }}>
            A new temporary password will be generated for <b style={{ color: 'var(--fg-1)' }}>{resetUser.name}</b>. Their current password stops working immediately. Copy the new one and send it to them via WhatsApp.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setResetUser(null)} disabled={busy}>Cancel</Btn>
            <Btn variant="primary" onClick={doResetPassword} disabled={busy}>{busy ? 'Resetting…' : 'Reset password'}</Btn>
          </div>
        </Dialog>
      )}

      {resetResult && (
        <Dialog onClose={() => setResetResult(null)}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 16px', background: 'var(--success-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check-circle" size={26} color="var(--success)" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18, textAlign: 'center', marginBottom: 4 }}>Password reset for {resetResult.user.name}</div>
          <p className="body-2" style={{ textAlign: 'center', marginBottom: 14 }}>Send these details to them. This is the last time you'll see them together — the password is also visible on the user row from now on.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--fg-3)', letterSpacing: '.06em', textTransform: 'uppercase' }}>Login</div>
                <div style={{ fontSize: 14, color: 'var(--fg-1)', fontWeight: 600, wordBreak: 'break-all' }}>{resetResult.login}</div>
              </div>
              <button onClick={() => copy('reset-login', resetResult.login)} aria-label="Copy login"
                style={{ flexShrink: 0, border: 'none', background: 'var(--surface)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: 'var(--fg-1)' }}>
                <Icon name="copy" size={14} color="var(--fg-2)" />{copied === 'reset-login' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: '1px solid var(--inh-lime)', borderRadius: 10, background: 'var(--inh-lime-soft)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--fg-3)', letterSpacing: '.06em', textTransform: 'uppercase' }}>New password</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, letterSpacing: '.02em', color: 'var(--inh-charcoal)', fontWeight: 800, wordBreak: 'break-all' }}>{resetResult.password}</div>
              </div>
              <button onClick={() => copy('reset-pw', resetResult.password)} aria-label="Copy password"
                style={{ flexShrink: 0, border: 'none', background: 'var(--inh-lime)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 800, color: 'var(--inh-charcoal)' }}>
                <Icon name="copy" size={14} color="var(--inh-charcoal)" />{copied === 'reset-pw' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <Btn variant="charcoal" onClick={() => setResetResult(null)}>Done</Btn>
        </Dialog>
      )}
    </div>
  );
}

/* =================== TEAM & ACCESS (per project, owner) =================== */
const DEMO_MEMBERS = [
  ...INH_DATA.team.admins.map(m => ({ ...m, role: 'admin' })),
  ...INH_DATA.team.homeowners.map(m => ({ ...m, role: 'homeowner' })),
];

export function TeamScreen({ project, members = DEMO_MEMBERS, homeowners = [], people, owner, onAddMember, onRemoveMember }) {
  const [picker, setPicker] = useState(null);   // 'admin' | 'homeowner' — which role to add
  const [busy, setBusy] = useState(false);

  const owners = members.filter(m => m.role === 'owner');
  const admins = members.filter(m => m.role === 'admin');
  const hos = members.filter(m => m.role === 'homeowner');
  const memberIds = new Set(members.map(m => m.id));
  // Addable pool: all non-owner users (live) or the homeowner list (demo).
  const pool = people ?? homeowners;
  const candidates = pool.filter(p => !memberIds.has(p.id) && (!picker || p.role === picker));

  const add = async (userId) => {
    if (!onAddMember) { setPicker(null); return; }
    setBusy(true);
    try { await onAddMember(userId); } finally { setBusy(false); setPicker(null); }
  };
  const remove = async (userId) => {
    if (!onRemoveMember) return;
    setBusy(true);
    try { await onRemoveMember(userId); } finally { setBusy(false); }
  };

  const Member = ({ m, label, removable }) => (
    <div className="inh-row" style={{ cursor: 'default' }}>
      <Avatar initials={m.initials} light />
      <div className="inh-row__main">
        <div className="inh-row__title" style={{ fontSize: 14.5 }}>{m.name}</div>
        <div className="inh-row__sub">{m.sub || label}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="inh-chip" style={{ padding: '5px 11px', fontSize: 12 }}>{label}</span>
        {removable && (
          <button className="inh-iconbtn" style={{ width: 32, height: 32 }} disabled={busy}
            onClick={() => remove(m.id)} aria-label={`Remove ${m.name}`}>
            <Icon name="x" size={15} color="var(--fg-3)" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="inh-scroll">
      <div className="inh-pad" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <p className="body-2">Control who can access <b style={{ color: 'var(--fg-1)' }}>{project.name}</b>. Only people listed here can open this project. Changes are logged.</p>

        <div>
          <div className="inh-section">Owner</div>
          <div className="inh-card" style={{ overflow: 'hidden' }}>
            {owners.length
              ? owners.map(m => <Member key={m.id} m={m} label="Owner" />)
              : owner
                ? (
                  <div className="inh-row" style={{ cursor: 'default' }}>
                    <Avatar initials={owner.initials} />
                    <div className="inh-row__main"><div className="inh-row__title" style={{ fontSize: 14.5 }}>{owner.name}</div><div className="inh-row__sub">Full access · fixed</div></div>
                    <RoleBadge role="owner" />
                  </div>
                )
                : (
                  <div className="inh-row" style={{ cursor: 'default' }}>
                    <div className="inh-row__main"><div className="inh-row__sub">No owner found.</div></div>
                  </div>
                )}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="inh-section" style={{ margin: '4px 0 10px' }}>Admins</div>
            {onAddMember && <button className="inh-link" style={{ fontSize: 12.5 }} onClick={() => setPicker('admin')}>+ Add admin</button>}
          </div>
          <div className="inh-card" style={{ overflow: 'hidden' }}>
            {admins.length ? admins.map(m => <Member key={m.id} m={m} label="Admin" removable />)
              : <div className="inh-row" style={{ cursor: 'default' }}><div className="inh-row__main"><div className="inh-row__sub">No admins assigned.</div></div></div>}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="inh-section" style={{ margin: '4px 0 10px' }}>Homeowners</div>
            {onAddMember && <button className="inh-link" style={{ fontSize: 12.5 }} onClick={() => setPicker('homeowner')}>+ Add homeowner</button>}
          </div>
          <div className="inh-card" style={{ overflow: 'hidden' }}>
            {hos.length ? hos.map(m => <Member key={m.id} m={m} label="Homeowner" removable />)
              : <div className="inh-row" style={{ cursor: 'default' }}><div className="inh-row__main"><div className="inh-row__sub">No homeowner assigned yet.</div></div></div>}
          </div>
        </div>
      </div>

      {picker && (
        <Sheet title={picker === 'admin' ? 'Add admin to project' : 'Add homeowner to project'} onClose={() => setPicker(null)}>
          <p className="body-2" style={{ marginBottom: 14 }}>Pick a {picker} to give access to this project.</p>
          {candidates.length === 0 && <p className="body-2">No more {picker}s to add. Create one from the Users screen first.</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {candidates.map(h => (
              <button key={h.id} className="inh-row" disabled={busy} onClick={() => add(h.id)}
                style={{ width: '100%', border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
                <Avatar initials={h.initials} light />
                <div className="inh-row__main">
                  <div className="inh-row__title" style={{ fontSize: 14.5 }}>{h.name}</div>
                  {h.contact && <div className="inh-row__sub">{h.contact}</div>}
                </div>
                <Icon name="plus" size={18} color="var(--inh-charcoal)" />
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}

/* =================== PLAN & STORAGE (owner) =================== */
const GB = 1024 * 1024 * 1024;
function fmtBytes(b) {
  if (b >= GB) return (b / GB).toFixed(2) + ' GB';
  if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(0) + ' KB';
  return b + ' B';
}

export function PlanScreen({ users = [], projects = [], storageBytes = 0 }) {
  const STORAGE_LIMIT = 10 * GB;
  const internal = users.filter(u => u.role === 'owner' || u.role === 'admin').length;
  const homeowners = users.filter(u => u.role === 'homeowner').length;
  const pct = Math.min(100, Math.round((storageBytes / STORAGE_LIMIT) * 100));
  const features = ['Progress photo upload', 'Document management', 'Client portal access'];

  const UsageRow = ({ icon, label, value, sub, warn }) => (
    <div className="inh-row" style={{ cursor: 'default' }}>
      <div className="inh-row__ico" style={{ background: 'var(--surface-2)' }}><Icon name={icon} size={18} color="var(--fg-2)" /></div>
      <div className="inh-row__main">
        <div className="inh-row__title" style={{ fontSize: 14.5 }}>{label}</div>
        {sub && <div className="inh-row__sub">{sub}</div>}
      </div>
      <div className="inh-figure" style={{ fontSize: 15, color: warn ? 'var(--error)' : 'var(--fg-1)' }}>{value}</div>
    </div>
  );

  return (
    <div className="inh-scroll">
      <div className="inh-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="inh-hero" style={{ padding: 20 }}>
          <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>Your plan</div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: 'var(--on-dark)', margin: '2px 0 16px' }}>INH Standard</div>
          <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>File storage</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, marginTop: 2 }}>
            <div className="inh-figure" style={{ color: 'var(--inh-lime)', fontSize: 26 }}>{fmtBytes(storageBytes)}</div>
            <div style={{ color: 'var(--on-dark-2)', fontSize: 14, paddingBottom: 3 }}>/ 10 GB</div>
          </div>
          <div style={{ height: 9, background: 'rgba(255,255,255,.16)', borderRadius: 6, marginTop: 10, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: pct + '%', background: pct > 90 ? 'var(--warning)' : 'var(--inh-lime)' }} />
          </div>
          <div className="meta" style={{ color: 'var(--on-dark-2)', marginTop: 8 }}>{pct}% used</div>
        </div>

        <div>
          <div className="inh-section">Usage</div>
          <div className="inh-card" style={{ overflow: 'hidden' }}>
            <UsageRow icon="shield-check" label="Internal users" sub="Owner / Admin / Staff" value={`${internal}`} />
            <UsageRow icon="users" label="Homeowner accounts" sub="Unlimited" value={`${homeowners}`} />
            <UsageRow icon="building" label="Active projects" sub="Unlimited" value={`${projects.length}`} />
          </div>
        </div>

        <div>
          <div className="inh-section">Included</div>
          <div className="inh-card" style={{ overflow: 'hidden' }}>
            {features.map(f => (
              <div key={f} className="inh-row" style={{ cursor: 'default' }}>
                <div className="inh-row__ico" style={{ background: 'var(--inh-lime-tint)' }}><Icon name="check" size={18} color="var(--inh-charcoal)" stroke={2.6} /></div>
                <div className="inh-row__main"><div className="inh-row__title" style={{ fontSize: 14.5 }}>{f}</div></div>
              </div>
            ))}
          </div>
        </div>

        <p className="meta" style={{ textAlign: 'center' }}>Low on space? Delete an old project from the Projects list to free its photos and documents.</p>
      </div>
    </div>
  );
}

/* =================== BACKUP & EXPORT (owner only) =================== */
/* Escape a value for CSV: wrap in quotes if it contains a comma, quote, or
   newline; double up embedded quotes. Excel opens .csv directly, so this
   also works as an "Excel file" from the user's perspective. */
function csvCell(v) {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function toCsv(rows) {
  if (!rows || !rows.length) return '';
  const cols = Object.keys(rows[0]);
  const head = cols.map(csvCell).join(',');
  const body = rows.map(r => cols.map(c => csvCell(r[c])).join(',')).join('\r\n');
  return head + '\r\n' + body;
}
function downloadCsv(name, csv) {
  // BOM so Excel picks up UTF-8 (Malaysian names / RM symbols stay readable).
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const BACKUP_KEY = 'inh_last_backup_at';
export function getLastBackupAt() {
  try { const v = localStorage.getItem(BACKUP_KEY); return v ? new Date(v) : null; } catch { return null; }
}
export function setLastBackupAt(when = new Date()) {
  try { localStorage.setItem(BACKUP_KEY, when.toISOString()); } catch {/* ignore */}
}
export function backupIsDue() {
  const last = getLastBackupAt();
  if (!last) return true;
  return (Date.now() - last.getTime()) > 30 * 86400000;
}

export function BackupScreen({ onExport }) {
  const [busy, setBusy] = useState(null);   // 'all' | key of one file
  const [err, setErr] = useState('');
  const [last, setLast] = useState(getLastBackupAt());
  const [counts, setCounts] = useState(null);

  const dayDiff = last ? Math.floor((Date.now() - last.getTime()) / 86400000) : null;
  const overdue = last == null || dayDiff > 30;
  const lastLabel = !last ? 'Never'
    : dayDiff === 0 ? 'Today'
    : dayDiff === 1 ? 'Yesterday'
    : dayDiff + ' days ago';

  const runExport = async (which) => {
    if (!onExport) { setErr('Backup is only available when signed in to a live account.'); return; }
    setBusy(which); setErr('');
    try {
      const data = await onExport();
      const stamp = new Date().toISOString().slice(0, 10);
      const files = {
        projects:        ['projects',         toCsv(data.projects)],
        projectPayments: ['client_payments',  toCsv(data.projectPayments)],
        updates:         ['updates',          toCsv(data.updates)],
        documents:       ['documents',        toCsv(data.documents)],
        fees:            ['fees_contractors', toCsv(data.fees)],
      };
      const list = which === 'all' ? Object.keys(files) : [which];
      for (const k of list) {
        const [base, csv] = files[k];
        if (!csv) continue;
        downloadCsv(`inh-${base}-${stamp}.csv`, csv);
      }
      const now = new Date();
      setLastBackupAt(now); setLast(now);
      setCounts({
        projects: data.projects.length, updates: data.updates.length,
        documents: data.documents.length, fees: data.fees.length,
        projectPayments: data.projectPayments.length,
      });
    } catch (e) {
      setErr(e?.message || 'Export failed.');
    } finally {
      setBusy(null);
    }
  };

  const Row = ({ icon, label, sub, k }) => (
    <div className="inh-row" style={{ cursor: 'default' }}>
      <div className="inh-row__ico" style={{ background: 'var(--surface-2)' }}>
        <Icon name={icon} size={18} color="var(--fg-2)" />
      </div>
      <div className="inh-row__main">
        <div className="inh-row__title" style={{ fontSize: 14.5 }}>{label}</div>
        {sub && <div className="inh-row__sub">{sub}</div>}
      </div>
      <button onClick={() => runExport(k)} disabled={!!busy}
        style={{ border: '1px solid var(--border-strong)', background: 'var(--surface)', color: 'var(--fg-1)', borderRadius: 10, padding: '6px 12px', fontSize: 13, fontWeight: 600, cursor: busy ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
        <Icon name="download" size={14} />
        {busy === k ? 'Exporting…' : 'CSV'}
      </button>
    </div>
  );

  return (
    <div className="inh-scroll">
      <div className="inh-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="inh-hero" style={{ padding: 20 }}>
          <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>Backup &amp; export</div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, color: 'var(--on-dark)', margin: '2px 0 4px' }}>Keep a copy off the server</div>
          <div style={{ color: 'var(--on-dark-2)', fontSize: 13, lineHeight: 1.45 }}>
            Download all projects, updates, documents and fees as CSV files. Excel opens them directly. Do this at least once a month so you always have a recent copy.
          </div>
          <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 8, height: 8, borderRadius: 999, background: overdue ? 'var(--warning)' : 'var(--inh-lime)' }} />
            <div style={{ color: 'var(--on-dark)', fontSize: 13.5, fontWeight: 600 }}>Last backup: {lastLabel}</div>
          </div>
        </div>

        {overdue && (
          <div className="inh-card" style={{ padding: 14, background: 'var(--warning-tint, #fff6e5)', border: '1px solid var(--warning)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <Icon name="alert-triangle" size={20} color="var(--warning)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: 'var(--fg-1)', fontSize: 14 }}>Backup is due</div>
              <div className="inh-row__sub">
                {last == null
                  ? 'You haven’t exported a backup from this device yet. Download one now so no client, invoice, or fee history can be lost.'
                  : `Your last backup was ${dayDiff} days ago. Please export a fresh copy — the recommended cadence is at least once a month.`}
              </div>
            </div>
          </div>
        )}

        <div>
          <div className="inh-section">Download all at once</div>
          <div className="inh-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Full backup</div>
                <div className="inh-row__sub">Projects, client payments, updates, documents and fees — 5 CSV files.</div>
              </div>
              <button onClick={() => runExport('all')} disabled={!!busy}
                style={{ border: 'none', background: 'var(--inh-lime)', color: 'var(--inh-charcoal)', borderRadius: 12, padding: '10px 16px', fontSize: 14, fontWeight: 700, cursor: busy ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Icon name="download" size={16} color="var(--inh-charcoal)" />
                {busy === 'all' ? 'Exporting…' : 'Download all'}
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="inh-section">Individual files</div>
          <div className="inh-card" style={{ overflow: 'hidden' }}>
            <Row icon="building" label="Projects" sub="Code, name, address, stage, quotation, received total." k="projects" />
            <Row icon="wallet" label="Client payments" sub="Each payment received against a project quotation." k="projectPayments" />
            <Row icon="image" label="Updates" sub="Progress-photo entries (metadata only, not the images)." k="updates" />
            <Row icon="file-text" label="Documents" sub="Contracts, invoices, plans (metadata + storage path)." k="documents" />
            <Row icon="dollar-sign" label="Fees (contractors)" sub="Money-out records — pending, released and on-hold." k="fees" />
          </div>
        </div>

        {counts && !err && (
          <div className="inh-card" style={{ padding: 12, background: 'var(--success-tint, #e6f6ec)', border: '1px solid var(--success)' }}>
            <div style={{ fontWeight: 700, color: 'var(--fg-1)', fontSize: 13.5 }}>Backup saved to your Downloads folder</div>
            <div className="inh-row__sub">
              {counts.projects} projects · {counts.projectPayments} client payments · {counts.updates} updates · {counts.documents} documents · {counts.fees} fees
            </div>
          </div>
        )}
        {err && (
          <div className="inh-card" style={{ padding: 12, background: '#fdecec', border: '1px solid var(--error)' }}>
            <div style={{ fontWeight: 700, color: 'var(--error)', fontSize: 13.5 }}>{err}</div>
          </div>
        )}

        <p className="meta" style={{ textAlign: 'center' }}>
          Photos and document files stay in Supabase Storage — this backup captures the records that describe them.
          For the actual image / PDF files, download them from each project.
        </p>
      </div>
    </div>
  );
}

/* =================== MORE =================== */
export function MoreScreen({ role, profile, onUsers, onTeam, onAddAccount, onPlan, onBackup, backupDue, onSignOut, onEditName, onChangePassword, onSettings, onSupport, onAllProjects, onManageUpdates }) {
  const meta = INH_DATA.roleMeta[role];
  const name = profile?.name || meta.person;
  const initials = profile?.initials || meta.initials;
  const Group = ({ children }) => <div className="inh-card" style={{ overflow: 'hidden' }}>{children}</div>;
  const Item = ({ icon, label, danger, onClick, tint, dot }) => (
    <div className="inh-row" onClick={onClick}>
      <div className="inh-row__ico" style={{ background: tint || 'var(--surface-2)' }}>
        <Icon name={icon} size={19} color={danger ? 'var(--error)' : tint ? 'var(--inh-charcoal)' : 'var(--fg-2)'} />
      </div>
      <div className="inh-row__main">
        <div className="inh-row__title" style={{ fontSize: 14.5, color: danger ? 'var(--error)' : 'var(--fg-1)', display: 'flex', alignItems: 'center', gap: 8 }}>
          {label}
          {dot && <span style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--warning)' }} aria-label="Overdue" />}
        </div>
      </div>
      {!danger && <Icon name="chevron-right" size={17} color="var(--fg-3)" />}
    </div>
  );
  return (
    <div className="inh-scroll">
      <div className="inh-pad" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="inh-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
          <Avatar initials={initials} size={52} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 17 }}>{name}</div>
            <div className="inh-row__sub">{meta.sub}</div>
          </div>
          <RoleBadge role={role} />
        </div>

        {role === 'owner' && (
          <div>
            <div className="inh-section">{t('Owner tools')}</div>
            <Group>
              <Item icon="users" label={t('Users')} tint="var(--inh-lime-tint)" onClick={onUsers} />
              <Item icon="shield-check" label={t('Team & Access')} tint="var(--inh-lime-tint)" onClick={onTeam} />
              {onPlan && <Item icon="wallet" label={t('Plan & storage')} tint="var(--inh-lime-tint)" onClick={onPlan} />}
              {onBackup && <Item icon="download" label={t('Backup & export')} tint="var(--inh-lime-tint)" onClick={onBackup} dot={backupDue} />}
            </Group>
          </div>
        )}

        {role === 'admin' && onAddAccount && (
          <div>
            <div className="inh-section">{t('Staff tools')}</div>
            <Group>
              <Item icon="user-plus" label={t('Add account')} tint="var(--inh-lime-tint)" onClick={onAddAccount} />
            </Group>
          </div>
        )}

        <div>
          <div className="inh-section">{role === 'homeowner' ? t('My home') : t('Projects')}</div>
          <Group>
            <Item icon="building" label={role === 'homeowner' ? t('My properties') : t('All projects')} onClick={onAllProjects} />
            <Item icon="message-circle" label={t('Project contacts')} onClick={onTeam} />
            {CAN_EDIT(role) && <Item icon="image" label={t('Manage updates')} onClick={onManageUpdates} />}
          </Group>
        </div>

        <div>
          <div className="inh-section">{t('Account')}</div>
          <Group>
            <Item icon="user" label={t('Edit my name')} onClick={onEditName} />
            {onChangePassword && <Item icon="lock" label={t('Change password')} onClick={onChangePassword} />}
            <Item icon="settings" label={t('Settings & language')} onClick={onSettings} />
            <Item icon="help-circle" label={t('Support')} onClick={onSupport} />
          </Group>
        </div>

        <Group><Item icon="log-out" label={t('Sign out')} danger onClick={onSignOut} /></Group>
        <p className="meta" style={{ textAlign: 'center' }}>INH Project Management v2.1</p>
      </div>
    </div>
  );
}

/* =================== COMMISSION & PROFIT (owner + admin) ===================
   Owner: every project and every staff member's commission.
   Admin: only the projects they can see (RLS) and only their own commission
   claims; project commission totals come from the server as aggregates so the
   profit is correct without exposing other staff members' claims. */
export function ProfitScreen({ fees = INH_DATA.projects, commTotals = null, commissions = [], isOwner = false, meId = null, onOpenProject, onOpenCommission }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('Profit');
  const commByProject = commTotals || commissionTotalsFrom(commissions);
  const rows = fees.map(p => ({ p, ...calcProfit(p, commByProject) }));
  const withQ = rows.filter(r => r.value > 0);
  const tot = rows.reduce((a, r) => ({
    value: a.value + r.value, fees: a.fees + (Number(r.p.committed) || 0), feesRel: a.feesRel + (Number(r.p.released) || 0),
    comm: a.comm + r.comm, commRel: a.commRel + r.commReleased,
    profit: a.profit + (r.value > 0 ? r.profit : 0), received: a.received + (Number(r.p.received) || 0),
  }), { value: 0, fees: 0, feesRel: 0, comm: 0, commRel: 0, profit: 0, received: 0 });
  const margin = tot.value > 0 ? (tot.profit / tot.value) * 100 : null;

  // Commission summary: owner → per staff; admin → their own claims.
  const mineOnly = isOwner ? commissions : commissions.filter(c => !meId || c.staff_id === meId);
  const byStaff = {};
  mineOnly.forEach(c => {
    const k = c.staff_id || c.staff_name || '—';
    const b = byStaff[k] || (byStaff[k] = { name: c.staff_name || 'Staff', total: 0, released: 0, pending: 0, pendingN: 0, notN: 0, projects: new Set() });
    const amt = Number(c.amount) || 0;
    if (c.status === 'not_released') { b.notN += 1; return; }
    b.total += amt;
    if (c.status === 'released') b.released += amt; else { b.pending += amt; b.pendingN += 1; }
    if (c.project_id) b.projects.add(c.project_id);
  });
  const staffList = Object.values(byStaff).sort((a, b) => b.total - a.total);
  const my = staffList[0] || { total: 0, released: 0, pending: 0, pendingN: 0, notN: 0, projects: new Set() };

  const words = searchWords(q);
  const sorters = {
    'Profit': (a, b) => (b.value > 0) - (a.value > 0) || b.profit - a.profit,
    'Margin': (a, b) => (b.margin ?? -Infinity) - (a.margin ?? -Infinity),
    'Name': (a, b) => String(a.p.name).localeCompare(String(b.p.name)),
  };
  const visible = rows.filter(r => matchesProject(r.p, words)).sort(sorters[sort]);

  const tile = (label, val, sub, hi, neg) => (
    <div style={{ flex: '1 1 140px', background: hi ? 'rgba(214,224,60,0.14)' : 'rgba(255,255,255,0.06)', border: hi ? '1px solid rgba(214,224,60,0.35)' : 'none', borderRadius: 12, padding: '11px 13px' }}>
      <div style={{ fontSize: 11, color: 'var(--on-dark-2)', fontWeight: 600 }}>{label}</div>
      <div className="inh-figure" style={{ fontSize: 16, color: hi ? (neg ? '#ff8a7a' : 'var(--inh-lime)') : 'var(--on-dark)', marginTop: 2 }}>{val}</div>
      {sub && <div style={{ fontSize: 10.5, color: 'var(--on-dark-2)', marginTop: 1 }}>{sub}</div>}
    </div>
  );
  const line = (label, val, opts = {}) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 13, ...(opts.style || {}) }}>
      <span style={{ color: 'var(--fg-2)' }}>{label}</span>
      <span style={{ fontWeight: 700, color: opts.color || 'var(--fg-1)' }}>{val}</span>
    </div>
  );

  return (
    <div className="inh-scroll">
      <div className="inh-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="inh-hero">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 14 }}>
            <Icon name="shield" size={15} color="var(--inh-lime)" />
            <span className="inh-eyebrow" style={{ color: 'var(--on-dark-2)' }}>{isOwner ? 'Owner · All projects' : `Your projects · ${rows.length}`}</span>
          </div>
          <div className="inh-eyebrow" style={{ color: 'var(--on-dark-2)', marginBottom: 3 }}>Est. profit</div>
          <div className="display" style={{ color: tot.profit < 0 ? '#ff8a7a' : 'var(--inh-lime)', fontSize: 38, marginBottom: 4 }}>{rm(tot.profit)}</div>
          <div style={{ fontSize: 12, color: 'var(--on-dark-2)', marginBottom: 14 }}>
            {margin != null ? `${margin.toFixed(1)}% margin · ` : ''}{withQ.length} of {rows.length} projects have a quotation{withQ.length < rows.length ? ' (others not counted)' : ''}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {tile('Project value', rm(tot.value), 'Quotation total')}
            {tile('Contractor fees', rm(tot.fees), `${rm(tot.feesRel)} released`)}
            {tile('Staff commission', rm(tot.comm), `${rm(tot.commRel)} released`)}
            {tile('Collected from client', rm(tot.received), null)}
          </div>
        </div>

        {/* Commission summary */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="inh-section">{isOwner ? 'Staff commission by staff' : 'My commission'}</div>
            {onOpenCommission && <button className="inh-link" style={{ fontSize: 12.5 }} onClick={onOpenCommission}>{isOwner ? 'Review all →' : 'Open my commission →'}</button>}
          </div>
          {isOwner ? (
            <div className="inh-card" style={{ overflow: 'hidden' }}>
              {staffList.length === 0 && <div style={{ padding: 16 }} className="inh-row__sub">No staff commission yet.</div>}
              {staffList.map((b, i) => (
                <div key={b.name + i} style={{ padding: '13px 16px', borderTop: i ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 12, cursor: onOpenCommission ? 'pointer' : 'default' }} onClick={onOpenCommission || undefined}>
                  <Avatar initials={String(b.name).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?"} size={34} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 14.5 }}>{b.name}</div>
                    <div className="meta">{b.projects.size} project{b.projects.size === 1 ? '' : 's'}{b.pendingN ? ` · ${b.pendingN} waiting for you` : ''}{b.notN ? ` · ${b.notN} not released` : ''}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="inh-figure" style={{ fontSize: 15 }}>{rm(b.total)}</div>
                    <div className="meta">{rm(b.released)} released{b.pending ? ` · ${rm(b.pending)} pending` : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="inh-card" style={{ padding: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[['Total', rm(my.total), 'var(--fg-1)'], ['Released', rm(my.released), 'var(--success)'], ['Waiting for boss', rm(my.pending), 'var(--warning)']].map(([l, v, c]) => (
                <div key={l} style={{ flex: '1 1 120px', background: 'var(--surface-2)', borderRadius: 10, padding: '10px 12px' }}>
                  <div className="meta">{l}</div>
                  <div className="inh-figure" style={{ fontSize: 16, color: c }}>{v}</div>
                </div>
              ))}
              {my.notN > 0 && <div className="meta" style={{ width: '100%' }}>{my.notN} claim{my.notN === 1 ? '' : 's'} not released by the boss.</div>}
            </div>
          )}
        </div>

        {/* Profit by project */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="inh-section" style={{ margin: 0 }}>Profit by project</div>
          <SearchBox value={q} onChange={setQ} />
          <div className="inh-chiprow" style={{ padding: 0 }}>
            <span className="meta" style={{ alignSelf: 'center', marginRight: 2 }}>Sort:</span>
            {Object.keys(sorters).map(c => <button key={c} className={'inh-chip' + (sort === c ? ' active' : '')} onClick={() => setSort(c)}>{c === 'Profit' ? 'Highest profit' : c === 'Margin' ? 'Best margin' : 'Name'}</button>)}
            {words.length > 0 && <span className="meta" style={{ alignSelf: 'center', marginLeft: 4 }}>{visible.length} found</span>}
          </div>
          {visible.length === 0 && (
            <div style={{ padding: '20px 14px', textAlign: 'center', background: 'var(--surface-2)', borderRadius: 12, color: 'var(--fg-2)' }}>
              {words.length ? <>No project matches “{q.trim()}”.</> : 'No projects yet.'}
            </div>
          )}
          <div className="inh-cardgrid">
            {visible.map(({ p, value, comm, commReleased, profit, margin: m }) => {
              const mine = !isOwner ? mineOnly.filter(c => c.project_id === p.id && c.status !== 'not_released').reduce((s, c) => s + (Number(c.amount) || 0), 0) : null;
              return (
                <div key={p.id} className="inh-card" style={{ padding: 16, cursor: onOpenProject ? 'pointer' : 'default' }} onClick={() => onOpenProject && onOpenProject(p)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16 }}>{p.name}</div>
                      <div className="inh-row__sub">{p.code}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="inh-figure" style={{ fontSize: 16, color: value > 0 ? (profit < 0 ? 'var(--error)' : 'var(--success)') : 'var(--fg-3)' }}>{value > 0 ? rm(profit) : '—'}</div>
                      <div className="meta">{m != null ? `${m.toFixed(1)}% margin` : 'No quotation'}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {line('Project value', value > 0 ? rm(value) : '—')}
                    {line('− Contractor fees', rm(p.committed || 0) + ((p.released || 0) < (p.committed || 0) ? ` (${rm(p.released || 0)} released)` : ''))}
                    {line('− Staff commission', rm(comm) + (comm > 0 && commReleased < comm ? ` (${rm(commReleased)} released)` : ''))}
                    {mine != null && mine > 0 && line('   of which yours', rm(mine), { style: { fontSize: 12 } })}
                    {(p.received || 0) > 0 && line('Collected from client', rm(p.received), { style: { fontSize: 12 } })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
