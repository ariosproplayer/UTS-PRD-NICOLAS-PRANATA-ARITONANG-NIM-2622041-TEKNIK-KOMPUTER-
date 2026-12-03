import React, { useState } from 'react';
import type { TaskPriority, TaskRecord } from '../../lib/coastalDefenseEngine';

interface TasksViewProps {
  tasks: TaskRecord[];
  onAddTask: (task: Omit<TaskRecord, 'id' | 'status' | 'comments'>) => void;
  onAddComment: (taskId: string, comment: string) => void;
  onToggleComplete: (taskId: string) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  onAddTask,
  onAddComment,
  onToggleComplete,
}) => {
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('Eng. N. Pranata');
  const [deadline, setDeadline] = useState('2026-12-04 12:00 UTC');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [attachmentName, setAttachmentName] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({
      title: title.trim(),
      assignee: assignee.trim() || 'Duty Engineer',
      deadline: deadline.trim() || '2026-12-04 12:00 UTC',
      priority,
      attachmentName: attachmentName.trim() || undefined,
    });
    setTitle('');
    setAttachmentName('');
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Operator Task Management</h2>
        <p className="text-xs text-slate-400">
          Task Assignment · Deadlines · Priority Tiers (Low / Medium / High / Critical) · Comments &amp; Attachments
        </p>
      </div>

      {/* Create Task Bar */}
      <form
        onSubmit={handleCreate}
        className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div className="lg:col-span-2">
          <label htmlFor="task-title" className="block text-xs text-slate-400 mb-1">Task Title</label>
          <input
            id="task-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Assign inspection or field dispatch..."
            className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="task-assignee" className="block text-xs text-slate-400 mb-1">Assignee</label>
          <input
            id="task-assignee"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="task-priority" className="block text-xs text-slate-400 mb-1">Priority</label>
          <select
            id="task-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 whitespace-nowrap"
        >
          Assign Task
        </button>
        <div className="lg:col-span-2">
          <label htmlFor="task-deadline" className="block text-xs text-slate-400 mb-1">Deadline</label>
          <input
            id="task-deadline"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs font-mono text-slate-100"
          />
        </div>
        <div className="lg:col-span-3">
          <label htmlFor="task-attach" className="block text-xs text-slate-400 mb-1">Attachment Reference (Optional)</label>
          <input
            id="task-attach"
            value={attachmentName}
            onChange={(e) => setAttachmentName(e.target.value)}
            placeholder="e.g. seawall_inspection_sop.pdf"
            className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs font-mono text-slate-100"
          />
        </div>
      </form>

      {/* Task Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                  <span className="text-cyan-300 font-semibold">{task.id}</span>
                  <span>·</span>
                  <span
                    className={
                      task.priority === 'Critical'
                        ? 'text-rose-400 font-semibold'
                        : task.priority === 'High'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }
                  >
                    {task.priority}
                  </span>
                  <span>·</span>
                  <span>Due {task.deadline}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-100 mt-1">{task.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Assigned to: {task.assignee}</p>
              </div>
              <button
                type="button"
                onClick={() => onToggleComplete(task.id)}
                className={`px-3 py-1.5 text-xs font-mono rounded border shrink-0 ${
                  task.status === 'Completed'
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 text-slate-300 hover:border-cyan-500'
                }`}
              >
                {task.status}
              </button>
            </div>

            {task.attachmentName && (
              <div className="text-xs font-mono text-cyan-300 bg-[#070B12] border border-slate-800 rounded px-3 py-1.5">
                Attachment: {task.attachmentName}
              </div>
            )}

            <div className="border-t border-slate-800 pt-2.5 flex flex-col gap-1.5">
              <span className="text-[11px] font-mono text-slate-500 uppercase">Operator Comments</span>
              {task.comments.map((c, idx) => (
                <p key={idx} className="text-xs text-slate-300">
                  • {c}
                </p>
              ))}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  aria-label={`Add comment to ${task.id}`}
                  value={commentDrafts[task.id] ?? ''}
                  onChange={(e) =>
                    setCommentDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                  }
                  placeholder="Add field comment..."
                  className="flex-1 bg-[#070B12] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    const txt = (commentDrafts[task.id] ?? '').trim();
                    if (!txt) return;
                    onAddComment(task.id, txt);
                    setCommentDrafts((prev) => ({ ...prev, [task.id]: '' }));
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-200 hover:border-cyan-500"
                >
                  Post
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
