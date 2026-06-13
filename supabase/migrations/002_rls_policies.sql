-- FORGE: Row Level Security Policies
-- Run after 001_initial_schema.sql

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

create or replace function get_user_org_role(p_org_id uuid)
returns user_role as $$
  select role from org_members
  where org_id = p_org_id and user_id = auth.uid()
  limit 1;
$$ language sql security definer stable;

create or replace function is_org_admin(p_org_id uuid)
returns boolean as $$
  select exists (
    select 1 from org_members
    where org_id = p_org_id and user_id = auth.uid() and role = 'org_admin'
  );
$$ language sql security definer stable;

create or replace function is_org_member(p_org_id uuid)
returns boolean as $$
  select exists (
    select 1 from org_members
    where org_id = p_org_id and user_id = auth.uid()
  );
$$ language sql security definer stable;

create or replace function is_team_lead_or_admin(p_team_id uuid)
returns boolean as $$
  select exists (
    select 1 from team_members tm
    join org_members om on om.user_id = auth.uid() and om.org_id = (
      select org_id from teams where id = p_team_id
    )
    where tm.team_id = p_team_id and tm.user_id = auth.uid()
    and (tm.role in ('team_lead', 'org_admin') or om.role = 'org_admin')
  );
$$ language sql security definer stable;

-- ============================================================
-- ENABLE RLS ON ALL TABLES
-- ============================================================

alter table organizations enable row level security;
alter table profiles enable row level security;
alter table org_members enable row level security;
alter table org_invites enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table projects enable row level security;
alter table tasks enable row level security;
alter table task_attachments enable row level security;
alter table task_comments enable row level security;
alter table bom_items enable row level security;
alter table code_versions enable row level security;
alter table ai_reviews enable row level security;
alter table ai_review_issues enable row level security;
alter table briefings enable row level security;
alter table alerts enable row level security;
alter table activity_feed enable row level security;

-- ============================================================
-- PROFILES POLICIES
-- ============================================================

create policy "profiles_select_own" on profiles for select using (id = auth.uid());
create policy "profiles_update_own" on profiles for update using (id = auth.uid());
-- Org members can see each other's profiles
create policy "profiles_select_org_member" on profiles for select using (
  exists (
    select 1 from org_members om1
    join org_members om2 on om1.org_id = om2.org_id
    where om1.user_id = auth.uid() and om2.user_id = profiles.id
  )
);

-- ============================================================
-- ORGANIZATIONS POLICIES
-- ============================================================

create policy "orgs_select_member" on organizations for select using (is_org_member(id));
create policy "orgs_insert_auth" on organizations for insert with check (auth.uid() is not null);
create policy "orgs_update_admin" on organizations for update using (is_org_admin(id));
create policy "orgs_delete_admin" on organizations for delete using (is_org_admin(id));

-- ============================================================
-- ORG MEMBERS POLICIES
-- ============================================================

create policy "org_members_select_member" on org_members for select using (is_org_member(org_id));
create policy "org_members_insert_admin" on org_members for insert with check (is_org_admin(org_id));
create policy "org_members_update_admin" on org_members for update using (is_org_admin(org_id));
create policy "org_members_delete_admin" on org_members for delete using (is_org_admin(org_id) or user_id = auth.uid());

-- ============================================================
-- INVITES POLICIES
-- ============================================================

create policy "invites_select_admin" on org_invites for select using (is_org_admin(org_id));
create policy "invites_insert_admin" on org_invites for insert with check (is_org_admin(org_id));
create policy "invites_delete_admin" on org_invites for delete using (is_org_admin(org_id));
-- Allow anyone with valid token to read their own invite
create policy "invites_select_by_token" on org_invites for select using (
  email = (select email from profiles where id = auth.uid())
);

-- ============================================================
-- TEAMS POLICIES
-- ============================================================

create policy "teams_select_member" on teams for select using (is_org_member(org_id));
create policy "teams_insert_admin" on teams for insert with check (is_org_admin(org_id));
create policy "teams_update_lead_admin" on teams for update using (is_team_lead_or_admin(id));
create policy "teams_delete_admin" on teams for delete using (is_org_admin(org_id));

-- ============================================================
-- TEAM MEMBERS POLICIES
-- ============================================================

create policy "team_members_select_org" on team_members for select using (
  is_org_member((select org_id from teams where id = team_id))
);
create policy "team_members_insert_lead" on team_members for insert with check (
  is_team_lead_or_admin(team_id)
);
create policy "team_members_delete_lead" on team_members for delete using (
  is_team_lead_or_admin(team_id) or user_id = auth.uid()
);

-- ============================================================
-- PROJECTS POLICIES
-- ============================================================

create policy "projects_select_org" on projects for select using (is_org_member(org_id));
create policy "projects_insert_lead" on projects for insert with check (
  is_team_lead_or_admin(team_id)
);
create policy "projects_update_lead" on projects for update using (
  is_team_lead_or_admin(team_id)
);
create policy "projects_delete_admin" on projects for delete using (is_org_admin(org_id));

-- ============================================================
-- TASKS POLICIES
-- ============================================================

