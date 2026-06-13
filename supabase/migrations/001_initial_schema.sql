-- FORGE: Initial Schema Migration
-- Run this in your Supabase SQL Editor

-- Enable necessary extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

create type user_role as enum ('org_admin', 'team_lead', 'member');
create type task_priority as enum ('low', 'medium', 'high', 'critical');
create type task_status as enum ('backlog', 'in_progress', 'in_review', 'done');
create type stock_status as enum ('in_stock', 'low', 'out_of_stock', 'on_order');
create type review_severity as enum ('critical', 'warning', 'suggestion');
create type review_status as enum ('pending', 'approved', 'dismissed');
create type alert_type as enum ('task_overdue', 'member_inactive', 'pr_unreviewed', 'critical_review');
create type alert_severity as enum ('info', 'warning', 'critical');
create type ai_provider as enum ('openrouter', 'ollama', 'anthropic');
create type currency as enum ('INR', 'USD');

-- ============================================================
-- ORGANIZATIONS
-- ============================================================

create table organizations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  github_pat_encrypted text, -- encrypted PAT stored server-side only
  github_webhook_secret text,
  ai_provider ai_provider not null default 'openrouter',
  ai_model text not null default 'deepseek/deepseek-coder-v2-instruct:free',
  briefing_timezone text not null default 'Asia/Kolkata',
  briefing_email_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- PROFILES (extends Supabase auth.users)
-- ============================================================

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  github_username text,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- ORG MEMBERS
-- ============================================================

create table org_members (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role user_role not null default 'member',
  invited_by uuid references profiles(id),
  joined_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  unique(org_id, user_id)
);

create index idx_org_members_org on org_members(org_id);
create index idx_org_members_user on org_members(user_id);

-- ============================================================
-- INVITES
-- ============================================================

