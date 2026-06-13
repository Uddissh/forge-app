import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
const router = Router();

router.get('/', async (req: AuthRequest, res) => {
  const { project_id, task_id, status } = req.query;
  let query = supabase.from('ai_reviews').select('*, ai_review_issues(*), tasks(title,status)');
  if (project_id) query = query.eq('project_id', project_id as string);
  if (task_id) query = query.eq('task_id', task_id as string);
  if (status) query = query.eq('status', status as string);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.get('/:id', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('ai_reviews').select('*, ai_review_issues(*), tasks(title, description, assignee_id, profiles:assignee_id(full_name,avatar_url))').eq('id', req.params.id).single();
  if (error) throw new AppError(error.message, 404);
  res.json(data);
});

router.patch('/:id/approve', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('ai_reviews').update({ status: 'approved', reviewed_by: req.userId!, reviewed_at: new Date().toISOString() }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.patch('/:id/release', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('ai_reviews').update({ released_to_member: true, released_at: new Date().toISOString() }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.patch('/:id/issues/:issueId', async (req: AuthRequest, res) => {
  const { mentor_status, mentor_note } = req.body;
  const { data, error } = await supabase.from('ai_review_issues').update({ mentor_status, mentor_note }).eq('id', req.params.issueId).eq('review_id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

export default router;
