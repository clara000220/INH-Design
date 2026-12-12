/* INH — Supabase data access. Functions return data already mapped to the
   shape the UI expects, so screens stay presentational. RLS on the server
   decides what each role can actually read/write; these calls just ask. */
import { supabase } from './supabase.js';
import { compressImage } from './image.js';
import { DEFAULT_TEMPLATE } from './template.js';
import { paymentReleased } from './money.js';

/* ----------------------------- formatting ----------------------------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const TONES = ['#6b6355', '#8a7d6a', '#5e6b6a', '#76706a', '#7a6f63', '#646a5c'];

const d = (s) => (s ? new Date(s + (s.length === 10 ? 'T00:00:00' : '')) : null);
const fmtDate = (s) => { const x = d(s); return x ? `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}` : ''; };
const fmtDayMon = (s) => { const x = d(s); return x ? `${x.getDate()} ${MONTHS[x.getMonth()]}` : ''; };
const fmtRange = (a, b) => { const x = fmtDayMon(a), y = fmtDayMon(b); return x && y ? `${x} – ${y}` : (x || y || ''); };
const fmtSize = (n) => (n ? (n / 1048576).toFixed(1) + ' MB' : '');
const initialsOf = (name) => (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
const todayISO = () => { const d = new Date(); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

/* ------------------------------ profile ------------------------------- */
export async function getMyProfile() {
  const { data: u } = await supabase.auth.getUser();
  const id = u?.user?.id;
  if (!id) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
  if (error) throw error;
  return { ...data, initials: data.initials || initialsOf(data.full_name) };
}

export async function updateMyName(fullName) {
  const { data: u } = await supabase.auth.getUser();
  const id = u?.user?.id;
  const { error } = await supabase.from('profiles')
    .update({ full_name: fullName, initials: initialsOf(fullName) }).eq('id', id);
  if (error) throw error;
}

/* ------------------------------ projects ------------------------------ */
export async function listProjects() {
  // Join in the creator's profile so the Client Status card can show
  // "Created 1 Jun 2026 by Ali bin Ahmad". Older rows have created_by=null,
  // in which case creator stays null and the UI just shows the date.
  // Also pull in the phases + tasks so we can derive the SAME
  // auto-progress number the Overview shows — otherwise the Projects list
  // can drift (e.g. a stored projects.progress of 100 while the actual
  // phase/item state only adds up to 44 %).
  const { data, error } = await supabase.from('projects')
    .select('*, creator:created_by(full_name, role), phases(id, status, phase_tasks(id, done))')
    .order('code', { ascending: true });
  if (error) throw error;
  return (data || []).map(p => {
    // Mirror the Overview formula exactly: each phase is one unit of work.
    // Phase with sub-items → contributes items.length / items.done.
    // Phase without         → contributes 1 unit, done iff status='completed'.
    let t = 0, d = 0;
    (p.phases || []).forEach(ph => {
      const tks = ph.phase_tasks || [];
      if (tks.length > 0) {
        t += tks.length;
        d += tks.filter(x => x.done).length;
      } else {
        t += 1;
        if (ph.status === 'completed') d += 1;
      }
    });
    const derivedProgress = t > 0 ? Math.round((d / t) * 100) : (p.progress ?? 0);
    return {
      id: p.id, name: p.name, code: p.code, address: p.address, type: p.type,
      progress: derivedProgress,
      status: p.status, est_handover: p.est_handover,
      stage: p.stage, stage_dates: p.stage_dates || {}, stage_items: p.stage_items || {}, created_at: p.created_at,
      quotation: p.quotation, received_payments: p.received_payments || [],
      created_by: p.created_by || null,
      creator_name: p.creator?.full_name || null,
      creator_role: p.creator?.role || null,
    };
  });
}

// Ask the server for the next free project code. Done via a security-definer
// RPC so admins — whose RLS hides projects they don't own — still get the
// real next number, not a duplicate of a code they can't see.
export async function nextProjectCode() {
  const { data, error } = await supabase.rpc('next_project_code');
  if (error) throw error;
  return data;
}

export async function createProject({ name, code, address, type, est_handover }) {
  // Stamp the current user as the creator so the project history shows who
  // added it. Uses auth.uid() looked up client-side because the projects
  // table has no default on created_by.
  const { data: u } = await supabase.auth.getUser();
  const { data, error } = await supabase.from('projects')
    .insert({
      name, code, address, type,
      est_handover: est_handover || null,
      progress: 0, status: 'pending',
      created_by: u?.user?.id || null,
    })
    .select().single();
  if (error) throw error;
  return data;
}

// The owner-customised default project item template (or the built-in default).
export async function getProjectTemplate() {
  try {
    const { data } = await supabase.from('app_settings').select('project_template').eq('id', 1).maybeSingle();
    const tpl = data?.project_template;
    if (Array.isArray(tpl) && tpl.length) return tpl;
  } catch (e) { /* table may not exist yet → fall back */ }
  return DEFAULT_TEMPLATE;
}

