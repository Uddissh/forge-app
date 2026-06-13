import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { GitCommit, Tag, ExternalLink } from 'lucide-react';
import api from '@/lib/api';
import { timeAgo, truncate } from '@/lib/utils';

export default function VersionTimeline({ projectId }: { projectId: string }) {
  const { data: versions = [], isLoading } = useQuery({
    queryKey: ['versions', projectId],
    queryFn: () => api.get(`/versions?project_id=${projectId}`).then(r => r.data),
    enabled: !!projectId,
  });

  if (isLoading) return <div className="flex items-center justify-center h-full text-text-muted text-sm">Loading versions…</div>;

  return (
    <div className="p-6 h-full overflow-y-auto">
      <h2 className="font-semibold mb-6">Code Versions</h2>
      {versions.length === 0 ? (
        <div className="text-center py-16 text-text-muted">
          <GitCommit size={32} className="mx-auto mb-3 opacity-30" />
          <div className="text-sm mb-1">No commits yet</div>
          <div className="text-xs">Link a GitHub repo and sync to see your commit history here</div>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-5 top-0 bottom-0 w-px bg-white/[0.06]" />
          <div className="space-y-1">
            {versions.map((v: any, i: number) => (
              <motion.div
                key={v.id}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="relative flex gap-4 pl-12 py-3 group hover:bg-white/[0.02] rounded-xl transition-colors"
              >
                {/* Node */}
                <div className={`absolute left-3.5 top-4 w-3 h-3 rounded-full border-2 flex items-center justify-center ${v.is_release ? 'bg-amber border-amber' : 'bg-bg border-white/20 group-hover:border-primary/50'}`} />

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 mb-1">
                    {v.is_release ? (
                      <span className="badge bg-amber/20 text-amber text-xs flex items-center gap-1 shrink-0">
                        <Tag size={10} /> {v.release_tag}
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-text-muted shrink-0">{v.commit_sha.slice(0, 7)}</span>
                    )}
                    <a href={v.github_url} target="_blank" rel="noopener noreferrer" className="text-sm text-text-primary hover:text-primary transition-colors flex items-center gap-1 min-w-0">
                      <span className="truncate">{truncate(v.commit_message, 80)}</span>
                      <ExternalLink size={10} className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-text-muted">
                    <span className="flex items-center gap-1">
                      {v.author_avatar ? <img src={v.author_avatar} alt="" className="w-4 h-4 rounded-full" /> : null}
                      {v.author_name}
                    </span>
                    <span className="font-mono bg-white/[0.04] px-1.5 py-0.5 rounded">{v.branch}</span>
                    <span>{timeAgo(v.committed_at)}</span>
                    {v.is_release && v.release_name && <span className="text-amber">{v.release_name}</span>}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
