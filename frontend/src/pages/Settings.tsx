import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, GitBranch, Users, Bell, Cpu, Mail } from 'lucide-react';
import api from '@/lib/api';
import { useAppStore } from '@/store/appStore';

export default function Settings() {
  const { orgId, orgName } = useAppStore();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState('');

  const { data: member } = useQuery({ queryKey: ['org-me'], queryFn: () => api.get('/organizations/me').then(r => r.data) });
  const org = member?.organizations;

  const [form, setForm] = useState({ github_pat: '', briefing_timezone: 'Asia/Kolkata', briefing_email_enabled: true });

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch(`/organizations/${orgId}`, { github_pat_encrypted: form.github_pat, briefing_timezone: form.briefing_timezone, briefing_email_enabled: form.briefing_email_enabled });
      qc.invalidateQueries({ queryKey: ['org-me'] });
    } finally { setSaving(false); }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviting(true);
    try {
      await api.post(`/organizations/${orgId}/invite`, { email: inviteEmail, role: inviteRole });
      setInviteSuccess(`Invite sent to ${inviteEmail}`);
      setInviteEmail('');
      setTimeout(() => setInviteSuccess(''), 3000);
    } catch (err) { console.error(err); }
    finally { setInviting(false); }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      <div><h1 className="text-2xl font-bold">Settings</h1><p className="text-text-muted text-sm mt-1">{orgName}</p></div>

      <div className="glass-card p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><GitBranch size={16} className="text-indigo" /> GitHub Integration</h2>
        <p className="text-text-muted text-sm">Your GitHub PAT is used to fetch commits, PRs, and releases. Requires <code className="font-mono text-xs bg-white/[0.06] px-1.5 py-0.5 rounded">repo</code> and <code className="font-mono text-xs bg-white/[0.06] px-1.5 py-0.5 rounded">read:user</code> scopes.</p>
        <div>
          <label className="text-xs text-text-muted block mb-1.5">GitHub Personal Access Token</label>
          <input type="password" value={form.github_pat} onChange={e => setForm({...form, github_pat: e.target.value})} placeholder="ghp_••••••••" className="input-field font-mono text-sm" />
        </div>
        <p className="text-xs text-text-muted">Also add <code className="font-mono bg-white/[0.06] px-1 rounded">https://your-domain.com/api/webhooks/github</code> as a webhook in each GitHub repo you want to link to a project.</p>
      </div>

      <div className="glass-card p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Bell size={16} className="text-amber" /> Briefing Settings</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-text-muted block mb-1.5">Timezone</label>
            <select value={form.briefing_timezone} onChange={e => setForm({...form, briefing_timezone: e.target.value})} className="input-field">
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="Australia/Sydney">Australia/Sydney (AEST)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.briefing_email_enabled} onChange={e => setForm({...form, briefing_email_enabled: e.target.checked})} className="w-4 h-4 accent-primary" />
              <span className="text-sm">Send daily briefing emails</span>
            </label>
          </div>
        </div>
      </div>

      <div className="glass-card p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Cpu size={16} className="text-primary" /> AI Configuration</h2>
        <div className="bg-white/[0.03] rounded-lg p-4 font-mono text-xs text-text-muted space-y-1">
          <div>AI_PROVIDER=<span className="text-primary">tokenrouter</span></div>
          <div>TOKENROUTER_MODEL=<span className="text-primary">minimax/minimax-m1</span></div>
        </div>
        <p className="text-xs text-text-muted">To change the AI provider or model, update your <code className="font-mono bg-white/[0.06] px-1 rounded">.env</code> file on the server and restart FORGE.</p>
      </div>

      <div className="glass-card p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Users size={16} className="text-success" /> Invite Members</h2>
        {inviteSuccess && <div className="bg-success/10 border border-success/20 text-success text-sm px-4 py-2 rounded-lg">{inviteSuccess}</div>}
        <form onSubmit={handleInvite} className="flex gap-3">
          <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="teammate@example.com" className="input-field flex-1" required />
          <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="input-field w-36">
            <option value="member">Member</option>
            <option value="team_lead">Team Lead</option>
            <option value="org_admin">Org Admin</option>
          </select>
          <button type="submit" disabled={inviting} className="btn-primary text-sm">{inviting ? 'Sending…' : 'Send invite'}</button>
        </form>
      </div>

      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save changes'}</button>
      </div>
    </div>
  );
}
