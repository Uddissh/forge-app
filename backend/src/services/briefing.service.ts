import { supabase } from '../lib/supabase';
import { aiService } from './ai.service';
import { emailService } from './email.service';

class BriefingService {
  async generateForOrg(orgId: string): Promise<void> {
    console.log(`[Briefing] Generating for org ${orgId}`);

    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Fetch org info
    const { data: org } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .single();

    if (!org) return;

    // Fetch overdue tasks
    const { data: overdueTasks } = await supabase
      .from('tasks')
      .select('id, title, due_date, project_id, projects(name, teams(name))')
      .eq('org_id', orgId)
      .not('status', 'eq', 'done')
      .lt('due_date', now.toISOString().split('T')[0])
      .not('due_date', 'is', null);

    // Fetch inactive members
    const { data: inactiveMembers } = await supabase
      .from('org_members')
      .select('id, user_id, last_active_at, profiles(full_name, email), team_members(team_id, teams(name))')
      .eq('org_id', orgId)
      .lt('last_active_at', threeDaysAgo.toISOString());

    // Fetch pending AI reviews
    const { data: pendingReviews } = await supabase
      .from('ai_reviews')
      .select('id, task_id, created_at, tasks(title, projects(name))')
      .eq('org_id', orgId)
      .eq('status', 'pending');

    // Fetch at-risk projects (no activity in 7 days)
    const { data: atRiskProjects } = await supabase
      .from('projects')
      .select('id, name, last_activity_at, teams(name)')
      .eq('org_id', orgId)
      .eq('status', 'active')
      .lt('last_activity_at', sevenDaysAgo.toISOString());

    const overdueFormatted = (overdueTasks || []).map((t: any) => ({
      title: t.title,
      project: t.projects?.name || 'Unknown',
      team: t.projects?.teams?.name || 'Unknown',
      daysOverdue: Math.floor(
        (now.getTime() - new Date(t.due_date).getTime()) / (1000 * 60 * 60 * 24)
      ),
    }));

    const inactiveFormatted = (inactiveMembers || []).map((m: any) => ({
      name: m.profiles?.full_name || m.profiles?.email || 'Unknown',
      team: m.team_members?.[0]?.teams?.name || 'Unknown',
      daysInactive: Math.floor(
        (now.getTime() - new Date(m.last_active_at).getTime()) / (1000 * 60 * 60 * 24)
      ),
    }));

    const pendingFormatted = (pendingReviews || []).map((r: any) => ({
      taskTitle: r.tasks?.title || 'Unknown',
      project: r.tasks?.projects?.name || 'Unknown',
      hoursPending: Math.floor(
        (now.getTime() - new Date(r.created_at).getTime()) / (1000 * 60 * 60)
      ),
    }));

    const atRiskFormatted = (atRiskProjects || []).map((p: any) => ({
      name: p.name,
      team: p.teams?.name || 'Unknown',
      reason: `No activity for ${Math.floor((now.getTime() - new Date(p.last_activity_at).getTime()) / (1000 * 60 * 60 * 24))} days`,
    }));

    // Generate AI summary
    let title = `Daily Briefing — ${now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    let summary = 'Your org is on track. No critical issues today.';

    try {
      const aiResult = await aiService.generateBriefing({
        orgName: org.name,
        overdueTasks: overdueFormatted,
        inactiveMembers: inactiveFormatted,
        pendingReviews: pendingFormatted,
        atRiskProjects: atRiskFormatted,
      });
      title = aiResult.title;
      summary = aiResult.summary;
    } catch (err) {
      console.error('[Briefing] AI generation failed, using fallback:', err);
    }

    // Save briefing
    const { data: briefing } = await supabase
      .from('briefings')
      .insert({
        org_id: orgId,
        title,
        summary,
        overdue_tasks_count: overdueFormatted.length,
        inactive_members_count: inactiveFormatted.length,
        pending_reviews_count: pendingFormatted.length,
        at_risk_projects_count: atRiskFormatted.length,
        raw_data: {
          overdue_tasks: overdueFormatted,
          inactive_members: inactiveFormatted,
          pending_reviews: pendingFormatted,
          at_risk_projects: atRiskFormatted,
        },
      })
      .select()
      .single();

    // Log to activity feed
    await supabase.from('activity_feed').insert({
      org_id: orgId,
      action: 'briefing_generated',
      metadata: { briefing_id: briefing?.id, title },
    });

    // Send email if enabled
    if (org.briefing_email_enabled && briefing) {
      await this.sendBriefingEmails(orgId, org.name, {
        briefingId: briefing.id,
        title,
        summary,
        overdueTasks: overdueFormatted,
        inactiveMembers: inactiveFormatted,
        pendingReviews: pendingFormatted.length,
        atRiskProjects: atRiskFormatted.length,
      });

      await supabase
        .from('briefings')
        .update({ email_sent: true, email_sent_at: now.toISOString() })
        .eq('id', briefing.id);
    }

    console.log(`[Briefing] Generated for org ${orgId}: ${title}`);
  }

  private async sendBriefingEmails(
    orgId: string,
    orgName: string,
    data: {
      briefingId: string;
      title: string;
      summary: string;
      overdueTasks: any[];
      inactiveMembers: any[];
      pendingReviews: number;
      atRiskProjects: number;
    }
  ) {
    // Get all admin and team lead emails
    const { data: leads } = await supabase
      .from('org_members')
      .select('profiles(email)')
      .eq('org_id', orgId)
      .in('role', ['org_admin', 'team_lead']);

    const emails = (leads || [])
      .map((m: any) => m.profiles?.email)
      .filter(Boolean) as string[];

    if (emails.length === 0) return;

    await emailService.sendDailyBriefing({
      to: emails,
      orgName,
      briefingTitle: data.title,
      summary: data.summary,
      overdueTasks: data.overdueTasks,
      inactiveMembers: data.inactiveMembers,
      pendingReviews: data.pendingReviews,
      atRiskProjects: data.atRiskProjects,
      briefingId: data.briefingId,
    });
  }

  // ============================================================
  // ALERT CHECKS (run every 30 mins)
  // ============================================================

  async checkAndFireAlerts(): Promise<void> {
    const { data: orgs } = await supabase.from('organizations').select('id');
    if (!orgs) return;

    for (const org of orgs) {
      await this.checkAlertsForOrg(org.id);
    }
  }

  private async checkAlertsForOrg(orgId: string): Promise<void> {
    const now = new Date();
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

    // Check overdue tasks
    const { data: overdueTasks } = await supabase
      .from('tasks')
      .select('id, title, assignee_id, project_id')
      .eq('org_id', orgId)
      .not('status', 'eq', 'done')
      .lt('due_date', twoDaysAgo.toISOString().split('T')[0])
      .not('due_date', 'is', null);

    for (const task of (overdueTasks || [])) {
      // Check if alert already exists
      const { data: existing } = await supabase
        .from('alerts')
        .select('id')
        .eq('org_id', orgId)
        .eq('type', 'task_overdue')
        .eq('entity_id', task.id)
        .gte('created_at', twoDaysAgo.toISOString())
        .single();

      if (!existing) {
        await supabase.from('alerts').insert({
          org_id: orgId,
          type: 'task_overdue',
          severity: 'critical',
          title: 'Task Overdue',
          description: `"${task.title}" is more than 2 days overdue and has not been completed.`,
          entity_type: 'task',
          entity_id: task.id,
          target_user_id: task.assignee_id,
        });
      }
    }

    // Check inactive members
    const { data: inactiveMembers } = await supabase
      .from('org_members')
      .select('user_id, profiles(full_name, email)')
      .eq('org_id', orgId)
      .lt('last_active_at', threeDaysAgo.toISOString());

    for (const member of (inactiveMembers || [])) {
      const { data: existing } = await supabase
        .from('alerts')
        .select('id')
        .eq('org_id', orgId)
        .eq('type', 'member_inactive')
        .eq('entity_id', member.user_id)
        .gte('created_at', threeDaysAgo.toISOString())
        .single();

      if (!existing) {
        await supabase.from('alerts').insert({
          org_id: orgId,
          type: 'member_inactive',
          severity: 'warning',
          title: 'Member Inactive',
          description: `Member has been inactive for 3+ days.`,
          entity_type: 'member',
          entity_id: member.user_id,
        });
      }
    }

    // Check long-pending reviews
    const { data: pendingReviews } = await supabase
      .from('ai_reviews')
      .select('id, task_id, tasks(title, assignee_id)')
      .eq('org_id', orgId)
      .eq('status', 'pending')
      .lt('created_at', fortyEightHoursAgo.toISOString());

    for (const review of (pendingReviews || [])) {
      const { data: existing } = await supabase
        .from('alerts')
        .select('id')
        .eq('org_id', orgId)
        .eq('type', 'pr_unreviewed')
        .eq('entity_id', review.id)
        .single();

      if (!existing) {
        await supabase.from('alerts').insert({
          org_id: orgId,
          type: 'pr_unreviewed',
          severity: 'warning',
          title: 'Review Awaiting Mentor Approval',
          description: `AI review for "${(review as any).tasks?.title}" has been waiting for mentor approval for 48+ hours.`,
          entity_type: 'review',
          entity_id: review.id,
        });
      }
    }
  }

  async generateForAllOrgs(): Promise<void> {
    const { data: orgs } = await supabase.from('organizations').select('id');
    if (!orgs) return;
    for (const org of orgs) {
      try {
        await this.generateForOrg(org.id);
      } catch (err) {
        console.error(`[Briefing] Failed for org ${org.id}:`, err);
      }
    }
  }
}

export const briefingService = new BriefingService();
