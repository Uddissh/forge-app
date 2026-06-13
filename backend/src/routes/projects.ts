import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { githubService } from '../services/github.service';
const router = Router();

router.get('/', async (req: AuthRequest, res) => {
  const { team_id, org_id } = req.query;
  let query = supabase.from('projects').select('*');
  if (team_id) query = query.eq('team_id', team_id as string);
  if (org_id) query = query.eq('org_id', org_id as string);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.post('/', async (req: AuthRequest, res) => {
  const { team_id, org_id, name, description, color, github_repo_url, currency } = req.body;
  if (!team_id || !org_id || !name) throw new AppError('team_id, org_id, and name required');

  let repoOwner: string | undefined, repoName: string | undefined;
  if (github_repo_url) {
    const parsed = githubService.parseRepoUrl(github_repo_url);
    if (!parsed) throw new AppError('Invalid GitHub repo URL');
    repoOwner = parsed.owner;
    repoName = parsed.repo;
  }

  const { data, error } = await supabase.from('projects').insert({
    team_id, org_id, name, description, color: color || '#4F46E5', github_repo_url, github_repo_owner: repoOwner, github_repo_name: repoName, currency: currency || 'INR', created_by: req.userId!,
  }).select().single();
  if (error) throw new AppError(error.message);
  await supabase.from('activity_feed').insert({ org_id, team_id, actor_id: req.userId!, action: 'project_created', metadata: { project_name: name, project_id: data.id } });
  res.status(201).json(data);
});

router.get('/:id', async (req: AuthRequest, res) => {
  const { data, error } = await supabase.from('projects').select('*, teams(name, org_id)').eq('id', req.params.id).single();
  if (error) throw new AppError(error.message, 404);
  res.json(data);
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const { name, description, color, github_repo_url, currency, status } = req.body;
  let repoOwner: string | undefined, repoName: string | undefined;
  if (github_repo_url) {
    const parsed = githubService.parseRepoUrl(github_repo_url);
    if (parsed) { repoOwner = parsed.owner; repoName = parsed.repo; }
  }
  const { data, error } = await supabase.from('projects').update({ name, description, color, github_repo_url, github_repo_owner: repoOwner, github_repo_name: repoName, currency, status }).eq('id', req.params.id).select().single();
  if (error) throw new AppError(error.message);
  res.json(data);
});

router.delete('/:id', async (req: AuthRequest, res) => {
  await supabase.from('projects').delete().eq('id', req.params.id);
  res.json({ message: 'Project deleted' });
});

router.post('/:id/sync-github', async (req: AuthRequest, res) => {
  const { data: project } = await supabase.from('projects').select('*').eq('id', req.params.id).single();
  if (!project || !(project as any).github_repo_owner) throw new AppError('No GitHub repo linked');
  const p = project as any;
  const commits = await githubService.getCommits(p.github_repo_owner, p.github_repo_name);
  const releases = await githubService.getReleases(p.github_repo_owner, p.github_repo_name);

  const versions: any[] = commits.map((c: any) => ({
    project_id: req.params.id, org_id: p.org_id,
    commit_sha: c.sha, commit_message: c.commit.message.split('\n')[0],
    author_name: c.commit.author.name, author_avatar: c.author?.avatar_url || null,
    branch: 'main', github_url: c.html_url, committed_at: c.commit.author.date,
  }));

  for (const r of releases) {
    const match = versions.find((v: any) => v.commit_sha === r.tag_name || v.commit_message.includes(r.tag_name));
    if (match) { match.is_release = true; match.release_tag = r.tag_name; match.release_name = r.name; }
  }

  await supabase.from('code_versions').upsert(versions, { onConflict: 'commit_sha,project_id' });
  res.json({ synced: versions.length });
});

export default router;
