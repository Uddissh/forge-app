import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { GitBranch, Package, Kanban, RefreshCw, Plus, ArrowLeft } from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import KanbanBoard from '@/components/kanban/KanbanBoard';
import BOMTable from '@/components/bom/BOMTable';
import VersionTimeline from '@/components/versions/VersionTimeline';

type Tab = 'kanban' | 'bom' | 'versions';

export default function ProjectView() {
  const { projectId } = useParams<{ projectId: string }>();
  const [activeTab, setActiveTab] = useState<Tab>('kanban');
  const [syncing, setSyncing] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.get(`/projects/${projectId}`).then(r => r.data),
    enabled: !!projectId,
  });

  const handleSyncGithub = async () => {
    setSyncing(true);
    try {
      await api.post(`/projects/${projectId}/sync-github`);
      await qc.invalidateQueries({ queryKey: ['versions', projectId] });
    } catch (err) { console.error(err); }
    finally { setSyncing(false); }
  };

  if (isLoading) return <div className="flex items-center justify-center h-full text-text-muted">Loading project…</div>;
  if (!project) return <div className="flex items-center justify-center h-full text-text-muted">Project not found</div>;

  const tabs = [
    { id: 'kanban' as Tab, label: 'Board', icon: Kanban },
    { id: 'bom' as Tab, label: 'BOM', icon: Package },
    { id: 'versions' as Tab, label: 'Code Versions', icon: GitBranch },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-8 pt-8 pb-0 border-b border-white/[0.06]">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="text-text-muted hover:text-text-primary transition-colors">
            <ArrowLeft size={16} />
          </button>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: project.color }} />
            <h1 className="text-xl font-bold">{project.name}</h1>
          </div>
          {project.github_repo_url && (
            <a href={project.github_repo_url} target="_blank" rel="noopener noreferrer" className="text-xs text-text-muted hover:text-primary flex items-center gap-1 ml-2">
              <GitBranch size={12} /> {project.github_repo_owner}/{project.github_repo_name}
            </a>
          )}
          {activeTab === 'versions' && project.github_repo_url && (
            <button onClick={handleSyncGithub} disabled={syncing} className="ml-auto btn-ghost text-sm flex items-center gap-2">
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Syncing…' : 'Sync GitHub'}
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all duration-150',
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-muted hover:text-text-primary'
              )}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="h-full"
        >
          {activeTab === 'kanban' && <KanbanBoard projectId={projectId!} orgId={project.org_id} />}
          {activeTab === 'bom' && <BOMTable projectId={projectId!} orgId={project.org_id} currency={project.currency} />}
          {activeTab === 'versions' && <VersionTimeline projectId={projectId!} />}
        </motion.div>
      </div>
    </div>
  );
}
