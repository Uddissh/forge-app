import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
const router = Router();

router.get('/', async (req: AuthRequest, res) => {
  const { project_id, branch } = req.query;
  if (!project_id) throw new AppError('project_id required');
  let query = supabase.from('code_versions').select('*').eq('project_id', project_id as string);
  if (branch) query = query.eq('branch', branch as string);
  const { data, error } = await query.order('committed_at', { ascending: false }).limit(50);
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.patch('/:id/link-task', async (req: AuthRequest, res) => {
  const { task_id } = req.body;
  const { data, error } = await supabase.from('code_versions').update({ related_task_id: task_id }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

export default router;