create policy "tasks_select_org" on tasks for select using (is_org_member(org_id));
create policy "tasks_insert_member" on tasks for insert with check (is_org_member(org_id));
create policy "tasks_update_member" on tasks for update using (
  is_org_member(org_id) and (
    assignee_id = auth.uid() or
    created_by = auth.uid() or
    is_team_lead_or_admin((select team_id from projects where id = project_id))
  )
);
create policy "tasks_delete_lead" on tasks for delete using (
  is_team_lead_or_admin((select team_id from projects where id = project_id))
);

-- ============================================================
-- TASK ATTACHMENTS POLICIES
-- ============================================================

create policy "attachments_select_org" on task_attachments for select using (
  is_org_member((select org_id from tasks where id = task_id))
);
create policy "attachments_insert_member" on task_attachments for insert with check (
  is_org_member((select org_id from tasks where id = task_id))
);
create policy "attachments_delete_own_or_lead" on task_attachments for delete using (
  uploaded_by = auth.uid() or
  is_team_lead_or_admin((select team_id from projects where id = (select project_id from tasks where id = task_id)))
);

-- ============================================================
-- TASK COMMENTS POLICIES
-- ============================================================

create policy "comments_select_org" on task_comments for select using (
  is_org_member((select org_id from tasks where id = task_id))
);
create policy "comments_insert_member" on task_comments for insert with check (
  is_org_member((select org_id from tasks where id = task_id))
);
create policy "comments_update_own" on task_comments for update using (user_id = auth.uid());
create policy "comments_delete_own_or_lead" on task_comments for delete using (
  user_id = auth.uid() or
  is_team_lead_or_admin((select team_id from projects where id = (select project_id from tasks where id = task_id)))
);

-- ============================================================
-- BOM ITEMS POLICIES
-- ============================================================

create policy "bom_select_org" on bom_items for select using (is_org_member(org_id));
create policy "bom_insert_member" on bom_items for insert with check (is_org_member(org_id));
create policy "bom_update_member" on bom_items for update using (is_org_member(org_id));
create policy "bom_delete_lead" on bom_items for delete using (
  is_team_lead_or_admin((select team_id from projects where id = project_id))
);

-- ============================================================
-- CODE VERSIONS POLICIES
-- ============================================================

create policy "versions_select_org" on code_versions for select using (is_org_member(org_id));
create policy "versions_insert_lead" on code_versions for insert with check (is_org_member(org_id));
create policy "versions_delete_lead" on code_versions for delete using (
  is_team_lead_or_admin((select team_id from projects where id = project_id))
);

-- ============================================================
-- AI REVIEWS POLICIES
-- ============================================================

-- Members only see reviews that have been released to them
create policy "reviews_select_member" on ai_reviews for select using (
  is_org_member(org_id) and (
    released_to_member = true or
    is_team_lead_or_admin((select team_id from projects where id = project_id))
  )
);
-- Leads/admins see all reviews in their org
create policy "reviews_select_lead" on ai_reviews for select using (
  is_team_lead_or_admin((select team_id from projects where id = project_id))
);
create policy "reviews_insert_system" on ai_reviews for insert with check (is_org_member(org_id));
create policy "reviews_update_lead" on ai_reviews for update using (
  is_team_lead_or_admin((select team_id from projects where id = project_id))
);

-- ============================================================
-- AI REVIEW ISSUES POLICIES
-- ============================================================

create policy "issues_select" on ai_review_issues for select using (
  exists (
    select 1 from ai_reviews r
    where r.id = review_id and (
      r.released_to_member = true or
      is_team_lead_or_admin((select team_id from projects where id = r.project_id))
    )
  )
);
create policy "issues_update_lead" on ai_review_issues for update using (
  exists (
    select 1 from ai_reviews r
    join projects p on p.id = r.project_id
    where r.id = review_id and is_team_lead_or_admin(p.team_id)
  )
);

-- ============================================================
-- BRIEFINGS POLICIES
-- ============================================================

create policy "briefings_select_lead_admin" on briefings for select using (
  is_org_member(org_id) and get_user_org_role(org_id) in ('org_admin', 'team_lead')
);
create policy "briefings_insert_system" on briefings for insert with check (is_org_member(org_id));

-- ============================================================
-- ALERTS POLICIES
-- ============================================================

create policy "alerts_select_target" on alerts for select using (
  target_user_id = auth.uid() or is_org_admin(org_id)
);
create policy "alerts_insert_system" on alerts for insert with check (is_org_member(org_id));
create policy "alerts_update_target" on alerts for update using (
  target_user_id = auth.uid() or is_org_admin(org_id)
);

-- ============================================================
-- ACTIVITY FEED POLICIES
-- ============================================================

create policy "activity_select_org" on activity_feed for select using (is_org_member(org_id));
create policy "activity_insert_member" on activity_feed for insert with check (is_org_member(org_id));

-- ============================================================
-- REALTIME PUBLICATIONS
-- ============================================================

-- Enable realtime for key tables
alter publication supabase_realtime add table tasks;
alter publication supabase_realtime add table activity_feed;
alter publication supabase_realtime add table alerts;
alter publication supabase_realtime add table ai_reviews;
alter publication supabase_realtime add table briefings;