// Owner-only: save the default project item template.
export async function saveProjectTemplate(template) {
  const { error } = await supabase.from('app_settings')
    .upsert({ id: 1, project_template: template, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function updateProjectProgress(id, progress) {
  const status = progress >= 100 ? 'ontrack' : undefined;
  const patch = { progress };
  if (status) patch.status = status;
  const { error } = await supabase.from('projects').update(patch).eq('id', id);
  if (error) throw error;
}

/* --------------------------- project detail --------------------------- */
export async function listPhases(projectId) {
  const { data, error } = await supabase.from('phases')
    .select('*, phase_tasks(id, title, note, done, sort_order, due_date, end_date)')
    .eq('project_id', projectId).order('sort_order', { ascending: true });
  if (error) throw error;
  return (data || []).map(p => ({
    id: p.id, name: p.name, status: p.status, pct: p.pct,
    dates: fmtRange(p.start_date, p.end_date),
    completed_at: p.completed_at || null,
    tasks: (p.phase_tasks || [])
      .slice().sort((a, b) => a.sort_order - b.sort_order)
      .map(t => ({ id: t.id, title: t.title, note: t.note || '', done: t.done, due_date: t.due_date, end_date: t.end_date })),
  }));
}

export async function addPhase(projectId, { name, status = 'upcoming', pct = 0, start_date, end_date, tasks = [] }) {
  const { data: rows } = await supabase.from('phases')
    .select('sort_order').eq('project_id', projectId).order('sort_order', { ascending: false }).limit(1);
  const sort_order = (rows?.[0]?.sort_order ?? 0) + 1;
  const { data: phase, error } = await supabase.from('phases').insert({
    project_id: projectId, name, status, pct,
    start_date: start_date || null, end_date: end_date || null, sort_order,
  }).select('id').single();
  if (error) throw error;
  const clean = (tasks || []).map(t => (typeof t === 'string' ? t : t?.title)).map(s => (s || '').trim()).filter(Boolean);
  if (clean.length) {
    const { error: te } = await supabase.from('phase_tasks').insert(
      clean.map((title, i) => ({ phase_id: phase.id, project_id: projectId, title, sort_order: i }))
    );
    if (te) throw te;
  }
  return phase.id;
}

// Add a single sub-task to an existing phase.
export async function addPhaseTask(phaseId, projectId, title) {
  const { data: rows } = await supabase.from('phase_tasks')
    .select('sort_order').eq('phase_id', phaseId).order('sort_order', { ascending: false }).limit(1);
  const sort_order = (rows?.[0]?.sort_order ?? -1) + 1;
  const { error } = await supabase.from('phase_tasks')
    .insert({ phase_id: phaseId, project_id: projectId, title: title.trim(), sort_order });
  if (error) throw error;
}

// Tick / untick a phase sub-task. Ticking auto-stamps today's end (completion)
// date; un-ticking clears it.
export async function setPhaseTaskDone(id, done) {
  const { error } = await supabase.from('phase_tasks')
    .update({ done, end_date: done ? todayISO() : null }).eq('id', id);
  if (error) throw error;
}

// Set/clear an item's end (completion) date.
export async function setPhaseTaskEnd(id, date) {
  const { error } = await supabase.from('phase_tasks').update({ end_date: date || null }).eq('id', id);
  if (error) throw error;
}

// Save the free-text remark on a sub-task.
export async function setPhaseTaskNote(id, note) {
  const { error } = await supabase.from('phase_tasks').update({ note: note || null }).eq('id', id);
  if (error) throw error;
}

// Set/clear an item's date. A dated item appears on the weekly schedule.
export async function setPhaseTaskDate(id, date) {
  const { error } = await supabase.from('phase_tasks').update({ due_date: date || null }).eq('id', id);
  if (error) throw error;
}

// Attach photos to a specific sub-task. Creates an update (tagged with task_id)
// so the photos also show in the Updates feed, and returns nothing.
export async function uploadTaskPhotos(projectId, taskId, room, files = []) {
  const { data: upd, error } = await supabase.from('updates')
    .insert({ project_id: projectId, room, task_id: taskId, is_new: true }).select('id').single();
  if (error) throw error;
  const list = Array.from(files);
  for (let i = 0; i < list.length; i++) {
    const f = await compressImage(list[i]);
    const safe = f.name.replace(/[^\w.\-]+/g, '_');
    const path = `${projectId}/${upd.id}/${i}-${safe}`;
    const { error: ue } = await supabase.storage.from('update-photos').upload(path, f, { upsert: false });
    if (ue) throw ue;
    const { error: pe } = await supabase.from('update_photos')
      .insert({ update_id: upd.id, storage_path: path, sort_order: i });
    if (pe) throw pe;
  }
  return upd.id;
}

// All photos attached to a sub-task, newest first, as signed URLs.
export async function listTaskPhotos(taskId) {
  const { data, error } = await supabase.from('updates')
    .select('id, captured_on, update_photos(storage_path, sort_order)')
    .eq('task_id', taskId).order('captured_on', { ascending: false });
  if (error) throw error;
  const paths = [];
  (data || []).forEach(u => (u.update_photos || [])
    .slice().sort((a, b) => a.sort_order - b.sort_order)
    .forEach(p => paths.push(p.storage_path)));
  if (!paths.length) return [];
  const { data: signed } = await supabase.storage.from('update-photos').createSignedUrls(paths, 3600);
  return (signed || []).map(s => s.signedUrl).filter(Boolean);
}

/* ------------------------------ plan / storage ------------------------------ */
// Total storage used (bytes) across photo + document buckets, for the plan meter.
export async function getStorageUsage() {
  const { data, error } = await supabase.rpc('storage_usage_bytes');
  if (error) throw error;
  return Number(data) || 0;
}

// Recursively remove everything under a bucket prefix (Supabase folders have id===null).
async function removeStorageFolder(bucket, prefix) {
  const { data: entries } = await supabase.storage.from(bucket).list(prefix, { limit: 1000 });
  if (!entries || !entries.length) return;
  const files = [];
  for (const e of entries) {
    const path = `${prefix}/${e.name}`;
    if (e.id === null) await removeStorageFolder(bucket, path);   // sub-folder
    else files.push(path);
  }
  if (files.length) await supabase.storage.from(bucket).remove(files);
}

// Owner-only: delete a project. Clears its storage files first (to free space),
// then deletes the row (DB rows cascade).
export async function deleteProject(id) {
  for (const bucket of ['update-photos', 'documents']) {
    try { await removeStorageFolder(bucket, id); } catch (e) { /* best effort */ }
  }
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw error;
}

// Edit a project's details (name, code, address, type, est. handover).
export async function updateProject(id, patch = {}) {
  const clean = {};
  ['name', 'code', 'address', 'type', 'est_handover', 'stage', 'stage_dates', 'stage_items', 'quotation', 'received_payments'].forEach(k => {
    if (patch[k] !== undefined) clean[k] = patch[k] === '' ? null : patch[k];
  });
  const { error } = await supabase.from('projects').update(clean).eq('id', id);
  if (error) throw error;
}

// Owner-only: manually mark a project's fees as Complete (even if the
// derived pending > 0), or reopen it. On the server, projects_update
// policy already gates this to owner/admin editors; the RLS also allows
// the admin creator — so we only expose the toggle on the client to owner.
export async function setFeesComplete(id, complete) {
  const { data: u } = await supabase.auth.getUser();
  const patch = complete
    ? { fees_marked_complete_at: new Date().toISOString(), fees_marked_complete_by: u?.user?.id || null }
    : { fees_marked_complete_at: null, fees_marked_complete_by: null };
  const { error } = await supabase.from('projects').update(patch).eq('id', id);
  if (error) throw error;
}

/* ---- Staff commissions ----
   RLS: staff see their own claims, the owner sees all. Only the owner can
   change status (a DB trigger enforces it and stamps decided_by/decided_at). */
const mapCommission = (c) => ({
  id: c.id,
  staff_id: c.staff_id,
  staff_name: c.staff?.full_name || 'Staff',
  project_id: c.project_id,
  project_name: c.project?.name || '',
  project_code: c.project?.code || '',
  title: c.title,
  amount: Number(c.amount) || 0,
  percent: c.percent != null ? Number(c.percent) : null,
  base_amount: c.base_amount != null ? Number(c.base_amount) : null,
  note: c.note || '',
  status: c.status,
  decided_by_name: c.decider?.full_name || '',
  decided_at: c.decided_at,
  decision_note: c.decision_note || '',
  created_at: c.created_at,
  date: fmtDate(c.created_at),
});
const COMMISSION_SELECT = '*, staff:staff_id(full_name), decider:decided_by(full_name), project:project_id(name, code)';

export async function listCommissions() {
  const { data, error } = await supabase.from('commissions')
    .select(COMMISSION_SELECT).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapCommission);
}
// Per-project commission totals the caller may see (aggregates only — see
// migration 0032). Returns { [project_id]: { total, released } }.
export async function listCommissionTotals() {
  const { data, error } = await supabase.rpc('project_commission_totals');
  if (error) throw error;
  const map = {};
  (data || []).forEach(r => { map[r.project_id] = { total: Number(r.total) || 0, released: Number(r.released) || 0 }; });
  return map;
}
export async function addCommission({ title, amount, note, project_id, staff_id, percent, base_amount }) {
  // staff_id is only honoured for the owner (adding on behalf of a staff
  // member); for everyone else the DB trigger forces it to auth.uid().
  const row = { title, amount, note: note || null, project_id: project_id || null, percent: percent || null, base_amount: base_amount || null };
  if (staff_id) row.staff_id = staff_id;
  const { data, error } = await supabase.from('commissions')
    .insert(row)
    .select(COMMISSION_SELECT).single();
  if (error) throw error;
  return mapCommission(data);
}
export async function updateCommission(id, { title, amount, note, project_id, staff_id, percent, base_amount }) {
  const patch = { title, amount, note: note || null, project_id: project_id || null, percent: percent || null, base_amount: base_amount || null };
  if (staff_id) patch.staff_id = staff_id;
  const { data, error } = await supabase.from('commissions')
    .update(patch)
    .eq('id', id).select(COMMISSION_SELECT).single();
  if (error) throw error;
  return mapCommission(data);
}
export async function setCommissionStatus(id, status, decision_note) {
  const patch = { status };
  if (decision_note !== undefined) patch.decision_note = decision_note || null;
  const { data, error } = await supabase.from('commissions')
    .update(patch).eq('id', id).select(COMMISSION_SELECT).single();
  if (error) throw error;
  return mapCommission(data);
}
export async function deleteCommission(id) {
  const { error } = await supabase.from('commissions').delete().eq('id', id);
  if (error) throw error;
}

/* ---- Owner backup: pull every project, update, document, and payment ----
   All queries respect RLS, so this only succeeds for owner accounts. Each
   returned row includes the project code so the CSVs are joinable in Excel. */
export async function exportBackup() {
  const [projRes, updRes, docRes, payRes] = await Promise.all([
    supabase.from('projects').select('*').order('code'),
    supabase.from('updates').select('*, projects(code, name)').order('captured_on', { ascending: false }),
    supabase.from('documents').select('*, projects(code, name)').order('created_at', { ascending: false }),
    supabase.from('payments').select('*, projects(code, name)').order('created_at', { ascending: false }),
  ]);
  const err = [projRes, updRes, docRes, payRes].find(r => r.error);
  if (err) throw err.error;

  const projects = (projRes.data || []).map(p => ({
    code: p.code, name: p.name, address: p.address || '', type: p.type || '',
    status: p.status || '', progress: p.progress ?? '', stage: p.stage || '',
    est_handover: p.est_handover || '',
    quotation: p.quotation ?? '',
    received_total: (p.received_payments || []).reduce((s, r) => s + (Number(r.amount) || 0), 0),
    received_count: (p.received_payments || []).length,
    created_at: p.created_at || '',
  }));

  const projPayments = (projRes.data || []).flatMap(p =>
    (p.received_payments || []).map(r => ({
      project_code: p.code, project_name: p.name,
      amount: Number(r.amount) || 0, date: r.date || '', note: r.note || '',
    }))
  );

  const updates = (updRes.data || []).map(u => ({
    project_code: u.projects?.code || '', project_name: u.projects?.name || '',
    room: u.room || '', captured_on: u.captured_on || '', is_new: u.is_new ? 'yes' : 'no',
    created_at: u.created_at || '',
  }));

  const documents = (docRes.data || []).map(d => ({
    project_code: d.projects?.code || '', project_name: d.projects?.name || '',
    name: d.name || '', kind: d.kind || '', file_size_bytes: d.file_size ?? '',
    issued_on: d.issued_on || '', ready: d.ready ? 'yes' : 'no',
    storage_path: d.storage_path || '', created_at: d.created_at || '',
  }));

  const fees = (payRes.data || []).map(p => ({
    project_code: p.projects?.code || '', project_name: p.projects?.name || '',
    contractor: p.contractor || '', stage: p.stage || '', amount: Number(p.amount) || 0,
    method: p.method || '', status: p.status || '', due_date: p.due_date || '',
    released_at: p.released_at || '', created_at: p.created_at || '',
  }));

  return { projects, projectPayments: projPayments, updates, documents, fees };
}

export async function deletePhase(id) {
  const { error } = await supabase.from('phases').delete().eq('id', id);
  if (error) throw error;
}

export async function deletePhaseTask(id) {
  const { error } = await supabase.from('phase_tasks').delete().eq('id', id);
  if (error) throw error;
}

export async function deleteScheduleItem(id) {
  const { error } = await supabase.from('schedule_items').delete().eq('id', id);
  if (error) throw error;
}

// Update an existing phase (e.g. mark complete, change pct/status/name/dates).
export async function updatePhase(id, patch = {}) {
  const clean = {};
  ['name', 'status', 'pct', 'start_date', 'end_date', 'completed_at'].forEach(k => {
    if (patch[k] !== undefined) clean[k] = patch[k];
  });
  if (clean.status === 'completed' && patch.pct === undefined) clean.pct = 100;
  // Auto-stamp completed_at when transitioning to completed, and clear it
  // when reopening — but only if the caller didn't supply its own value.
  if (patch.status === 'completed' && patch.completed_at === undefined) {
    clean.completed_at = new Date().toISOString();
  } else if (patch.status && patch.status !== 'completed' && patch.completed_at === undefined) {
    clean.completed_at = null;
  }
  const { error } = await supabase.from('phases').update(clean).eq('id', id);
  if (error) throw error;
}

// Persist a new phase order. Writes sort_order = array index for each id,
// which self-heals any gaps/duplicates from earlier inserts.
export async function reorderPhases(orderedIds = []) {
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await supabase.from('phases').update({ sort_order: i }).eq('id', orderedIds[i]);
    if (error) throw error;
  }
}

// Persist a new sub-task order within a phase.
export async function reorderPhaseTasks(orderedIds = []) {
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await supabase.from('phase_tasks').update({ sort_order: i }).eq('id', orderedIds[i]);
    if (error) throw error;
  }
}

