export type UserRole = 'org_admin' | 'team_lead' | 'member';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'backlog' | 'in_progress' | 'in_review' | 'done';
export type StockStatus = 'in_stock' | 'low' | 'out_of_stock' | 'on_order';
export type ReviewSeverity = 'critical' | 'warning' | 'suggestion';
export type ReviewStatus = 'pending' | 'approved' | 'dismissed';
export type AlertType = 'task_overdue' | 'member_inactive' | 'pr_unreviewed' | 'critical_review';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AIProvider = 'openrouter' | 'ollama' | 'anthropic';
export type Currency = 'INR' | 'USD';

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  github_username: string | null;
  email: string;
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  ai_provider: AIProvider;
  ai_model: string;
  briefing_timezone: string;
  briefing_email_enabled: boolean;
  created_at: string;
}

export interface OrgMember {
  id: string;
  org_id: string;
  user_id: string;
  role: UserRole;
  last_active_at: string;
  profile?: Profile;
}

export interface Team {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  color: string;
  created_by: string;
  created_at: string;
}

export interface Project {
  id: string;
  team_id: string;
  org_id: string;
  name: string;
  description: string | null;
  color: string;
  github_repo_url: string | null;
  github_repo_owner: string | null;
  github_repo_name: string | null;
  currency: Currency;
  status: string;
  created_by: string;
  created_at: string;
  last_activity_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  org_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  created_by: string;
  due_date: string | null;
  labels: string[];
  github_pr_url: string | null;
  github_pr_number: number | null;
  position: number;
  ai_review_id: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  assignee?: Profile;
}

export interface TaskAttachment {
  id: string;
  task_id: string;
  uploaded_by: string;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  created_at: string;
}

export interface BOMItem {
  id: string;
  project_id: string;
  org_id: string;
  part_name: string;
  part_number: string | null;
  quantity: number;
  unit: string;
  supplier: string | null;
  supplier_url: string | null;
  unit_cost: number;
  currency: Currency;
  stock_status: StockStatus;
  notes: string | null;
  created_at: string;
}

export interface CodeVersion {
  id: string;
  project_id: string;
  commit_sha: string;
  commit_message: string;
  author_name: string;
  author_avatar: string | null;
  branch: string;
  is_release: boolean;
  release_tag: string | null;
  release_name: string | null;
  github_url: string;
  related_task_id: string | null;
  committed_at: string;
}

export interface AIReview {
  id: string;
  task_id: string;
  project_id: string;
  org_id: string;
  triggered_by: string;
  pr_number: number | null;
  pr_url: string | null;
  status: ReviewStatus;
  ai_provider: string;
  ai_model: string;
  issue_count_critical: number;
  issue_count_warning: number;
  issue_count_suggestion: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
  released_to_member: boolean;
  released_at: string | null;
  error_message: string | null;
  created_at: string;
  issues?: AIReviewIssue[];
}

export interface AIReviewIssue {
  id: string;
  review_id: string;
  severity: ReviewSeverity;
  file_path: string | null;
  line_number: number | null;
  line_end: number | null;
  issue_title: string;
  issue_description: string;
  suggested_fix: string | null;
  mentor_status: ReviewStatus;
  mentor_note: string | null;
  order_index: number;
}

export interface Briefing {
  id: string;
  org_id: string;
  title: string;
  summary: string;
  overdue_tasks_count: number;
  inactive_members_count: number;
  pending_reviews_count: number;
  at_risk_projects_count: number;
  raw_data: Record<string, unknown> | null;
  email_sent: boolean;
  created_at: string;
}

export interface Alert {
  id: string;
  org_id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  description: string;
  entity_type: string | null;
  entity_id: string | null;
  target_user_id: string | null;
  read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface ActivityEntry {
  id: string;
  org_id: string;
  team_id: string | null;
  project_id: string | null;
  task_id: string | null;
  actor_id: string | null;
  action: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  actor?: Profile;
}

export interface GitHubCommit {
  sha: string;
  commit: {
    message: string;
    author: { name: string; date: string };
  };
  author: { login: string; avatar_url: string } | null;
  html_url: string;
}

export interface GitHubPR {
  number: number;
  title: string;
  html_url: string;
  head: { ref: string; sha: string };
  base: { ref: string };
  state: string;
}

export interface AIReviewRequest {
  taskId: string;
  projectId: string;
  orgId: string;
  triggeredBy: 'task_completion' | 'github_pr';
  code?: string;
  fileContents?: Array<{ name: string; content: string }>;
  taskTitle: string;
  taskDescription?: string;
  prNumber?: number;
  prUrl?: string;
}

export interface ParsedReviewIssue {
  severity: ReviewSeverity;
  file_path?: string;
  line_number?: number;
  line_end?: number;
  issue_title: string;
  issue_description: string;
  suggested_fix?: string;
}
