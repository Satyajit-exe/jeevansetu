import { useQuery, useQueryClient } from "@tanstack/react-query";
import { referralApi, taskApi, notificationApi } from "@/api";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { Card } from "@/components/primitives";
import { StatusBadge } from "@/components/StatusIndicators";
import { Button } from "@/components/Button";
import { REFERRAL_STATUSES } from "@shared/constants";
import { CheckCircle2, Circle, Bell } from "lucide-react";

export function ReferralsPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["referrals"], queryFn: () => referralApi.list() });

  async function advance(id: string, current: string) {
    const idx = REFERRAL_STATUSES.indexOf(current as any);
    const next = REFERRAL_STATUSES[Math.min(idx + 1, REFERRAL_STATUSES.length - 1)];
    await referralApi.updateStatus(id, next);
    qc.invalidateQueries({ queryKey: ["referrals"] });
  }

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No referrals yet" />;

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold text-gray-900">Referrals</h1>
      {data.map((r) => (
        <Card key={r._id} className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-800">{typeof r.patientId === "object" ? r.patientId.fullName : "Patient"}</p>
            <p className="text-xs text-gray-500">{r.reason}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={r.status} />
            {r.status !== "CLOSED" && (
              <Button size="sm" variant="outline" onClick={() => advance(r._id, r.status)}>
                Advance
              </Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}

export function TasksPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["tasks"], queryFn: () => taskApi.list() });

  async function toggle(id: string, status: string) {
    await taskApi.updateStatus(id, status === "DONE" ? "OPEN" : "DONE");
    qc.invalidateQueries({ queryKey: ["tasks"] });
  }

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No tasks" description="Follow-up tasks created from referrals will show up here." />;

  return (
    <div className="mx-auto max-w-2xl space-y-2">
      <h1 className="mb-2 text-xl font-bold text-gray-900">Tasks</h1>
      {data.map((task) => (
        <Card key={task._id} className="flex items-center gap-3">
          <button onClick={() => toggle(task._id, task.status)} className="tap-target text-brand-600">
            {task.status === "DONE" ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5 text-gray-300" />}
          </button>
          <div className="flex-1">
            <p className={`font-medium ${task.status === "DONE" ? "text-gray-400 line-through" : "text-gray-800"}`}>{task.title}</p>
            {task.dueDate && <p className="text-xs text-gray-500">Due {new Date(task.dueDate).toLocaleDateString()}</p>}
          </div>
          <StatusBadge status={task.priority} />
        </Card>
      ))}
    </div>
  );
}

export function NotificationsPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["notifications"], queryFn: () => notificationApi.list() });

  async function markAllRead() {
    await notificationApi.markAllRead();
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  const notifications = data?.data ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Notifications</h1>
        <Button size="sm" variant="ghost" onClick={markAllRead}>
          Mark all read
        </Button>
      </div>
      {notifications.length === 0 ? (
        <EmptyState title="No notifications" />
      ) : (
        notifications.map((n) => (
          <Card key={n._id} className={!n.read ? "border-brand-200 bg-brand-50" : ""}>
            <div className="flex items-start gap-2">
              <Bell className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-600" />
              <div>
                <p className="font-medium text-gray-800">{n.title}</p>
                <p className="text-sm text-gray-600">{n.body}</p>
                <p className="mt-1 text-xs text-gray-400">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
