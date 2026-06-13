import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useAppStore } from '@/store/appStore';
import api from '@/lib/api';
import AppLayout from '@/components/layout/AppLayout';
import Landing from '@/pages/Landing';
import Auth from '@/pages/Auth';
import Dashboard from '@/pages/Dashboard';
import TeamView from '@/pages/TeamView';
import ProjectView from '@/pages/ProjectView';
import TaskDetail from '@/pages/TaskDetail';
import Briefings from '@/pages/Briefings';
import Settings from '@/pages/Settings';
import OnboardOrg from '@/pages/OnboardOrg';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-bg">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-2xl animate-pulse-slow">⚙</div>
        <div className="text-text-muted text-sm">Loading FORGE…</div>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

export default function App() {
  const { setUser, setLoading } = useAuthStore();
  const { setOrg, setUserRole } = useAppStore();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Load org context once user is set
  const { user } = useAuthStore();
  useEffect(() => {
    if (!user) return;
    api.get('/organizations/me').then(res => {
      const org = res.data.organizations;
      if (org) {
        setOrg(org.id, org.name);
        setUserRole(res.data.role);
      }
    }).catch(() => {});
  }, [user]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/onboard" element={<ProtectedRoute><OnboardOrg /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
        <Route path="/teams/:teamId" element={<ProtectedRoute><AppLayout><TeamView /></AppLayout></ProtectedRoute>} />
        <Route path="/projects/:projectId" element={<ProtectedRoute><AppLayout><ProjectView /></AppLayout></ProtectedRoute>} />
        <Route path="/projects/:projectId/tasks/:taskId" element={<ProtectedRoute><AppLayout><TaskDetail /></AppLayout></ProtectedRoute>} />
        <Route path="/briefings" element={<ProtectedRoute><AppLayout><Briefings /></AppLayout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><AppLayout><Settings /></AppLayout></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
