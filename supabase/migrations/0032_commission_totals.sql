-- Per-project staff-commission totals for the profit view.
-- Admins need the total commission on their projects to see an accurate
-- profit, but RLS only lets them read their OWN commission rows. This
-- SECURITY DEFINER function returns only aggregates (no staff names, no
-- individual claims), and only for projects the caller can already see
-- (owner: all; admin: projects they created or are a member of).
-- "Not released" claims are not a cost and are excluded.
create or replace function public.project_commission_totals()
returns table (project_id uuid, total numeric, released numeric)
language sql
stable
security definer
set search_path = public
as $$
  select c.project_id,
         sum(c.amount)                                          as total,
         sum(case when c.status = 'released' then c.amount else 0 end) as released
  from commissions c
  join projects p on p.id = c.project_id
  where c.status <> 'not_released'
    and (
      is_owner()
      or (
        "current_role"() = 'admin'::user_role
        and (
          p.created_by = auth.uid()
          or exists (select 1 from project_members m where m.project_id = p.id and m.user_id = auth.uid())
        )
      )
    )
  group by c.project_id;
$$;

revoke all on function public.project_commission_totals() from public, anon;
grant execute on function public.project_commission_totals() to authenticated;