export async function addScheduleItem(projectId, { title, scheduled_date, state = 'upcoming' }) {
  const { error } = await supabase.from('schedule_items')
    .insert({ project_id: projectId, title, scheduled_date, state });
  if (error) throw error;
}

// Update a schedule item's state (e.g. tick it complete, or reopen it).
export async function setScheduleState(id, state) {
  const { error } = await supabase.from('schedule_items').update({ state }).eq('id', id);
  if (error) throw error;
}

export async function listSchedule(projectId) {
  const { data, error } = await supabase.from('schedule_items')
    .select('*').eq('project_id', projectId).order('scheduled_date', { ascending: true });
  if (error) throw error;
  return (data || []).map(s => {
    const x = d(s.scheduled_date);
    return {
      id: s.id, title: s.title, state: s.state, iso: s.scheduled_date,
      day: x ? DAYS[x.getDay()] : '', date: x ? String(x.getDate()) : '',
      when: s.state === 'today' ? 'Today' : (x ? DAYS[x.getDay()][0] + DAYS[x.getDay()].slice(1).toLowerCase() : ''),
    };
  });
}

export async function listUpdates(projectId) {
  const { data, error } = await supabase.from('updates')
    .select('*, update_photos(storage_path, sort_order)').eq('project_id', projectId)
    .order('captured_on', { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const sorted = (u) => (u.update_photos || []).slice().sort((a, b) => a.sort_order - b.sort_order);
  // Sign EVERY photo path in one batch so the detail view can show them all,
  // not just the first-photo thumbnail on the tile.
  const allPaths = rows.flatMap(u => sorted(u).map(p => p.storage_path)).filter(Boolean);
  const urlByPath = {};
  if (allPaths.length) {
    const { data: signed } = await supabase.storage.from('update-photos').createSignedUrls(allPaths, 3600);
    (signed || []).forEach(s => { if (s.signedUrl) urlByPath[s.path] = s.signedUrl; });
  }
  return rows.map((u, i) => {
    const paths = sorted(u).map(p => p.storage_path);
    const urls = paths.map(p => urlByPath[p]).filter(Boolean);
    return {
      id: u.id, room: u.room, isNew: u.is_new,
      date: fmtDate(u.captured_on),
      captured_on: u.captured_on || null,
      created_at: u.created_at || null,
      count: paths.length,
      tone: TONES[i % TONES.length],
      thumb: urls[0] || null,
      photos: urls,
    };
  });
}

// Create an update and upload its photos to the update-photos bucket.
// Path convention: <project_id>/<update_id>/<n>-<file> so storage RLS can
// extract the project id from the first segment.
export async function uploadUpdate(projectId, room, files = []) {
  const { data: upd, error } = await supabase.from('updates')
    .insert({ project_id: projectId, room, is_new: true }).select('id').single();
  if (error) throw error;
  const list = Array.from(files);
  for (let i = 0; i < list.length; i++) {
    const f = await compressImage(list[i]);
    const safe = f.name.replace(/[^\w.\-]+/g, '_');
    const path = `${projectId}/${upd.id}/${i}-${safe}`;
    const { error: ue } = await supabase.storage.from('update-photos').upload(path, f, { upsert: false });
    if (ue) throw ue;
    const { error: pe } = await supabase.from('update_photos')
      .insert({ update_id: upd.id, storage_path: path, sort_order: i });
    if (pe) throw pe;
  }
  return upd.id;
}

export async function listDocuments(projectId) {
  const { data, error } = await supabase.from('documents')
    .select('*').eq('project_id', projectId).order('created_at', { ascending: false });
  if (error) throw error;
  const kindLabel = { invoice: 'PDF', plan: 'PDF', doc: 'PDF' };
  return (data || []).map(doc => ({
    id: doc.id, name: doc.name, kind: doc.kind, ready: doc.ready, storage_path: doc.storage_path,
    stage: doc.stage || null,
    file_size: doc.file_size,
    issued_on: doc.issued_on,
    meta: doc.ready
      ? [kindLabel[doc.kind], fmtSize(doc.file_size), fmtDate(doc.issued_on)].filter(Boolean).join(' · ')
      : 'Available after handover',
  }));
}

// Upload a document file and register it. Path: <project_id>/<ts>-<file>.
// Pass `stage` (measure / quotation / contract / deposit) to tag the doc so
// the Client Status card can list it under that stage. Leave stage undefined
// for a project-wide document that only shows in the Documents tab.
export async function uploadDocument(projectId, file, { name, kind = 'doc', stage = null } = {}) {
  const safe = file.name.replace(/[^\w.\-]+/g, '_');
  const path = `${projectId}/${Date.now()}-${safe}`;
  const { error: ue } = await supabase.storage.from('documents').upload(path, file, { upsert: false });
  if (ue) throw ue;
  const { error } = await supabase.from('documents').insert({
    project_id: projectId, name: name || file.name, kind,
    file_size: file.size, storage_path: path, ready: true,
    issued_on: new Date().toISOString().slice(0, 10),
    stage: stage || null,
  });
  if (error) throw error;
}

export async function getDocumentUrl(storagePath) {
  const { data, error } = await supabase.storage.from('documents').createSignedUrl(storagePath, 3600);
  if (error) throw error;
  return data.signedUrl;
}

/* ------------------------------- fees --------------------------------- */
// Owner-only at the RLS layer; non-owners get an empty payments set.
export async function listProjectFees() {
  const [{ data: projects, error: pe }, { data: payments, error: ye }] = await Promise.all([
    supabase.from('projects').select('*, marker:fees_marked_complete_by(full_name)').order('code'),
    supabase.from('payments').select('project_id, amount, status, items'),
  ]);
  if (pe) throw pe;
  if (ye) throw ye;
  const byProject = {};
  (payments || []).forEach(p => {
    const b = byProject[p.project_id] || (byProject[p.project_id] = {
      committed: 0, released: 0, pending: 0, pendingN: 0, releasedN: 0, overdueN: 0, holdN: 0,
    });
    const amt = Number(p.amount) || 0;
    // Stage-aware: released stages count as released even while the
    // payment itself is still pending (see lib/money.js).
    const rel = paymentReleased(p);
    b.committed += amt;
    b.released += rel;
    b.pending += amt - rel;
    if (p.status === 'released') b.releasedN += 1;
    if (p.status === 'pending')  b.pendingN += 1;
    if (p.status === 'overdue')  b.overdueN += 1;
    if (p.status === 'hold')     b.holdN    += 1;
  });
  return (projects || []).map(p => {
    const b = byProject[p.id] || { committed: 0, released: 0, pending: 0, pendingN: 0, releasedN: 0, overdueN: 0, holdN: 0 };
    // Round to the sen so float noise (e.g. 1e-12) never blocks "Complete".
    const r2 = (n) => Math.round(n * 100) / 100;
    b.committed = r2(b.committed); b.released = r2(b.released); b.pending = r2(b.pending);
    return {
      id: p.id, name: p.name, code: p.code, status: p.status, address: p.address || '',
      committed: b.committed, released: b.released, pending: b.pending,
      pendingN: b.pendingN, releasedN: b.releasedN, overdueN: b.overdueN, holdN: b.holdN,
      releasedPct: b.committed ? Math.round((b.released / b.committed) * 100) : 0,
      // For the owner's profit view: project value (quotation) and what the
      // client has paid so far (received_payments is [{amount, date, note}]).
      quotation: Number(p.quotation) || 0,
      received: (Array.isArray(p.received_payments) ? p.received_payments : [])
        .reduce((s, r) => s + (Number(r?.amount) || 0), 0),
      fees_marked_complete_at: p.fees_marked_complete_at || null,
      fees_marked_complete_by_name: p.marker?.full_name || null,
    };
  });
}

export async function listPayments(projectId) {
  const { data, error } = await supabase.from('payments')
    .select('*').eq('project_id', projectId).order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(p => ({
    id: p.id, contractor: p.contractor, stage: p.stage, amount: Number(p.amount),
    status: p.status, method: p.method, due_date: p.due_date, items: p.items || [],
    approved_at: p.approved_at || null,
    approved_by: p.approved_by || null,
    date: p.status === 'released'
      ? 'Released ' + fmtDayMon(p.released_at || p.due_date)
      : p.status === 'overdue' ? 'Overdue ' + fmtDayMon(p.due_date)
      : p.status === 'hold' ? 'On hold'
      : p.due_date ? 'Due ' + fmtDayMon(p.due_date) : '',
  }));
}

// Owner-only: mark a payment as approved (freezes the amount for admins).
// The DB trigger silently ignores the update if called by a non-owner, so
// we also check role client-side to fail loudly rather than pretending it
// worked.
export async function approvePayment(id) {
  const { data: u } = await supabase.auth.getUser();
  const { data: prof } = await supabase.from('profiles').select('role').eq('id', u?.user?.id).single();
  if (prof?.role !== 'owner') throw new Error('Only an owner can approve a payment.');
  const { error } = await supabase.from('payments')
    .update({ approved_at: new Date().toISOString(), approved_by: u.user.id })
    .eq('id', id);
  if (error) throw error;
}
export async function unapprovePayment(id) {
  const { data: u } = await supabase.auth.getUser();
  const { data: prof } = await supabase.from('profiles').select('role').eq('id', u?.user?.id).single();
  if (prof?.role !== 'owner') throw new Error('Only an owner can revoke approval.');
  const { error } = await supabase.from('payments')
    .update({ approved_at: null, approved_by: null }).eq('id', id);
  if (error) throw error;
}

export async function setPaymentStatus(id, status) {
  const { error } = await supabase.from('payments').update({ status }).eq('id', id);
  if (error) throw error; // trigger writes the audit row + stamps released_at
}

// Count of payments awaiting owner approval (for the reminder badge).
export async function pendingPaymentCount() {
  const { count, error } = await supabase.from('payments')
    .select('id', { count: 'exact', head: true }).in('status', ['pending', 'overdue']);
  if (error) throw error;
  return count || 0;
}

// Staff (RLS): add a contractor payment. Admins may only add a pending request.
export async function addPayment(projectId, { contractor, stage, amount, method, due_date, status = 'pending', items = [] }) {
  const { error } = await supabase.from('payments').insert({
    project_id: projectId, contractor, stage, amount,
    method, due_date: due_date || null, status, items,
  });
  if (error) throw error;
}

// Owner-only: edit a payment's details.
export async function updatePayment(id, patch = {}) {
  const clean = {};
  ['contractor', 'stage', 'amount', 'method', 'due_date', 'status', 'items'].forEach(k => {
    if (patch[k] !== undefined) clean[k] = (k !== 'items' && patch[k] === '') ? null : patch[k];
  });
  const { error } = await supabase.from('payments').update(clean).eq('id', id);
  if (error) throw error;
}

// Owner-only: delete a payment.
export async function deletePayment(id) {
  const { error } = await supabase.from('payments').delete().eq('id', id);
  if (error) throw error;
}

export async function listAudit() {
  const { data, error } = await supabase.from('audit_log')
    .select('*').order('created_at', { ascending: false }).limit(20);
  if (error) throw error;
  return (data || []).map(a => ({
    actor: a.actor_label, action: a.action,
    when: new Date(a.created_at).toLocaleString('en-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
  }));
}

/* ---------------------------- users / team ---------------------------- */
export async function listUsers() {
  const [{ data: profiles, error: pe }, { data: members, error: me }] = await Promise.all([
    supabase.from('profiles').select('*').order('role'),
    supabase.from('project_members').select('user_id'),
  ]);
  if (pe) throw pe;
  if (me) throw me;
  const counts = {};
  (members || []).forEach(m => { counts[m.user_id] = (counts[m.user_id] || 0) + 1; });
  return (profiles || []).map(u => ({
    id: u.id, name: u.full_name, contact: u.contact, role: u.role,
    initials: u.initials || initialsOf(u.full_name),
    projects: counts[u.id] || 0,
  }));
}

// Owner/admin: create a client account directly (temp password, no email
// confirmation). Runs through the admin-create-user Edge Function, which holds
// the service_role key server-side and re-checks the caller's role.
export async function adminCreateUser({ email, password, fullName, role = 'homeowner' }) {
  // NOTE: the deployed Edge Function's URL slug is 'bright-service' (Supabase
  // locks the slug at creation; the dashboard title was renamed but the slug
  // stays). The app must invoke by slug, so this string must match the slug.
  const { data, error } = await supabase.functions.invoke('bright-service', {
    body: { email, password, full_name: fullName, role },
  });
  if (error) {
    let msg = error.message || 'Could not create account';
    try { const ctx = await error.context?.json?.(); if (ctx?.error) msg = ctx.error; } catch { /* ignore */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

// Store the login + temporary password for an account just created, so the
// owner can look them up later. RLS limits SELECT to the owner.
export async function saveCredential(userId, login, tempPassword) {
  const { error } = await supabase.from('account_credentials')
    .upsert({ user_id: userId, login, temp_password: tempPassword });
  if (error) throw error;
}

// Owner-only: map of user_id -> { login, tempPassword }. Returns {} for
// non-owners (RLS filters the rows out).
export async function listCredentials() {
  const { data, error } = await supabase.from('account_credentials')
    .select('user_id, login, temp_password');
  if (error) throw error;
  const map = {};
  (data || []).forEach(c => { map[c.user_id] = { login: c.login, tempPassword: c.temp_password }; });
  return map;
}

// Any signed-in user can change their own password. Verifies the current
// password by re-signing-in first, then updates. On success we also clear
// the account_credentials.temp_password row so the owner is no longer able
// to see the (now stale) initial password — it's the user's private
// password from this point on.
export async function changeMyPassword({ currentPassword, newPassword }) {
  const { data: sess } = await supabase.auth.getUser();
  const email = sess?.user?.email;
  if (!email) throw new Error('Not signed in.');
  if (!currentPassword) throw new Error('Please enter your current password.');
  if (!newPassword || newPassword.length < 8) throw new Error('New password must be at least 8 characters.');
  if (newPassword === currentPassword) throw new Error('New password must differ from the current one.');

  // Verify the current password. Success re-issues the session; on failure
  // the existing session is untouched so the user isn't kicked out.
  const { error: verifyErr } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
  if (verifyErr) throw new Error('Current password is incorrect.');

  const { error: upErr } = await supabase.auth.updateUser({ password: newPassword });
  if (upErr) throw new Error(upErr.message || 'Could not update password.');

  // Best-effort: clear the mirrored temp password so it stops leaking to the
  // owner's Users screen. RLS lets a user delete their own credentials row.
  try { await supabase.from('account_credentials').delete().eq('user_id', sess.user.id); } catch { /* ignore */ }
}

// Owner-only: reset a user's password to a fresh random string via an Edge
// Function. Returns { password, login } — the plaintext is available exactly
// once so the owner can copy it and share via WhatsApp; the auth store keeps
// only the hashed version. The Users screen credentials map is refreshed
// separately after this call resolves.
export async function resetUserPassword(userId) {
  const { data, error } = await supabase.functions.invoke('admin-reset-password', {
    body: { userId },
  });
  if (error) {
    let msg = error.message || 'Could not reset password';
    try { const ctx = await error.context?.json?.(); if (ctx?.error) msg = ctx.error; } catch { /* ignore */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;    // { ok, password, login }
}

// Owner-only: permanently delete a user (auth account + profile + memberships +
// stored credentials cascade). Enforced server-side in the delete_user function.
export async function deleteUser(userId) {
  const { error } = await supabase.rpc('delete_user', { target: userId });
  if (error) throw error;
}

// Owner-only: change a user's role. RLS (profiles_owner_all) + the
// guard_profile_role trigger enforce that only an owner can do this server-side.
export async function setUserRole(userId, role) {
  const { error } = await supabase.from('profiles')
    .update({ role }).eq('id', userId);
  if (error) throw error;
}

export async function listHomeowners() {
  const { data, error } = await supabase.from('profiles')
    .select('id, full_name, initials').eq('role', 'homeowner').order('full_name');
  if (error) throw error;
  return (data || []).map(u => ({ id: u.id, name: u.full_name, initials: u.initials || initialsOf(u.full_name) }));
}

// Notes & feedback thread on a project's client status (members + homeowner).
export async function listStatusNotes(projectId) {
  const { data, error } = await supabase.from('status_notes')
    .select('id, body, created_at, author:author_id(full_name, role)')
    .eq('project_id', projectId).order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(n => ({ id: n.id, body: n.body, at: n.created_at, author: n.author?.full_name || 'Someone', role: n.author?.role || 'homeowner' }));
}

export async function addStatusNote(projectId, body) {
  const { error } = await supabase.from('status_notes').insert({ project_id: projectId, body: String(body).trim() });
  if (error) throw error;
}

// Owner-only: the project ids a user is assigned to (for the Users screen).
export async function listUserProjects(userId) {
  const { data, error } = await supabase.from('project_members')
    .select('project_id').eq('user_id', userId);
  if (error) throw error;
  return (data || []).map(r => r.project_id);
}

export async function listMembers(projectId) {
  const { data, error } = await supabase.from('project_members')
    .select('user_id, profiles(full_name, initials, role)').eq('project_id', projectId);
  if (error) throw error;
  return (data || []).map(m => ({
    id: m.user_id, name: m.profiles?.full_name, role: m.profiles?.role,
    initials: m.profiles?.initials || initialsOf(m.profiles?.full_name),
  }));
}

export async function addMember(projectId, userId) {
  const { error } = await supabase.from('project_members')
    .insert({ project_id: projectId, user_id: userId });
  if (error) throw error;
}

export async function removeMember(projectId, userId) {
  const { error } = await supabase.from('project_members')
    .delete().eq('project_id', projectId).eq('user_id', userId);
  if (error) throw error;
}
