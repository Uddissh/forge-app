import { useState } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import api from '@/lib/api';
import TaskCard from './TaskCard';
import CreateTaskModal from './CreateTaskModal';
import { cn } from '@/lib/utils';

type Status = 'backlog' | 'in_progress' | 'in_review' | 'done';

const COLUMNS: { id: Status; label: string; color: string }[] = [
  { id: 'backlog',     label: 'Backlog',      color: 'text-text-muted' },
  { id: 'in_progress', label: 'In Progress',  color: 'text-indigo' },
  { id: 'in_review',   label: 'In Review',    color: 'text-amber' },
  { id: 'done',        label: 'Done',         color: 'text-success' },
];

export default function KanbanBoard({ projectId, orgId }: { projectId: string; orgId: string }) {
  const [showCreate, setShowCreate] = useState(false);
  const [createStatus, setCreateStatus] = useState<Status>('backlog');
  const qc = useQueryClient();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', projectId],
    queryFn: () => api.get(`/tasks?project_id=${projectId}`).then(r => r.data),
    enabled: !!projectId,
  });

  const tasksByStatus = COLUMNS.reduce((acc, col) => {
    acc[col.id] = tasks
      .filter((t: any) => t.status === col.id)
      .sort((a: any, b: any) => a.position - b.position);
    return acc;
  }, {} as Record<Status, any[]>);

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const newStatus = destination.droppableId as Status;
    const colTasks = [...(tasksByStatus[newStatus] || [])].filter(t => t.id !== draggableId);
    colTasks.splice(destination.index, 0, tasks.find((t: any) => t.id === draggableId));

    const updates = colTasks.map((t: any, i: number) => ({ id: t.id, status: newStatus, position: (i + 1) * 1000 }));
    qc.setQueryData(['tasks', projectId], (old: any[]) => {
      if (!old) return old;
      return old.map(t => { const u = updates.find(u => u.id === t.id); return u ? { ...t, ...u } : t; });
    });
    await api.patch(`/tasks/${draggableId}/positions`, { updates });
    if (source.droppableId !== newStatus) await api.patch(`/tasks/${draggableId}`, { status: newStatus });
  };

  if (isLoading) return <div className="flex items-center justify-center h-full text-text-muted text-sm">Loading board…</div>;

  return (
    <>
      <div className="h-full overflow-x-auto p-6">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-4 h-full min-w-max">
            {COLUMNS.map(col => (
              <div key={col.id} className="kanban-col">
                {/* Column header */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className={cn('text-xs font-semibold uppercase tracking-widest', col.color)}>{col.label}</span>
                    <span className="badge bg-white/[0.06] text-text-muted">{tasksByStatus[col.id]?.length || 0}</span>
                  </div>
                  <button
                    onClick={() => { setCreateStatus(col.id); setShowCreate(true); }}
                    className="text-text-muted hover:text-text-primary hover:bg-white/[0.06] p-1 rounded transition-all"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                {/* Task list */}
                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={cn(
                        'flex flex-col gap-2 min-h-16 rounded-xl p-2 transition-colors duration-150',
                        snapshot.isDraggingOver ? 'bg-primary/5 border border-primary/20' : 'bg-transparent'
                      )}
                    >
                      {tasksByStatus[col.id]?.map((task: any, index: number) => (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(prov, snap) => (
                            <div
                              ref={prov.innerRef}
                              {...prov.draggableProps}
                              {...prov.dragHandleProps}
                              style={prov.draggableProps.style}
                            >
                              <TaskCard task={task} isDragging={snap.isDragging} />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      </div>

      {showCreate && (
        <CreateTaskModal
          projectId={projectId}
          orgId={orgId}
          defaultStatus={createStatus}
          onClose={() => setShowCreate(false)}
          onCreated={() => { qc.invalidateQueries({ queryKey: ['tasks', projectId] }); setShowCreate(false); }}
        />
      )}
    </>
  );
}
