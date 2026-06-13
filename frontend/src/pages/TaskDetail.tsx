import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, Bot, Check, X, Eye, GitPullRequest, Clock, AlertTriangle, Send } from 'lucide-react';
import api from '@/lib/api';
import { cn, timeAgo, formatDate, statusColor, priorityColor, severityColor, severityIcon } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';

export default function TaskDetail() {
  const { projectId, taskId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { userRole } = useAppStore();
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => api.get(`/tasks/${taskId}`).then(r => r.data),
    enabled: !!taskId,
  });

  const isLead = userRole === 'org_admin' || userRole === 'team_lead';
  const review = task?.ai_reviews?.[0];
  const issues = review?.ai_review_issues || [];

  const handleApproveReview = async () => {
    await api.patch(`/reviews/${review.id}/approve`);
    qc.invalidateQueries({ queryKey: ['task', taskId] });
  };

  const handleReleaseReview = async () => {
    await api.patch(`/reviews/${review.id}/release`);
    qc.invalidateQueries({ queryKey: ['task', taskId] });
  };

  const handleIssueAction = async (issueId: string, status: string) => {
    await api.patch(`/reviews/${review.id}/issues/${issueId}`, { mentor_status: status });
    qc.invalidateQueries({ queryKey: ['task', taskId] });
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setPosting(true);
    await api.post(`/tasks/${taskId}/comments`, { content: comment.trim() });
    setComment('');
    setPosting(false);
    qc.invalidateQueries({ queryKey: ['task', taskId] });
  };

  if (isLoading) return <div className="flex items-center justify-center h-full text-text-muted">Loading task…</div>;
  if (!task) return <div className="flex items-center justify-center h-full text-text-muted">Task not found</div>;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(`/projects/${projectId}`)} className="text-text-muted hover:text-text-primary"><ArrowLeft size={16} /></button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">{task.title}</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className={cn('badge', statusColor[task.status])}>{task.status.replace('_', ' ')}</span>
            <span className={cn('text-xs font-medium', priorityColor[task.priority])}>{task.priority} priority</span>
            {task.due_date && <span className={cn('flex items-center gap-1 text-xs', new Date(task.due_date) < new Date() ? 'text-danger' : 'text-text-muted')}><Clock size={10} /> Due {formatDate(task.due_date)}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          {task.description && (
            <div className="glass-card p-5">
              <h3 className="text-xs text-text-muted uppercase tracking-widest mb-3">Description</h3>
              <p className="text-text-secondary text-sm leading-relaxed whitespace-pre-wrap">{task.description}</p>
            </div>
          )}

          {/* AI Review */}
          {review ? (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card overflow-hidden">
              <div className="flex items-center justify-between p-5 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <Bot size={16} className="text-primary" />
                  <span className="font-semibold">AI Code Review</span>
                  <span className={cn('badge', review.status === 'approved' ? 'bg-success/20 text-success' : review.status === 'pending' ? 'bg-amber/20 text-amber' : 'bg-text-muted/20 text-text-muted')}>
                    {review.status}
                  </span>
                  {review.released_to_member && <span className="badge bg-primary/20 text-primary">Released</span>}
                </div>
                <div className="flex gap-2">
                  {isLead && review.status === 'pending' && (
                    <button onClick={handleApproveReview} className="btn-ghost text-xs flex items-center gap-1"><Check size={12} /> Approve</button>
                  )}
                  {isLead && review.status === 'approved' && !review.released_to_member && (
                    <button onClick={handleReleaseReview} className="btn-primary text-xs flex items-center gap-1"><Eye size={12} /> Release to member</button>
                  )}
                </div>
              </div>

              {/* Issue counts */}
              <div className="grid grid-cols-3 divide-x divide-white/[0.06] border-b border-white/[0.06]">
                {[
                  { label: 'Critical', value: review.issue_count_critical, color: 'text-danger' },
                  { label: 'Warnings', value: review.issue_count_warning, color: 'text-amber' },
                  { label: 'Suggestions', value: review.issue_count_suggestion, color: 'text-indigo' },
                ].map(s => (
                  <div key={s.label} className="p-4 text-center">
                    <div className={cn('text-2xl font-bold', s.color)}>{s.value}</div>
                    <div className="text-xs text-text-muted mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Issues list */}
              <div className="p-5 space-y-3">
                {issues.length === 0 ? (
                  <div className="text-center py-6 text-success text-sm flex flex-col items-center gap-2">
                    <Check size={20} />
                    No issues found — clean submission!
                  </div>
                ) : (
                  issues.map((issue: any) => (
                    <motion.div key={issue.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn('rounded-xl border p-4', severityColor[issue.severity])}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm">{severityIcon[issue.severity]}</span>
                            <span className="font-medium text-sm">{issue.issue_title}</span>
                            {issue.file_path && (
                              <span className="font-mono text-xs bg-white/[0.08] px-1.5 py-0.5 rounded">
                                {issue.file_path}{issue.line_number ? `:${issue.line_number}` : ''}
                              </span>
                            )}
                          </div>
                          <p className="text-sm opacity-90 mb-2">{issue.issue_description}</p>
                          {issue.suggested_fix && (
                            <div className="bg-black/20 rounded-lg p-3 font-mono text-xs whitespace-pre-wrap">{issue.suggested_fix}</div>
                          )}
                        </div>
                        {isLead && (
                          <div className="flex gap-1 shrink-0">
                            {issue.mentor_status === 'pending' && (
                              <>
                                <button onClick={() => handleIssueAction(issue.id, 'approved')} title="Approve" className="p-1.5 rounded-lg hover:bg-success/20 text-success transition-colors"><Check size={13} /></button>
                                <button onClick={() => handleIssueAction(issue.id, 'dismissed')} title="Dismiss" className="p-1.5 rounded-lg hover:bg-white/10 text-text-muted transition-colors"><X size={13} /></button>
                              </>
                            )}
                            {issue.mentor_status !== 'pending' && (
                              <span className={cn('text-xs badge', issue.mentor_status === 'approved' ? 'bg-success/20 text-success' : 'bg-text-muted/20 text-text-muted')}>
                                {issue.mentor_status}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
              <div className="px-5 pb-4 text-xs text-text-muted font-mono">Model: {review.ai_model} · Triggered by: {review.triggered_by} · {timeAgo(review.created_at)}</div>
            </motion.div>
          ) : (
            <div className="glass-card p-6 text-center text-text-muted">
              <Bot size={24} className="mx-auto mb-2 opacity-30" />
              <div className="text-sm">No AI review yet. Move the task to Done or open a GitHub PR to trigger one.</div>
            </div>
          )}

          {/* Comments */}
          <div className="glass-card p-5">
            <h3 className="text-xs text-text-muted uppercase tracking-widest mb-4">Comments</h3>
            <div className="space-y-3 mb-4">
              {task.task_comments?.length === 0 && <div className="text-text-muted text-sm">No comments yet.</div>}
              {task.task_comments?.map((c: any) => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs text-primary font-medium shrink-0">
                    {c.profiles?.full_name?.[0] || c.profiles?.email?.[0] || '?'}
                  </div>
                  <div>
                    <div className="text-xs text-text-muted mb-1">{c.profiles?.full_name || 'User'} · {timeAgo(c.created_at)}</div>
                    <p className="text-sm text-text-secondary">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleComment} className="flex gap-2">
              <input value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a comment…" className="input-field flex-1 text-sm" />
              <button type="submit" disabled={posting || !comment.trim()} className="btn-primary px-3"><Send size={14} /></button>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <div>
              <div className="text-xs text-text-muted mb-1">Assignee</div>
              {task.assignee ? (
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs text-primary">{task.assignee.full_name?.[0] || '?'}</div>
                  <span className="text-sm">{task.assignee.full_name || task.assignee.email}</span>
                </div>
              ) : <span className="text-sm text-text-muted">Unassigned</span>}
            </div>
            {task.github_pr_url && (
              <div>
                <div className="text-xs text-text-muted mb-1">Pull Request</div>
                <a href={task.github_pr_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-indigo hover:underline">
                  <GitPullRequest size={12} /> #{task.github_pr_number}
                </a>
              </div>
            )}
            <div>
              <div className="text-xs text-text-muted mb-1">Created</div>
              <div className="text-sm text-text-secondary">{formatDate(task.created_at)}</div>
            </div>
            {task.completed_at && (
              <div>
                <div className="text-xs text-text-muted mb-1">Completed</div>
                <div className="text-sm text-success">{formatDate(task.completed_at)}</div>
              </div>
            )}
          </div>
          {task.task_attachments?.length > 0 && (
            <div className="glass-card p-5">
              <div className="text-xs text-text-muted uppercase tracking-widest mb-3">Attachments</div>
              {task.task_attachments.map((a: any) => (
                <a key={a.id} href={a.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-text-secondary hover:text-primary py-1">
                  📎 {a.file_name}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
