import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { emailService } from '../services/email.service';
const router = Router();

router.get('/me', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('org_members').select('*, organizations(*)').eq('user_id', req.userId!).single();
  if (error || !data) return res.status(404).json({ error: 'Not a member of any org' });
  res.json(data);
});

router.post('/', async (req: AuthRequest, res) => {
  const { name, description } = req.body;
  if (!name) throw new AppError('Name is required');
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const { data: org, error } = await supabase.from('organizations').insert({ name, slug, description }).select().single();
  if (error) throw new AppError(error.message);
  await supabase.from('org_members').insert({ org_id: org.id, user_id: req.userId!, role: 'org_admin' });
  await supabase.from('activity_feed').insert({ org_id: org.id, actor_id: req.userId!, action: 'org_created', metadata: { org_name: name } });
  res.status(201).json(org);
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const { name, description, briefing_email_enabled, briefing_timezone, github_pat_encrypted } = req.body;
  const { data, error } = await supabase.from('organizations').update({ name, description, briefing_email_enabled, briefing_timezone, github_pat_encrypted }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.get('/:id/members', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('org_members').select('*, profiles(*)').eq('org_id', req.params.id).order('joined_at', { ascending: true });
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.post('/:id/invite', async (req: AuthRequest, res) => {
  const { email, role = 'member' } = req.body;
  if (!email) throw new AppError('Email is required');
  const [{ data: inviter }, { data: org }] = await Promise.all([
    supabase.from('profiles').select('full_name, email').eq('id', req.userId!).single(),
    supabase.from('organizations').select('name').eq('id', req.params.id).single(),
  ]);
  const { data: invite, error } = await supabase.from('org_invites').insert({ org_id: req.params.id, email, role, invited_by: req.userId! }).select().single();
  if (error) throw new AppError(error.message);
  await emailService.sendInvite({ to: email, orgName: (org as any)?.name || 'FORGE Org', inviterName: (inviter as any)?.full_name || (inviter as any)?.email || 'A team admin', role, inviteToken: invite.token });
  res.status(201).json({ message: 'Invite sent', invite });
});

router.post('/accept-invite', async (req: AuthRequest, res) => {
  const { token } = req.body;
  if (!token) throw new AppError('Token is required');
  const { data: invite, error } = await supabase.from('org_invites').select('*').eq('token', token).is('accepted_at', null).gt('expires_at', new Date().toISOString()).single();
  if (error || !invite) throw new AppError('Invalid or expired invite');
  const { data: profile } = await supabase.from('profiles').select('email').eq('id', req.userId!).single();
  if ((profile as any)?.email !== invite.email) throw new AppError('This invite is for a different email address');
  await supabase.from('org_members').upsert({ org_id: invite.org_id, user_id: req.userId!, role: invite.role });
  await supabase.from('org_invites').update({ accepted_at: new Date().toISOString() }).eq('id', invite.id);
  res.json({ message: 'Joined org', org_id: invite.org_id });
});

router.patch('/:id/members/:userId', async (req: AuthRequest, res) => {
  const { role } = req.body;
  const { data, error } = await supabase.from('org_members').update({ role }).eq('org_id', req.params.id).eq('user_id', req.params.userId).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.delete('/:id/members/:userId', async (req: AuthRequest, res) => {
  await supabase.from('org_members').delete().eq('org_id', req.params.id).eq('user_id', req.params.userId);
  res.json({ message: 'Member removed' });
});

export default router;
