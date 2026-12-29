import React, {useState} from 'react';
import {Check, Plus, Trash2} from 'lucide-react';
import {stripHindi} from '../utils/storage';
import type {TaskItem} from '../utils/types';

interface TasksViewProps {
  tasks: TaskItem[];
  onChangeTasks: (tasks: TaskItem[]) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({tasks, onChangeTasks}) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = stripHindi(title).trim();
    if (!clean) return;
    onChangeTasks([
      {
        id: `task_${Date.now()}`,
        title: clean,
        priority,
        dueDate,
        completed: false,
        createdAt: Date.now(),
      },
      ...tasks,
    ]);
    setTitle('');
  };

  const toggle = (id: string) => {
    onChangeTasks(tasks.map((t) => (t.id === id ? {...t, completed: !t.completed} : t)));
  };

  const remove = (id: string) => {
    onChangeTasks(tasks.filter((t) => t.id !== id));
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const pct = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  const visible = tasks.filter((t) =>
    filter === 'all' ? true : filter === 'active' ? !t.completed : t.completed,
  );

  const priorityColor = (p: TaskItem['priority']) =>
    p === 'high' ? 'var(--th-badge-bad)' : p === 'medium' ? 'var(--th-badge-warn)' : 'var(--th-badge-info)';

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{color: 'var(--th-text)'}}>
              Tasks
            </h1>
            <p className="text-sm mt-0.5" style={{color: 'var(--th-muted)'}}>
              {completedCount} of {tasks.length} completed · {pct}% done
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'active', 'done'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer"
                style={{
                  backgroundColor: filter === f ? 'var(--th-accent)' : 'var(--th-surface-strong)',
                  color: filter === f ? 'var(--th-on-accent)' : 'var(--th-text)',
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full overflow-hidden" style={{backgroundColor: 'var(--th-surface-strong)'}}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{width: `${pct}%`, backgroundColor: 'var(--th-accent)'}}
          />
        </div>

        {/* Add Task Form */}
        <form
          onSubmit={addTask}
          className="rounded-2xl border p-4 flex flex-wrap items-center gap-2.5"
          style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a new task..."
            className="flex-1 min-w-[180px] rounded-xl px-3 py-2 text-xs border outline-none"
            style={{backgroundColor: 'var(--th-input-bg)', borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
            className="rounded-xl px-3 py-2 text-xs border outline-none cursor-pointer"
            style={{backgroundColor: 'var(--th-input-bg)', borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
          >
            <option value="high" style={{color: '#0f172a', backgroundColor: '#ffffff'}}>High</option>
            <option value="medium" style={{color: '#0f172a', backgroundColor: '#ffffff'}}>Medium</option>
            <option value="low" style={{color: '#0f172a', backgroundColor: '#ffffff'}}>Low</option>
          </select>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs border outline-none"
            style={{backgroundColor: 'var(--th-input-bg)', borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </form>

        {/* Task List */}
        <div className="space-y-2">
          {visible.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center text-xs" style={{borderColor: 'var(--th-border)', color: 'var(--th-muted)'}}>
              No tasks in this view.
            </div>
          ) : (
            visible.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border px-4 py-3 flex items-center gap-3"
                style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
              >
                <button
                  onClick={() => toggle(t.id)}
                  className="h-5 w-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: t.completed ? 'var(--th-accent)' : 'transparent',
                    borderColor: t.completed ? 'var(--th-accent)' : 'var(--th-border)',
                    color: '#ffffff',
                  }}
                  aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {t.completed && <Check className="w-3.5 h-3.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-sm ${t.completed ? 'line-through opacity-60' : ''}`}
                    style={{color: 'var(--th-text)'}}
                  >
                    {t.title}
                  </div>
                  <div className="text-[11px] flex items-center gap-2" style={{color: 'var(--th-muted)'}}>
                    <span className="capitalize font-medium" style={{color: priorityColor(t.priority)}}>
                      {t.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{t.dueDate}</span>
                  </div>
                </div>
                <button
                  onClick={() => remove(t.id)}
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                  style={{color: 'var(--th-muted)'}}
                  aria-label="Delete task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
