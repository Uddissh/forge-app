import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Zap, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import api from '@/lib/api';
import { useAppStore } from '@/store/appStore';
import { formatDateTime, timeAgo, cn } from '@/lib/utils';

export default function Briefings() {
  const { orgId } = useAppStore();
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const { data: briefings = [] } = useQuery({ queryKey: ['briefings', orgId], queryFn: () => api.get(`/briefings?org_id=${orgId}`).then(r => r.data), enabled: !!orgId });
  const { data: alerts = [] } = useQuery({ queryKey: ['alerts', orgId], queryFn: () => api.get(`/briefings/alerts/${orgId}`).then(r => r.data), enabled: !!orgId, refetchInterval: 30_000 });

  const handleGenerate = async () => {
    setGenerating(true);
    try { await api.post('/briefings/generate', { org_id: orgId }); qc.invalidateQueries({ queryKey: ['briefings', orgId] }); }
    finally { setGenerating(false); }
  };

  const handleReadAlert = async (id: string) => {
    await api.patch(`/briefings/alerts/${id}/read`);
    qc.invalidateQueries({ queryKey: ['alerts', orgId] });
  };

  const unread = (alerts as any[]).filter(a => !a.read);
  const read = (alerts as any[]).filter(a => a.read);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div><h1 className="text-2xl font-bold">Briefings & Alerts</h1><p className="text-text-muted text-sm mt-1">Daily digests and real-time alerts for your org</p></div>
        <button onClick={handleGenerate} disabled={generating || !orgId} className="btn-primary flex items-center gap-2 text-sm"><Zap size={14} />{generating ? 'Generating…' : 'Generate now'}</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-semibold text-text-secondary">Briefing History</h2>
          {briefings.length === 0 ? (
            <div className="glass-card p-10 text-center text-text-muted"><Zap size={28} className="mx-auto mb-2 opacity-30" /><div className="text-sm">No briefings yet. Generate your first one.</div></div>
          ) : (
            (briefings as any[]).map((b, i) => (
              <motion.div key={b.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card overflow-hidden">
                <button onClick={() => setExpanded(expanded === b.id ? null : b.id)} className="w-full p-5 text-left flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium text-sm">{b.title}</div>
                    <div className="text-xs text-text-muted mt-1">{formatDateTime(b.created_at)}</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {b.overdue_tasks_count > 0 && <span className="badge bg-danger/20 text-danger">{b.overdue_tasks_count} overdue</span>}
                    {b.at_risk_projects_count > 0 && <span className="badge bg-amber/20 text-amber">{b.at_risk_projects_count} at risk</span>}
                    {expanded === b.id ? <ChevronUp size={14} className="text-text-muted" /> : <ChevronDown size={14} className="text-text-muted" />}
                  </div>
                </button>
                {expanded === b.id && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="border-t border-white/[0.06] p-5 space-y-4">
                    <p className="text-sm text-text-secondary leading-relaxed">{b.summary}</p>
                    <div className="grid grid-cols-4 gap-3">
                      {[['Overdue', b.overdue_tasks_count, 'text-danger'], ['Inactive', b.inactive_members_count, 'text-amber'], ['Reviews', b.pending_reviews_count, 'text-amber'], ['At-Risk', b.at_risk_projects_count, 'text-danger']].map(([l, v, c]) => (
                        <div key={l as string} className="bg-white/[0.03] rounded-lg p-3"><div className={cn('text-xl font-bold', c as string)}>{v}</div><div className="text-xs text-text-muted mt-0.5">{l}</div></div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))
          )}
        </div>

        <div className="space-y-4">
          <h2 className="font-semibold text-text-secondary flex items-center gap-2">
            <AlertTriangle size={14} className="text-amber" /> Alerts
            {unread.length > 0 && <span className="badge bg-danger/20 text-danger">{unread.length}</span>}
          </h2>
          {unread.length === 0 && read.length === 0 && <div className="glass-card p-8 text-center text-text-muted"><CheckCircle2 size={24} className="mx-auto mb-2 text-success opacity-60" /><div className="text-sm">No alerts</div></div>}
          {unread.map((a: any) => (
            <div key={a.id} className={cn('glass-card p-4 border', a.severity === 'critical' ? 'border-danger/30 bg-danger/5' : 'border-amber/30 bg-amber/5')}>
              <div className={cn('font-medium text-sm mb-1', a.severity === 'critical' ? 'text-danger' : 'text-amber')}>{a.title}</div>
              <div className="text-xs text-text-muted mb-2">{a.description}</div>
              <div className="flex items-center justify-between"><span className="text-xs text-text-muted">{timeAgo(a.created_at)}</span><button onClick={() => handleReadAlert(a.id)} className="text-xs text-text-muted hover:text-text-primary">Mark read</button></div>
            </div>
          ))}
          {read.slice(0, 3).map((a: any) => (
            <div key={a.id} className="glass-card p-4 opacity-50"><div className="font-medium text-sm mb-1 text-text-muted">{a.title}</div><div className="text-xs text-text-muted">{timeAgo(a.created_at)}</div></div>
          ))}
        </div>
      </div>
    </div>
  );
}