create table org_invites (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  email text not null,
  role user_role not null default 'member',
  token text not null unique default encode(gen_random_bytes(32), 'hex'),
  invited_by uuid not null references profiles(id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================
-- TEAMS
-- ============================================================

create table teams (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  color text not null default '#7C3AED',
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_teams_org on teams(org_id);

create table team_members (
  id uuid primary key default uuid_generate_v4(),
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role user_role not null default 'member',
  added_at timestamptz not null default now(),
  unique(team_id, user_id)
);

create index idx_team_members_team on team_members(team_id);
create index idx_team_members_user on team_members(user_id);

-- ============================================================
-- PROJECTS
-- ============================================================

create table projects (
  id uuid primary key default uuid_generate_v4(),
  team_id uuid not null references teams(id) on delete cascade,
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  color text not null default '#4F46E5',
  github_repo_url text,
  github_repo_owner text,
  github_repo_name text,
  github_webhook_id text,
  currency currency not null default 'INR',
  status text not null default 'active',
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now()
);

create index idx_projects_team on projects(team_id);
create index idx_projects_org on projects(org_id);

-- ============================================================
-- TASKS
-- ============================================================

create table tasks (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references projects(id) on delete cascade,
  org_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  description text,
  status task_status not null default 'backlog',
  priority task_priority not null default 'medium',
  assignee_id uuid references profiles(id),
  created_by uuid not null references profiles(id),
  due_date date,
  labels text[] default '{}',
  github_pr_url text,
  github_pr_number integer,
  position float not null default 0,
  ai_review_id uuid, -- set after review runs
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index idx_tasks_project on tasks(project_id);
create index idx_tasks_org on tasks(org_id);
create index idx_tasks_assignee on tasks(assignee_id);
create index idx_tasks_status on tasks(status);

-- ============================================================
-- TASK ATTACHMENTS
-- ============================================================

create table task_attachments (
  id uuid primary key default uuid_generate_v4(),
  task_id uuid not null references tasks(id) on delete cascade,
  uploaded_by uuid not null references profiles(id),
  file_name text not null,
  file_url text not null,
  file_size integer not null,
  mime_type text not null,
  created_at timestamptz not null default now()
);

create index idx_attachments_task on task_attachments(task_id);

-- ============================================================
-- TASK COMMENTS
-- ============================================================

create table task_comments (
  id uuid primary key default uuid_generate_v4(),
  task_id uuid not null references tasks(id) on delete cascade,
  user_id uuid not null references profiles(id),
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- BOM ITEMS
-- ============================================================

create table bom_items (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references projects(id) on delete cascade,
  org_id uuid not null references organizations(id) on delete cascade,
  part_name text not null,
  part_number text,
  quantity integer not null default 1,
  unit text not null default 'pcs',
  supplier text,
  supplier_url text,
  unit_cost decimal(12, 2) not null default 0,
  currency currency not null default 'INR',
  stock_status stock_status not null default 'in_stock',
  notes text,
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_bom_project on bom_items(project_id);

-- ============================================================
-- CODE VERSIONS (GitHub commits/releases)
-- ============================================================

create table code_versions (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null references projects(id) on delete cascade,
  org_id uuid not null references organizations(id) on delete cascade,
  commit_sha text not null,
  commit_message text not null,
  author_name text not null,
  author_avatar text,
  branch text not null default 'main',
  is_release boolean not null default false,
  release_tag text,
  release_name text,
  github_url text not null,
  related_task_id uuid references tasks(id),
  committed_at timestamptz not null,
  synced_at timestamptz not null default now()
);

create index idx_versions_project on code_versions(project_id);

-- ============================================================
-- AI REVIEWS
-- ============================================================

create table ai_reviews (
  id uuid primary key default uuid_generate_v4(),
  task_id uuid not null references tasks(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  org_id uuid not null references organizations(id) on delete cascade,
  triggered_by text not null default 'task_completion', -- 'task_completion' | 'github_pr'
  pr_number integer,
  pr_url text,
  status review_status not null default 'pending',
  ai_provider text not null,
  ai_model text not null,
  raw_prompt text,
  raw_response text,
  issue_count_critical integer not null default 0,
  issue_count_warning integer not null default 0,
  issue_count_suggestion integer not null default 0,
  reviewed_by uuid references profiles(id),
  reviewed_at timestamptz,
  released_to_member boolean not null default false,
  released_at timestamptz,
  error_message text,
  created_at timestamptz not null default now()
);

create index idx_reviews_task on ai_reviews(task_id);
create index idx_reviews_project on ai_reviews(project_id);
create index idx_reviews_status on ai_reviews(status);

create table ai_review_issues (
  id uuid primary key default uuid_generate_v4(),
  review_id uuid not null references ai_reviews(id) on delete cascade,
  severity review_severity not null,
  file_path text,
  line_number integer,
  line_end integer,
  issue_title text not null,
  issue_description text not null,
  suggested_fix text,
  mentor_status review_status not null default 'pending',
  mentor_note text,
  order_index integer not null default 0
);

create index idx_issues_review on ai_review_issues(review_id);

-- ============================================================
-- BRIEFINGS
-- ============================================================

create table briefings (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  summary text not null,
  overdue_tasks_count integer not null default 0,
  inactive_members_count integer not null default 0,
  pending_reviews_count integer not null default 0,
  at_risk_projects_count integer not null default 0,
  raw_data jsonb,
  email_sent boolean not null default false,
  email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_briefings_org on briefings(org_id);

-- ============================================================
-- ALERTS
-- ============================================================

create table alerts (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  type alert_type not null,
  severity alert_severity not null default 'warning',
  title text not null,
  description text not null,
  entity_type text, -- 'task' | 'member' | 'project' | 'review'
  entity_id uuid,
  target_user_id uuid references profiles(id), -- who to notify
  read boolean not null default false,
  read_at timestamptz,
  email_sent boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_alerts_org on alerts(org_id);
create index idx_alerts_user on alerts(target_user_id);
create index idx_alerts_read on alerts(read);

-- ============================================================
-- ACTIVITY FEED
-- ============================================================

create table activity_feed (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid not null references organizations(id) on delete cascade,
  team_id uuid references teams(id) on delete set null,
  project_id uuid references projects(id) on delete set null,
  task_id uuid references tasks(id) on delete set null,
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index idx_activity_org on activity_feed(org_id);
create index idx_activity_project on activity_feed(project_id);
create index idx_activity_team on activity_feed(team_id);
create index idx_activity_created on activity_feed(created_at desc);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_organizations_updated before update on organizations for each row execute function update_updated_at();
create trigger trg_profiles_updated before update on profiles for each row execute function update_updated_at();
create trigger trg_teams_updated before update on teams for each row execute function update_updated_at();
create trigger trg_projects_updated before update on projects for each row execute function update_updated_at();
create trigger trg_tasks_updated before update on tasks for each row execute function update_updated_at();
create trigger trg_bom_updated before update on bom_items for each row execute function update_updated_at();

-- Update project last_activity when task changes
create or replace function update_project_activity()
returns trigger as $$
begin
  update projects set last_activity_at = now() where id = new.project_id;
  return new;
end;
$$ language plpgsql;

create trigger trg_task_activity after insert or update on tasks for each row execute function update_project_activity();

-- Auto-create profile on new user signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger trg_new_user after insert on auth.users for each row execute function handle_new_user();

-- Update member last_active
create or replace function update_member_activity()
returns trigger as $$
begin
  update org_members set last_active_at = now()
  where user_id = new.actor_id and org_id = new.org_id;
  return new;
end;
$$ language plpgsql;

create trigger trg_member_activity after insert on activity_feed for each row execute function update_member_activity();
