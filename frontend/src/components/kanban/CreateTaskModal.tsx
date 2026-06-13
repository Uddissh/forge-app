import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import api from '@/lib/api';

type Status = 'backlog' | 'in_progress' | 'in_review' | 'done';

interface Props {
  projectId: string; orgId: string;
  defaultStatus: Status;
  onClose: () => void; onCreated: () => void;
}

export default function CreateTaskModal({ projectId, orgId, defaultStatus, onClose, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      await api.post('/tasks', { project_id: projectId, org_id: orgId, title: title.trim(), description, priority, due_date: dueDate || null, status: defaultStatus });
      onCreated();
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        <motion.div initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="relative z-10 glass-card p-6 w-full max-w-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">New Task</h2>
            <button onClick={onClose} className="text-text-muted hover:text-text-primary"><X size={16} /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-text-muted block mb-1">Title</label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Task title" className="input-field" autoFocus required />
            </div>
            <div>
              <label className="text-xs text-text-muted block mb-1">Description</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What needs to be done?" className="input-field resize-none h-20" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-text-muted block mb-1">Priority</label>
                <select value={priority} onChange={e => setPriority(e.target.value)} className="input-field">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-text-muted block mb-1">Due date</label>
                <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="input-field" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-ghost text-sm">Cancel</button>
              <button type="submit" disabled={loading || !title.trim()} className="btn-primary text-sm">{loading ? 'Creating…' : 'Create task'}</button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
