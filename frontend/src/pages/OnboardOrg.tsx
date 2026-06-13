import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { useAppStore } from '@/store/appStore';

export default function OnboardOrg() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setOrg, setUserRole } = useAppStore();
  const navigate = useNavigate();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await api.post('/organizations', { name, description });
      setOrg(res.data.id, res.data.name);
      setUserRole('org_admin');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create organisation');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-grid bg-grid opacity-30 pointer-events-none" />
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 w-full max-w-md relative z-10">
        <div className="text-3xl mb-4">⚙</div>
        <h1 className="text-2xl font-bold mb-1">Create your organisation</h1>
        <p className="text-text-muted text-sm mb-6">This is your team's workspace in FORGE. You'll be the admin.</p>
        {error && <div className="bg-danger/10 border border-danger/20 text-danger text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs text-text-muted block mb-1.5">Organisation name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="CMS Robotics Club" className="input-field" required />
          </div>
          <div>
            <label className="text-xs text-text-muted block mb-1.5">Description (optional)</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What does your team build?" className="input-field resize-none h-20" />
          </div>
          <button type="submit" disabled={loading || !name} className="btn-primary w-full py-2.5">
            {loading ? 'Creating…' : 'Create organisation →'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
