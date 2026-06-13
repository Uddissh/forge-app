import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus, Users, FolderOpen, ArrowLeft } from 'lucide-react';
import api from '@/lib/api';
import { useAppStore } from '@/store/appStore';
import { timeAgo, cn } from '@/lib/utils';

export default function TeamView() {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { orgId } = useAppStore();
  const [showCreate, setShowCreate] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', description: '', color: '#4F46E5', github_repo_url: '' });
  const [creating, setCreating] = useState(false);

  const { data: team } = useQuery({ queryKey: ['team', teamId], queryFn: () => api.get(`/teams/${teamId}`).then(r => r.data), enabled: !!teamId });
  const { data: projects = [] } = useQuery({ queryKey: ['projects', teamId], queryFn: () => api.get(`/projects?team_id=${teamId}`).then(r => r.data), enabled: !!teamId });

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.name || !orgId) return;
    setCreating(true);
    try {
      await api.post('/projects', { ...newProject, team_id: teamId, org_id: orgId });
      qc.invalidateQueries({ queryKey: ['projects', teamId] });
      setShowCreate(false);
      setNewProject({ name: '', description: '', color: '#4F46E5', github_repo_url: '' });
    } catch (err) { console.error(err); }
    finally { setCreating(false); }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate('/dashboard')} className="text-text-muted hover:text-text-primary"><ArrowLeft size={16} /></button>
        <div className="flex items-center gap-2">
          {team && <span className="w-4 h-4 rounded-full" style={{ backgroundColor: team.color }} />}
          <h1 className="text-xl font-bold">{team?.name}</h1>
        </div>
        {team?.description && <p className="text-text-muted text-sm">{team.description}</p>}
        <button onClick={() => setShowCreate(true)} className="ml-auto btn-primary text-sm flex items-center gap-2"><Plus size={14} /> New Project</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
        {projects.map((p: any, i: number) => (
          <motion.button key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} onClick={() => navigate(`/projects/${p.id}`)} className="glass-card-hover p-5 text-left">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
              <span className="font-medium truncate">{p.name}</span>
            </div>
            {p.description && <p className="text-xs text-text-muted mb-3 line-clamp-2">{p.description}</p>}
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <FolderOpen size={11} />
              <span>{timeAgo(p.last_activity_at)}</span>
              {p.github_repo_name && <span className="font-mono bg-white/[0.06] px-1.5 py-0.5 rounded">{p.github_repo_name}</span>}
            </div>
          </motion.button>
        ))}
        {projects.length === 0 && (
          <div className="col-span-full text-center py-16 text-text-muted">
            <FolderOpen size={32} className="mx-auto mb-3 opacity-30" />
            <div className="text-sm">No projects yet. Create the first one.</div>
          </div>
        )}
      </div>

      {team?.team_members?.length > 0 && (
        <div>
          <h2 className="font-semibold flex items-center gap-2 mb-4"><Users size={16} className="text-primary" /> Team Members</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {team.team_members.map((m: any) => (
              <div key={m.id} className="glass-card p-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium text-primary">
                  {m.profiles?.full_name?.[0] || m.profiles?.email?.[0] || '?'}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{m.profiles?.full_name || 'Member'}</div>
                  <div className="text-xs text-text-muted capitalize">{m.role.replace('_', ' ')}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative z-10 glass-card p-6 w-full max-w-md">
            <h2 className="font-semibold mb-4">New Project</h2>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div><label className="text-xs text-text-muted block mb-1">Name</label><input value={newProject.name} onChange={e => setNewProject({...newProject, name: e.target.value})} placeholder="SHARK Rover v2" className="input-field" autoFocus required /></div>
              <div><label className="text-xs text-text-muted block mb-1">Description</label><textarea value={newProject.description} onChange={e => setNewProject({...newProject, description: e.target.value})} className="input-field resize-none h-16" /></div>
              <div><label className="text-xs text-text-muted block mb-1">GitHub Repo URL (optional)</label><input value={newProject.github_repo_url} onChange={e => setNewProject({...newProject, github_repo_url: e.target.value})} placeholder="https://github.com/user/repo" className="input-field" /></div>
              <div className="flex items-center gap-3">
                <label className="text-xs text-text-muted">Color</label>
                <input type="color" value={newProject.color} onChange={e => setNewProject({...newProject, color: e.target.value})} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0" />
              </div>
              <div className="flex justify-end gap-3"><button type="button" onClick={() => setShowCreate(false)} className="btn-ghost text-sm">Cancel</button><button type="submit" disabled={creating || !newProject.name} className="btn-primary text-sm">{creating ? 'Creating…' : 'Create project'}</button></div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
