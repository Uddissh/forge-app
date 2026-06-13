import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { briefingService } from '../services/briefing.service';
const router = Router();

router.get('/', async (req: AuthRequest, res) => {
  const { org_id } = req.query;
  if (!org_id) throw new AppError('org_id required');
  const { data, error } = await supabase.from('briefings').select('*').eq('org_id', org_id as string).order('created_at', { ascending: false }).limit(30);
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.get('/:id', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('briefings').select('*').eq('id', req.params.id).single();
  if (error) throw new AppError(error.message, 404);
  res.json(data);
});

router.post('/generate', async (req: AuthRequest, res) => {
  const { org_id } = req.body;
  if (!org_id) throw new AppError('org_id required');
  await briefingService.generateForOrg(org_id);
  res.json({ message: 'Briefing generated' });
});

router.get('/alerts/:org_id', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('alerts').select('*').eq('org_id', req.params.org_id).order('created_at', { ascending: false }).limit(50);
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.patch('/alerts/:id/read', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('alerts').update({ read: true, read_at: new Date().toISOString() }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

export default router;
