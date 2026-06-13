import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, Users, Zap, ArrowRight, Plus } from 'lucide-react';
import api from '@/lib/api';
import { useAppStore } from '@/store/appStore';
import { timeAgo, formatDateTime, cn } from '@/lib/utils';

const stagger = { animate: { transition: { staggerChildren: 0.08 } } };
const fadeUp = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };

export default function Dashboard() {
  const { orgId, orgName, setOrg, setUserRole } = useAppStore();
  const navigate = useNavigate();

  const { data: member, isLoading: memberLoading } = useQuery({
    queryKey: ['org-me'],
    queryFn: () => api.get('/organizations/me').then(r => r.data),
  });

  useEffect(() => {
    if (member?.organizations) {
      setOrg(member.organizations.id, member.organizations.name);
      setUserRole(member.role);
    } else if (!memberLoading && !member) {
      navigate('/onboard');
    }
  }, [member, memberLoading]);

  const effectiveOrgId = orgId || member?.organizations?.id;

  const { data: briefings } = useQuery({
    queryKey: ['briefings', effectiveOrgId],
    queryFn: () => api.get(`/briefings?org_id=${effectiveOrgId}`).then(r => r.data),
    enabled: !!effectiveOrgId,
  });

  const { data: alerts } = useQuery({
    queryKey: ['alerts', effectiveOrgId],
    queryFn: () => api.get(`/briefings/alerts/${effectiveOrgId}`).then(r => r.data),
    enabled: !!effectiveOrgId,
    refetchInterval: 30_000,
  });

  const { data: teams } = useQuery({
    queryKey: ['teams', effectiveOrgId],
    queryFn: () => api.get(`/teams?org_id=${effectiveOrgId}`).then(r => r.data),
    enabled: !!effectiveOrgId,
  });

  const latestBriefing = briefings?.[0];
  const unreadAlerts = (alerts || []).filter((a: any) => !a.read);
  const criticalAlerts = unreadAlerts.filter((a: any) => a.severity === 'critical');

  if (memberLoading) return <div className="flex items-center justify-center h-full"><div className="text-text-muted">Loading…</div></div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <motion.div variants={stagger} initial="initial" animate="animate" className="mb-8">
        <motion.div variants={fadeUp} className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-text-muted text-sm mt-1">{orgName || 'Your organisation'}</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => api.post('/briefings/generate', { org_id: effectiveOrgId })} className="btn-ghost text-sm flex items-center gap-2">
              <Zap size={14} /> Generate briefing
            </button>
          </div>
        </motion.div>
      </motion.div>

      {/* Critical alerts banner */}
      {criticalAlerts.length > 0 && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="bg-danger/10 border border-danger/20 rounded-xl p-4 mb-6 flex items-center gap-3">
          <AlertTriangle size={18} className="text-danger shrink-0" />
          <div>
            <div className="font-medium text-danger text-sm">{criticalAlerts.length} critical alert{criticalAlerts.length > 1 ? 's' : ''} require attention</div>
            <div className="text-xs text-text-muted mt-0.5">{criticalAlerts[0]?.title}</div>
          </div>
          <button onClick={() => navigate('/briefings')} className="ml-auto text-danger text-sm flex items-center gap-1 hover:underline">
            View all <ArrowRight size={12} />
          </button>
        </motion.div>
      )}

      <motion.div variants={stagger} initial="initial" animate="animate" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Latest briefing */}
        <motion.div variants={fadeUp} className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2"><Zap size={16} className="text-primary" /> Latest Briefing</h2>
            <button onClick={() => navigate('/briefings')} className="text-xs text-text-muted hover:text-primary flex items-center gap-1">
              All briefings <ArrowRight size={10} />
            </button>
          </div>
          {latestBriefing ? (
            <div>
              <div className="text-sm font-medium text-text-secondary mb-2">{latestBriefing.title}</div>
              <p className="text-text-secondary text-sm leading-relaxed mb-4">{latestBriefing.summary}</p>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: 'Overdue Tasks', value: latestBriefing.overdue_tasks_count, color: latestBriefing.overdue_tasks_count > 0 ? 'text-danger' : 'text-success' },
                  { label: 'Inactive Members', value: latestBriefing.inactive_members_count, color: latestBriefing.inactive_members_count > 0 ? 'text-amber' : 'text-success' },
                  { label: 'Pending Reviews', value: latestBriefing.pending_reviews_count, color: latestBriefing.pending_reviews_count > 0 ? 'text-amber' : 'text-success' },
                  { label: 'At-Risk Projects', value: latestBriefing.at_risk_projects_count, color: latestBriefing.at_risk_projects_count > 0 ? 'text-danger' : 'text-success' },
                ].map(stat => (
                  <div key={stat.label} className="bg-white/[0.03] rounded-lg p-3">
                    <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                    <div className="text-xs text-text-muted mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>
              <div className="text-xs text-text-muted mt-4">{formatDateTime(latestBriefing.created_at)}</div>
            </div>
          ) : (
            <div className="text-center py-10 text-text-muted">
              <Zap size={28} className="mx-auto mb-2 opacity-30" />
              <div className="text-sm">No briefings yet.</div>
              <button onClick={() => api.post('/briefings/generate', { org_id: effectiveOrgId })} className="btn-primary mt-4 text-sm">Generate first briefing</button>
            </div>
          )}
        </motion.div>

        {/* Alerts */}
        <motion.div variants={fadeUp} className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber" /> Alerts
              {unreadAlerts.length > 0 && <span className="badge bg-danger/20 text-danger">{unreadAlerts.length}</span>}
            </h2>
          </div>
          {unreadAlerts.length === 0 ? (
            <div className="text-center py-8 text-text-muted">
              <CheckCircle2 size={24} className="mx-auto mb-2 text-success opacity-60" />
              <div className="text-sm">All clear</div>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {unreadAlerts.slice(0, 8).map((alert: any) => (
                <div key={alert.id} className={cn('p-3 rounded-lg border text-xs', alert.severity === 'critical' ? 'bg-danger/10 border-danger/20' : 'bg-amber/10 border-amber/20')}>
                  <div className={cn('font-medium mb-0.5', alert.severity === 'critical' ? 'text-danger' : 'text-amber')}>{alert.title}</div>
                  <div className="text-text-muted">{alert.description}</div>
                  <div className="text-text-muted mt-1">{timeAgo(alert.created_at)}</div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Teams overview */}
        <motion.div variants={fadeUp} className="lg:col-span-3 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2"><Users size={16} className="text-indigo" /> Teams</h2>
          </div>
          {teams && teams.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {teams.map((team: any) => (
                <motion.button key={team.id} onClick={() => navigate(`/teams/${team.id}`)} whileHover={{ y: -2 }} className="glass-card-hover p-4 text-left">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: team.color }} />
                    <span className="font-medium text-sm truncate">{team.name}</span>
                  </div>
                  {team.description && <div className="text-xs text-text-muted line-clamp-2">{team.description}</div>}
                  <div className="flex items-center gap-1 mt-3 text-xs text-text-muted">
                    <Users size={10} /> <span>{team.team_members?.[0]?.count || 0} members</span>
                  </div>
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-text-muted">
              <Users size={28} className="mx-auto mb-2 opacity-30" />
              <div className="text-sm mb-4">No teams yet. Create your first team to get started.</div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
