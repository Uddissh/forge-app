import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
const router = Router();

router.get('/', async (req: AuthRequest, res) => {
  const { org_id } = req.query;
  if (!org_id) throw new AppError('org_id required');
  const { data, error } = await supabase.from('teams').select('*, team_members(count)').eq('org_id', org_id as string).order('created_at', { ascending: true });
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.post('/', async (req: AuthRequest, res) => {
  const { org_id, name, description, color } = req.body;
  if (!org_id || !name) throw new AppError('org_id and name required');
  const { data, error } = await supabase.from('teams').insert({ org_id, name, description, color: color || '#7C3AED', created_by: req.userId! }).select().single();
  if (error) throw new AppError(error.message);
  await supabase.from('team_members').insert({ team_id: data.id, user_id: req.userId!, role: 'team_lead' });
  await supabase.from('activity_feed').insert({ org_id, actor_id: req.userId!, action: 'team_created', metadata: { team_name: name, team_id: data.id } });
  res.status(201).json(data);
});

router.get('/:id', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('teams').select('*, team_members(*, profiles(*))').eq('id', req.params.id).single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const { name, description, color } = req.body;
  const { data, error } = await supabase.from('teams').update({ name, description, color }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.delete('/:id', async (req: AuthRequest, res) => {
  await supabase.from('teams').delete().eq('id', req.params.id);
  res.json({ message: 'Team deleted' });
});

router.post('/:id/members', async (req: AuthRequest, res) => {
  const { user_id, role = 'member' } = req.body;
  if (!user_id) throw new AppError('user_id required');
  const { data, error } = await supabase.from('team_members').upsert({ team_id: req.params.id, user_id, role }).select().single();
  if (error) throw new AppError(error.message);
  res.status(201).json(data);
});

router.delete('/:id/members/:userId', async (req: AuthRequest, res) => {
  await supabase.from('team_members').delete().eq('team_id', req.params.id).eq('user_id', req.params.userId);
  res.json({ message: 'Member removed from team' });
});

export default router;
