import { Router } from 'express';
import { supabase } from '../lib/supabase';
import { githubService } from '../services/github.service';
import { aiService } from '../services/ai.service';
const router = Router();

router.post('/github', async (req, res) => {
  const signature = req.headers['x-hub-signature-256'] as string;
  const event = req.headers['x-github-event'] as string;
  const payload = req.body.toString();

  let body: any;
  try { body = JSON.parse(payload); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }

  const repoOwner = body.repository?.owner?.login;
  const repoName  = body.repository?.name;
  if (!repoOwner || !repoName) return res.status(200).json({ message: 'Ignored' });

  const { data: project } = await supabase.from('projects').select('id, org_id, github_webhook_secret').eq('github_repo_owner', repoOwner).eq('github_repo_name', repoName).single();
  if (!project) return res.status(200).json({ message: 'No matching project' });

  const p = project as any;
  if (p.github_webhook_secret && signature) {
    const valid = githubService.verifyWebhookSignature(payload, signature, p.github_webhook_secret);
    if (!valid) return res.status(401).json({ error: 'Invalid signature' });
  }

  if (event === 'pull_request' && (body.action === 'opened' || body.action === 'synchronize')) {
    const pr = body.pull_request;
    const { data: task } = await supabase.from('tasks').select('id, title, description, org_id').eq('github_pr_number', pr.number).eq('project_id', p.id).single();
    if (task) {
      const t = task as any;
      const { data: review } = await supabase.from('ai_reviews').insert({
        task_id: t.id, project_id: p.id, org_id: t.org_id, triggered_by: 'github_pr',
        pr_number: pr.number, pr_url: pr.html_url,
        ai_provider: aiService.getProviderInfo().provider, ai_model: aiService.getProviderInfo().model,
      }).select().single();
      if (review) {
        setTimeout(async () => {
          try {
            const fileContents = await githubService.getPRFileContents(repoOwner, repoName, pr.number);
            const result = await aiService.reviewCode({ taskId: t.id, projectId: p.id, orgId: t.org_id, triggeredBy: 'github_pr', taskTitle: t.title, taskDescription: t.description, prNumber: pr.number, prUrl: pr.html_url, fileContents });
            const criticals = result.issues.filter((i: any) => i.severity === 'critical').length;
            await supabase.from('ai_reviews').update({ status: 'pending', raw_response: result.raw, issue_count_critical: criticals, issue_count_warning: result.issues.filter((i: any) => i.severity === 'warning').length, issue_count_suggestion: result.issues.filter((i: any) => i.severity === 'suggestion').length }).eq('id', (review as any).id);
            if (result.issues.length > 0) await supabase.from('ai_review_issues').insert(result.issues.map((issue: any, i: number) => ({ review_id: (review as any).id, ...issue, order_index: i })));
          } catch (err) { console.error('[Webhook AI Review] Failed:', err); }
        }, 0);
      }
    }
  }

  if (event === 'push' && body.commits?.length > 0) {
    const versions = body.commits.map((c: any) => ({
      project_id: p.id, org_id: p.org_id,
      commit_sha: c.id, commit_message: c.message.split('\n')[0],
      author_name: c.author.name, branch: body.ref?.replace('refs/heads/', '') || 'main',
      github_url: c.url, committed_at: c.timestamp,
    }));
    await supabase.from('code_versions').upsert(versions, { onConflict: 'commit_sha,project_id' });
  }

  res.json({ message: 'Processed' });
});

export default router;
