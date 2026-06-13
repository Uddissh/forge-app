import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, Zap, Settings, LogOut, ChevronLeft, Bell, Cpu } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useAppStore } from '@/store/appStore';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

const nav = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
  { label: 'Briefings', icon: Zap, href: '/briefings' },
  { label: 'Settings', icon: Settings, href: '/settings' },
];

export default function Sidebar() {
  const { pathname } = useLocation();
  const { signOut } = useAuthStore();
  const { orgId, orgName, sidebarOpen, toggleSidebar } = useAppStore();
  const navigate = useNavigate();

  const { data: teams } = useQuery({
    queryKey: ['teams', orgId],
    queryFn: () => api.get(`/teams?org_id=${orgId}`).then(r => r.data),
    enabled: !!orgId,
  });

  const { data: alerts } = useQuery({
    queryKey: ['alerts-count', orgId],
    queryFn: () => api.get(`/briefings/alerts/${orgId}`).then(r => r.data),
    enabled: !!orgId,
    refetchInterval: 60_000,
  });

  const unreadAlerts = (alerts || []).filter((a: any) => !a.read).length;

  const handleSignOut = async () => { await signOut(); navigate('/auth'); };

  return (
    <AnimatePresence mode="wait">
      <motion.aside
        key={sidebarOpen ? 'open' : 'closed'}
        initial={false}
        animate={{ width: sidebarOpen ? 240 : 64 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className="h-screen bg-bg-surface border-r border-white/[0.06] flex flex-col shrink-0 overflow-hidden relative z-20"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-white/[0.06]">
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center text-lg shrink-0">⚙</div>
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="font-bold text-lg tracking-tight text-gradient overflow-hidden whitespace-nowrap">
                FORGE
              </motion.div>
            )}
          </AnimatePresence>
          <button onClick={toggleSidebar} className="ml-auto text-text-muted hover:text-text-primary transition-colors shrink-0">
            <motion.div animate={{ rotate: sidebarOpen ? 0 : 180 }}>
              <ChevronLeft size={16} />
            </motion.div>
          </button>
        </div>

        {/* Org name */}
        {sidebarOpen && orgName && (
          <div className="px-4 py-3 border-b border-white/[0.06]">
            <div className="text-xs text-text-muted uppercase tracking-widest mb-0.5">Organisation</div>
            <div className="text-sm font-medium text-text-primary truncate">{orgName}</div>
          </div>
        )}

        {/* Main nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {nav.map(item => (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150',
                pathname === item.href
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.05]'
              )}
            >
              <item.icon size={16} className="shrink-0" />
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="whitespace-nowrap overflow-hidden">
                    {item.label}
                    {item.href === '/briefings' && unreadAlerts > 0 && (
                      <span className="ml-2 bg-danger text-white text-xs px-1.5 py-0.5 rounded-full">{unreadAlerts}</span>
                    )}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          ))}

          {/* Teams section */}
          {sidebarOpen && teams && teams.length > 0 && (
            <div className="pt-4">
              <div className="text-xs text-text-muted uppercase tracking-widest px-3 mb-2">Teams</div>
              {teams.map((team: any) => (
                <Link
                  key={team.id}
                  to={`/teams/${team.id}`}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150',
                    pathname === `/teams/${team.id}`
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-text-secondary hover:text-text-primary hover:bg-white/[0.05]'
                  )}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: team.color }} />
                  <span className="truncate">{team.name}</span>
                </Link>
              ))}
            </div>
          )}
        </nav>

        {/* Bottom */}
        <div className="p-3 border-t border-white/[0.06] space-y-1">
          <button onClick={handleSignOut} className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-text-muted hover:text-danger hover:bg-danger/10 transition-all duration-150 w-full">
            <LogOut size={16} className="shrink-0" />
            <AnimatePresence>
              {sidebarOpen && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>Sign out</motion.span>}
            </AnimatePresence>
          </button>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
