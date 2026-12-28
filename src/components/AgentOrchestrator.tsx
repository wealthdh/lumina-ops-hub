import React from 'react';
import { Brain, Cpu, Clock, TrendingUp, Loader, AlertCircle } from 'lucide-react';
import clsx from 'clsx';
import { useJobs } from '../hooks/useJobs';

// Type definitions
interface Agent {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'idle' | 'paused';
  tasksCompleted: number;
  currentTask: string;
}

interface Task {
  id: string;
  description: string;
  assignedAgent: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  estimatedTime: string;
}

// Component
const AgentOrchestrator: React.FC = () => {
  // Fetch real job/task data from Supabase
  const { data: jobs = [], isLoading, isError } = useJobs();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-lumina-success';
      case 'idle':
        return 'bg-lumina-gold';
      case 'paused':
        return 'bg-lumina-danger';
      default:
        return 'bg-lumina-muted';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
      case 'high':
        return 'bg-lumina-danger/20 text-lumina-danger border border-lumina-danger/30';
      case 'medium':
        return 'bg-lumina-gold/20 text-lumina-gold border border-lumina-gold/30';
      case 'low':
        return 'bg-lumina-success/20 text-lumina-success border border-lumina-success/30';
      default:
        return 'bg-lumina-muted/20 text-lumina-muted border border-lumina-muted/30';
    }
  };

  // Calculate stats from real job data
  const allTasks = jobs.flatMap((j) => j.tasks);
  const tasksInProgress = allTasks.filter((t) => t.status === 'in_progress').length;
  // AutoTask has no completion timestamp, so this is all-time, not "today".
  const tasksDone = allTasks.filter((t) => t.status === 'done').length;
  const tasksInQueue = allTasks.filter((t) => (t.status as string) === 'todo' || t.status === 'pending').length;
  const totalRevenue = jobs.reduce((sum, j) => sum + j.monthlyProfit, 0);

  // Build agents list from job data
  const agents: Agent[] = jobs.map((job) => {
    const jobTasks = job.tasks;
    const completedCount = jobTasks.filter((t) => t.status === 'done').length;
    const activeTask = jobTasks.find((t) => t.status === 'in_progress');
    const status = job.status === 'active' || job.status === 'scaling' ? 'active' : job.status === 'paused' ? 'paused' : 'idle';

    return {
      id: job.id,
      name: job.name,
      role: job.category,
      status,
      tasksCompleted: completedCount,
      currentTask: activeTask?.title || 'No task in progress',
    };
  });

  // Build task queue from real tasks
  const queueTasks: Task[] = allTasks
    .filter((t) => (t.status as string) === 'todo' || t.status === 'pending')
    .slice(0, 5)
    .map((t) => ({
      id: t.id,
      description: t.title,
      assignedAgent: t.assignedTo || 'Unassigned',
      priority: t.priority || 'medium',
      estimatedTime: t.estimatedMinutes ? `${t.estimatedMinutes} min` : '—',
    }));

  if (isLoading) {
    return (
      <div className="min-h-screen bg-lumina-bg p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-12 h-12 text-lumina-pulse animate-spin mx-auto mb-4" />
          <p className="text-lumina-muted">Loading agent fleet data...</p>
        </div>
      </div>
    );
  }

  const activeCount = agents.filter((a) => a.status === 'active').length;

  return (
    <div className="min-h-screen bg-lumina-bg p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-lumina-text flex items-center gap-3">
            <Brain className="w-10 h-10 text-lumina-pulse" />
            Agent Fleet
          </h1>
          <p className="text-lumina-muted mt-2">
            Your jobs and their tasks from the database. This page does not start or run any AI agents.
          </p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-lumina-pulse">{tasksDone}</div>
          <p className="text-lumina-muted">Tasks Done (all time)</p>
        </div>
      </div>

      {isError && (
        <div className="bg-lumina-card border border-lumina-danger/40 rounded-lg p-4 flex items-center gap-2 text-sm text-lumina-danger">
          <AlertCircle className="w-4 h-4" /> Could not load jobs. Check that you are signed in.
        </div>
      )}

      {/* Agent Fleet Overview */}
      {jobs.length === 0 ? (
        <div className="bg-lumina-card border border-lumina-border rounded-lg p-12 text-center">
          <Cpu className="w-12 h-12 text-lumina-muted mx-auto mb-4" />
          <h2 className="text-xl font-bold text-lumina-text mb-2">No Jobs Yet</h2>
          <p className="text-sm text-lumina-dim">Jobs come from the ops_jobs table; their tasks from auto_tasks.</p>
        </div>
      ) : (
        <div>
          <h2 className="text-2xl font-bold text-lumina-text mb-4 flex items-center gap-2">
            <Cpu className="w-6 h-6 text-lumina-pulse" />
            Jobs ({agents.length}, {activeCount} active)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="bg-lumina-card border border-lumina-border rounded-lg p-5 hover:border-lumina-pulse/50 transition-all"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-lumina-text">{agent.name}</h3>
                    <p className="text-sm text-lumina-muted">{agent.role}</p>
                  </div>
                  <span
                    className={clsx(
                      'inline-block w-3 h-3 rounded-full',
                      getStatusColor(agent.status)
                    )}
                  />
                </div>

                {/* Status Badge */}
                <div className="mb-3">
                  <span
                    className={clsx(
                      'inline-block text-xs font-semibold px-3 py-1 rounded-full',
                      agent.status === 'active'
                        ? 'bg-lumina-success/20 text-lumina-success'
                        : agent.status === 'idle'
                          ? 'bg-lumina-gold/20 text-lumina-gold'
                          : 'bg-lumina-danger/20 text-lumina-danger'
                    )}
                  >
                    {agent.status}
                  </span>
                </div>

                {/* Tasks Count */}
                <div className="mb-3 p-2 bg-lumina-bg rounded border border-lumina-border">
                  <div className="text-2xl font-bold text-lumina-pulse">{agent.tasksCompleted}</div>
                  <p className="text-xs text-lumina-muted">Tasks Completed</p>
                </div>

                {/* Current Task */}
                <p className="text-sm text-lumina-text mb-3 line-clamp-2">{agent.currentTask}</p>

              </div>
            ))}
          </div>
        </div>
      )}

      {/* Task Queue / Dispatch */}
      <div className="bg-lumina-card border border-lumina-border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-lumina-text flex items-center gap-2">
            <Clock className="w-6 h-6 text-lumina-pulse" />
            Task Queue
          </h2>
        </div>

        {/* Queue Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
            <p className="text-2xl font-bold text-lumina-pulse">{tasksInQueue}</p>
            <p className="text-sm text-lumina-muted mt-1">In Queue</p>
          </div>
          <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
            <p className="text-2xl font-bold text-lumina-gold">{tasksInProgress}</p>
            <p className="text-sm text-lumina-muted mt-1">In Progress</p>
          </div>
          <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
            <p className="text-2xl font-bold text-lumina-success">{tasksDone}</p>
            <p className="text-sm text-lumina-muted mt-1">Done (all time)</p>
          </div>
        </div>

        {/* Queue Table */}
        {queueTasks.length === 0 ? (
          <div className="text-center py-8 text-lumina-muted">
            <Clock className="w-8 h-8 mx-auto mb-2 text-lumina-muted/50" />
            <p>No pending tasks in queue</p>
          </div>
        ) : (
          <div className="space-y-2">
            {queueTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between bg-lumina-bg border border-lumina-border rounded-lg p-4 hover:border-lumina-pulse/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-lumina-text font-medium mb-1">{task.description}</p>
                  <p className="text-sm text-lumina-muted">Assigned to: {task.assignedAgent}</p>
                </div>
                <div className="flex items-center gap-4 ml-4">
                  <span className={clsx('text-xs font-semibold px-3 py-1 rounded-full', getPriorityColor(task.priority))}>
                    {task.priority.toUpperCase()}
                  </span>
                  <span className="text-sm text-lumina-muted whitespace-nowrap flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {task.estimatedTime}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Multi-Agent Performance */}
      <div className="bg-lumina-card border border-lumina-border rounded-lg p-6">
        <h2 className="text-2xl font-bold text-lumina-text mb-4 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-lumina-success" />
          Multi-Agent Performance
        </h2>

        {/* Stats Bar */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
            <p className="text-2xl font-bold text-lumina-text">{tasksDone}</p>
            <p className="text-sm text-lumina-muted mt-1">Tasks Done</p>
          </div>
          <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
            <p className="text-2xl font-bold text-lumina-success">
              {allTasks.length > 0 ? Math.round((tasksDone / allTasks.length) * 100) : 0}%
            </p>
            <p className="text-sm text-lumina-muted mt-1">Tasks Done / All</p>
          </div>
          <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
            <p className="text-2xl font-bold text-lumina-pulse">
              ${totalRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
            <p className="text-sm text-lumina-muted mt-1">Monthly Profit (recorded)</p>
          </div>
          <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
            <p className="text-2xl font-bold text-lumina-gold">{activeCount}</p>
            <p className="text-sm text-lumina-muted mt-1">Active Jobs</p>
          </div>
        </div>

        {/* Performance Details */}
        <div className="bg-lumina-bg rounded-lg p-4 border border-lumina-border">
          <p className="text-sm font-semibold text-lumina-muted uppercase mb-4">Job Status</p>
          <div className="space-y-2 text-sm text-lumina-text">
            <p>
              Active jobs: <span className="font-bold text-lumina-success">{agents.filter((a) => a.status === 'active').length}</span>
            </p>
            <p>
              Paused jobs: <span className="font-bold text-lumina-danger">{agents.filter((a) => a.status === 'paused').length}</span>
            </p>
            <p>
              Pending or stopped: <span className="font-bold text-lumina-gold">{agents.filter((a) => a.status === 'idle').length}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentOrchestrator;
