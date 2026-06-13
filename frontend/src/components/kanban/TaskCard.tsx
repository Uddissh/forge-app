import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Clock, User, GitPullRequest, Bot } from 'lucide-react';
import { cn, priorityColor, statusColor, severityColor, timeAgo } from '@/lib/utils';

export default function TaskCard({ task, isDragging }: { task: any; isDragging?: boolean }) {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const review = task.ai_reviews?.[0];

  return (
    <motion.div
      onClick={() => navigate(`/projects/${projectId}/tasks/${task.id}`)}
      whileHover={{ y: -1 }}
      className={cn('task-card', isDragging && 'shadow-xl shadow-primary/20 border-primary/30 rotate-1')}
    >
      {/* Priority dot + title */}
      <div className="flex items-start gap-2 mb-2">
        <span className={cn('w-1.5 h-1.5 rounded-full mt-1.5 shrink-0', {
          'bg-text-muted': task.priority === 'low',
          'bg-indigo': task.priority === 'medium',
          'bg-amber': task.priority === 'high',
          'bg-danger': task.priority === 'critical',
        })} />
        <span className="text-sm font-medium text-text-primary leading-snug">{task.title}</span>
      </div>

      {/* Labels */}
      {task.labels?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.slice(0, 3).map((l: string) => (
            <span key={l} className="badge bg-white/[0.06] text-text-muted">{l}</span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center gap-2 mt-2 flex-wrap">
        {task.due_date && (
          <span className={cn('flex items-center gap-1 text-xs', new Date(task.due_date) < new Date() ? 'text-danger' : 'text-text-muted')}>
            <Clock size={10} /> {task.due_date}
          </span>
        )}
        {task.github_pr_number && (
          <span className="flex items-center gap-1 text-xs text-indigo">
            <GitPullRequest size={10} /> #{task.github_pr_number}
          </span>
        )}
        {review && (
          <span className={cn('flex items-center gap-1 text-xs badge', {
            'bg-danger/20 text-danger': review.issue_count_critical > 0,
            'bg-amber/20 text-amber': review.issue_count_critical === 0 && review.issue_count_warning > 0,
            'bg-success/20 text-success': review.issue_count_critical === 0 && review.issue_count_warning === 0,
          })}>
            <Bot size={10} />
            {review.issue_count_critical > 0 ? `${review.issue_count_critical} critical` :
             review.issue_count_warning > 0 ? `${review.issue_count_warning} warnings` : 'Clean'}
          </span>
        )}
        {task.assignee && (
          <div className="ml-auto flex items-center gap-1">
            {task.assignee.avatar_url ? (
              <img src={task.assignee.avatar_url} alt="" className="w-5 h-5 rounded-full" />
            ) : (
              <div className="w-5 h-5 rounded-full bg-primary/30 flex items-center justify-center text-xs text-primary font-medium">
                {task.assignee.full_name?.[0] || task.assignee.email?.[0] || '?'}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
