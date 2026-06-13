import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { aiService } from '../services/ai.service';
const router = Router();

router.get('/', async (req: AuthRequest, res) => {
  const { project_id } = req.query;
  if (!project_id) throw new AppError('project_id required');
  const { data, error } = await supabase.from('tasks').select('*, assignee:profiles!tasks_assignee_id_fkey(id,full_name,avatar_url,email), ai_reviews(id,status,issue_count_critical,issue_count_warning,issue_count_suggestion,released_to_member)').eq('project_id', project_id as string).order('position', { ascending: true });
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.post('/', async (req: AuthRequest, res) => {
  const { project_id, org_id, title, description, status, priority, assignee_id, due_date, labels } = req.body;
  if (!project_id || !org_id || !title) throw new AppError('project_id, org_id, title required');
  const { data: lastTask } = await supabase.from('tasks').select('position').eq('project_id', project_id).eq('status', status || 'backlog').order('position', { ascending: false }).limit(1).single();
  const position = ((lastTask as any)?.position || 0) + 1000;
  const { data, error } = await supabase.from('tasks').insert({ project_id, org_id, title, description, status: status || 'backlog', priority: priority || 'medium', assignee_id, due_date, labels: labels || [], created_by: req.userId!, position }).select().single();
  if (error) throw new AppError(error.message);
  const { data: project } = await supabase.from('projects').select('team_id').eq('id', project_id).single();
  await supabase.from('activity_feed').insert({ org_id, team_id: (project as any)?.team_id, project_id, task_id: data.id, actor_id: req.userId!, action: 'task_created', metadata: { task_title: title } });
  res.status(201).json(data);
});

router.get('/:id', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('tasks').select('*, assignee:profiles!tasks_assignee_id_fkey(id,full_name,avatar_url,email), task_attachments(*), task_comments(*, profiles(id,full_name,avatar_url)), ai_reviews(*, ai_review_issues(*))').eq('id', req.params.id).single();
  if (error) throw new AppError(error.message, 404);
  res.json(data);
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const { title, description, status, priority, assignee_id, due_date, labels, github_pr_url, github_pr_number, position } = req.body;
  const { data: oldTask } = await supabase.from('tasks').select('status, org_id, project_id').eq('id', req.params.id).single();
  const updates: any = { title, description, status, priority, assignee_id, due_date, labels, github_pr_url, github_pr_number, position };
  Object.keys(updates).forEach(k => updates[k] === undefined && delete updates[k]);
  if (status === 'done' && (oldTask as any)?.status !== 'done') updates.completed_at = new Date().toISOString();
  const { data, error } = await supabase.from('tasks').update(updates).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);

  if (status === 'done' && (oldTask as any)?.status !== 'done') {
    const { data: project } = await supabase.from('projects').select('team_id').eq('id', (oldTask as any)?.project_id).single();
    await supabase.from('activity_feed').insert({ org_id: (oldTask as any)?.org_id, team_id: (project as any)?.team_id, project_id: (oldTask as any)?.project_id, task_id: req.params.id, actor_id: req.userId!, action: 'task_completed', metadata: { task_title: data.title } });
    triggerAIReviewForTask(req.params.id, (oldTask as any)?.org_id);
  }
  res.json(data);
});

async function triggerAIReviewForTask(taskId: string, orgId: string) {
  try {
    const { data: task } = await supabase.from('tasks').select('*, task_attachments(*)').eq('id', taskId).single();
    if (!task) return;
    const t = task as any;
    const { data: review } = await supabase.from('ai_reviews').insert({ task_id: taskId, project_id: t.project_id, org_id: orgId, triggered_by: 'task_completion', ai_provider: aiService.getProviderInfo().provider, ai_model: aiService.getProviderInfo().model }).select().single();
    if (!review) return;

    const fileContents = t.task_attachments?.map((a: any) => ({ name: a.file_name, content: `[Attachment: ${a.file_name} — URL: ${a.file_url}]` })) || [];
    const result = await aiService.reviewCode({ taskId, projectId: t.project_id, orgId, triggeredBy: 'task_completion', taskTitle: t.title, taskDescription: t.description, fileContents });

    const criticals = result.issues.filter(i => i.severity === 'critical').length;
    const warnings  = result.issues.filter(i => i.severity === 'warning').length;
    const suggestions = result.issues.filter(i => i.severity === 'suggestion').length;

    await supabase.from('ai_reviews').update({ status: 'pending', raw_response: result.raw, issue_count_critical: criticals, issue_count_warning: warnings, issue_count_suggestion: suggestions }).eq('id', (review as any).id);
    if (result.issues.length > 0) {
      await supabase.from('ai_review_issues').insert(result.issues.map((issue, i) => ({ review_id: (review as any).id, ...issue, order_index: i })));
    }
    await supabase.from('tasks').update({ ai_review_id: (review as any).id }).eq('id', taskId);
    if (criticals > 0) {
      await supabase.from('alerts').insert({ org_id: orgId, type: 'critical_review', severity: 'critical', title: 'Critical Issues Found in Code Review', description: `AI review of "${t.title}" found ${criticals} critical issue${criticals > 1 ? 's' : ''} requiring immediate attention.`, entity_type: 'review', entity_id: (review as any).id });
    }
  } catch (err) {
    console.error('[AI Review] Failed:', err);
  }
}

router.delete('/:id', async (req: AuthRequest, res) => {
  await supabase.from('tasks').delete().eq('id', req.params.id);
  res.json({ message: 'Task deleted' });
});

router.post('/:id/comments', async (req: AuthRequest, res) => {
  const { content } = req.body;
  if (!content) throw new AppError('Content required');
  const { data, error } = await supabase.from('task_comments').insert({ task_id: req.params.id, user_id: req.userId!, content }).select('*, profiles(id,full_name,avatar_url)').single();
  if (error) throw new AppError(error.message);
  res.status(201).json(data);
});

router.patch('/:taskId/positions', async (req: AuthRequest, res) => {
  const { updates } = req.body;
  for (const { id, status, position } of updates) {
    await supabase.from('tasks').update({ status, position }).eq('id', id);
  }
  res.json({ message: 'Positions updated' });
});

export default router;
