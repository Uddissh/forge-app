import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL = process.env.FROM_EMAIL || 'forge@yourdomain.com';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

class EmailService {
  async sendDailyBriefing(opts: {
    to: string[];
    orgName: string;
    briefingTitle: string;
    summary: string;
    overdueTasks: Array<{ title: string; project: string; daysOverdue: number }>;
    inactiveMembers: Array<{ name: string; team: string; daysInactive: number }>;
    pendingReviews: number;
    atRiskProjects: number;
    briefingId: string;
  }): Promise<void> {
    if (!process.env.RESEND_API_KEY) return;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${opts.briefingTitle}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; background: #0A0A0F; color: #F8F8FF; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; padding: 32px 16px; }
    .header { border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 24px; margin-bottom: 24px; }
    .logo { font-size: 24px; font-weight: 700; color: #7C3AED; letter-spacing: -0.5px; }
    .title { font-size: 18px; font-weight: 600; color: #F8F8FF; margin: 8px 0 4px; }
    .subtitle { font-size: 14px; color: #6B7280; }
    .summary { background: rgba(124,58,237,0.1); border: 1px solid rgba(124,58,237,0.3); border-radius: 8px; padding: 16px; margin: 20px 0; font-size: 15px; line-height: 1.6; color: #F8F8FF; }
    .section { margin: 24px 0; }
    .section-title { font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #6B7280; margin-bottom: 12px; }
    .stat-row { display: flex; gap: 12px; margin: 16px 0; }
    .stat { flex: 1; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 12px 16px; }
    .stat-number { font-size: 24px; font-weight: 700; }
    .stat-label { font-size: 12px; color: #6B7280; margin-top: 4px; }
    .critical { color: #EF4444; }
    .warning { color: #F59E0B; }
    .success { color: #10B981; }
    .item { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 10px 14px; margin: 6px 0; font-size: 14px; }
    .item-meta { color: #6B7280; font-size: 12px; margin-top: 4px; }
    .cta { display: block; background: #7C3AED; color: #fff; text-decoration: none; border-radius: 8px; padding: 14px 28px; text-align: center; font-weight: 600; font-size: 15px; margin: 24px 0; }
    .footer { border-top: 1px solid rgba(255,255,255,0.08); padding-top: 20px; margin-top: 24px; font-size: 12px; color: #6B7280; }
  </style>
</head>
<body>
<div class="container">
  <div class="header">
    <div class="logo">⚙ FORGE</div>
    <div class="title">${opts.briefingTitle}</div>
    <div class="subtitle">${opts.orgName}</div>
  </div>

  <div class="summary">${opts.summary}</div>

  <div class="stat-row">
    <div class="stat">
      <div class="stat-number ${opts.overdueTasks.length > 0 ? 'critical' : 'success'}">${opts.overdueTasks.length}</div>
      <div class="stat-label">Overdue Tasks</div>
    </div>
    <div class="stat">
      <div class="stat-number ${opts.inactiveMembers.length > 0 ? 'warning' : 'success'}">${opts.inactiveMembers.length}</div>
      <div class="stat-label">Inactive Members</div>
    </div>
    <div class="stat">
      <div class="stat-number ${opts.pendingReviews > 0 ? 'warning' : 'success'}">${opts.pendingReviews}</div>
      <div class="stat-label">Pending Reviews</div>
    </div>
    <div class="stat">
      <div class="stat-number ${opts.atRiskProjects > 0 ? 'critical' : 'success'}">${opts.atRiskProjects}</div>
      <div class="stat-label">At-Risk Projects</div>
    </div>
  </div>

  ${opts.overdueTasks.length > 0 ? `
  <div class="section">
    <div class="section-title">🔴 Overdue Tasks</div>
    ${opts.overdueTasks.slice(0, 5).map(t => `
    <div class="item">
      <strong>${t.title}</strong>
      <div class="item-meta">${t.project} · ${t.daysOverdue} day${t.daysOverdue !== 1 ? 's' : ''} overdue</div>
    </div>`).join('')}
    ${opts.overdueTasks.length > 5 ? `<div class="item-meta">+${opts.overdueTasks.length - 5} more overdue tasks</div>` : ''}
  </div>` : ''}

  ${opts.inactiveMembers.length > 0 ? `
  <div class="section">
    <div class="section-title">🟡 Inactive Members</div>
    ${opts.inactiveMembers.slice(0, 5).map(m => `
    <div class="item">
      <strong>${m.name}</strong>
      <div class="item-meta">${m.team} · inactive for ${m.daysInactive} day${m.daysInactive !== 1 ? 's' : ''}</div>
    </div>`).join('')}
  </div>` : ''}

  <a class="cta" href="${APP_URL}/briefings/${opts.briefingId}">View Full Briefing in FORGE →</a>

  <div class="footer">
    You're receiving this because you're an admin or team lead in ${opts.orgName} on FORGE.<br>
    To manage notification settings, visit <a href="${APP_URL}/settings" style="color: #7C3AED;">Settings</a>.
  </div>
</div>
</body>
</html>`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `${opts.briefingTitle} — ${opts.orgName}`,
      html,
    });
  }

  async sendAlert(opts: {
    to: string;
    title: string;
    description: string;
    severity: 'info' | 'warning' | 'critical';
    actionUrl?: string;
  }): Promise<void> {
    if (!process.env.RESEND_API_KEY) return;

    const colorMap = { info: '#4F46E5', warning: '#F59E0B', critical: '#EF4444' };
    const color = colorMap[opts.severity];

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, 'Inter', sans-serif; background: #0A0A0F; color: #F8F8FF; margin: 0; padding: 32px 16px; }
  .card { max-width: 500px; margin: 0 auto; background: rgba(255,255,255,0.04); border: 1px solid ${color}40; border-left: 4px solid ${color}; border-radius: 8px; padding: 24px; }
  .logo { font-size: 18px; font-weight: 700; color: #7C3AED; margin-bottom: 16px; }
  .title { font-size: 16px; font-weight: 600; color: ${color}; }
  .desc { font-size: 14px; color: #9CA3AF; margin-top: 8px; line-height: 1.6; }
  .btn { display: inline-block; background: ${color}; color: #fff; text-decoration: none; border-radius: 6px; padding: 10px 20px; font-size: 14px; font-weight: 600; margin-top: 16px; }
</style></head>
<body>
<div class="card">
  <div class="logo">⚙ FORGE Alert</div>
  <div class="title">${opts.title}</div>
  <div class="desc">${opts.description}</div>
  ${opts.actionUrl ? `<a class="btn" href="${opts.actionUrl}">View in FORGE →</a>` : ''}
</div>
</body>
</html>`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `[FORGE Alert] ${opts.title}`,
      html,
    });
  }

  async sendInvite(opts: {
    to: string;
    orgName: string;
    inviterName: string;
    role: string;
    inviteToken: string;
  }): Promise<void> {
    if (!process.env.RESEND_API_KEY) return;

    const inviteUrl = `${APP_URL}/auth?invite=${opts.inviteToken}`;

    await resend.emails.send({
      from: FROM_EMAIL,
      to: opts.to,
      subject: `You've been invited to join ${opts.orgName} on FORGE`,
      html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, 'Inter', sans-serif; background: #0A0A0F; color: #F8F8FF; margin: 0; padding: 32px 16px; }
  .container { max-width: 500px; margin: 0 auto; }
  .logo { font-size: 24px; font-weight: 700; color: #7C3AED; margin-bottom: 24px; }
  h1 { font-size: 22px; font-weight: 700; }
  p { font-size: 15px; color: #9CA3AF; line-height: 1.6; }
  .btn { display: inline-block; background: #7C3AED; color: #fff; text-decoration: none; border-radius: 8px; padding: 14px 28px; font-size: 15px; font-weight: 600; margin: 20px 0; }
  .note { font-size: 13px; color: #6B7280; }
</style></head>
<body>
<div class="container">
  <div class="logo">⚙ FORGE</div>
  <h1>You're invited to join ${opts.orgName}</h1>
  <p>${opts.inviterName} has invited you to join <strong>${opts.orgName}</strong> on FORGE as a <strong>${opts.role}</strong>.</p>
  <p>FORGE is an AI-powered project management platform for robotics and hardware teams.</p>
  <a class="btn" href="${inviteUrl}">Accept Invitation →</a>
  <p class="note">This invite expires in 7 days. If you didn't expect this, you can safely ignore it.</p>
</div>
</body>
</html>`,
    });
  }
}

export const emailService = new EmailService();
