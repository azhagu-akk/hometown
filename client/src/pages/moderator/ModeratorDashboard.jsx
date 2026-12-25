import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';
import api from '../../services/api.js';
import { Badge, EmptyState, Pagination, Spinner, Tooltip } from '../../components/common/UI.jsx';
import { CustomSelect, PromptModal } from '../../components/common/Controls.jsx';
import { formatRelativeTime, getErrorMessage } from '../../utils/formatters.js';

export default function ModeratorDashboard() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const [pendingAction, setPendingAction] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['mod-reports', status, page],
    queryFn: async () => (await api.get(`/reports?status=${status}&page=${page}&limit=50`)).data,
  });

  const confirmAction = async (note) => {
    if (!pendingAction) return;
    setSubmitting(true);
    try {
      await api.patch(`/reports/${pendingAction.reportId}`, {
        status: pendingAction.nextStatus,
        actionTaken: pendingAction.actionTaken,
        resolutionNotes: note,
      });
      toast.success('Report updated');
      setPendingAction(null);
      queryClient.invalidateQueries({ queryKey: ['mod-reports'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-orange-600" /> Moderation Queue
          </h1>
          <p className="text-sm text-fg-muted">Review reported posts, comments, events, and users safely.</p>
        </div>
        <div className="w-44">
          <CustomSelect
            align="right"
            value={status}
            onChange={(val) => { setStatus(val); setPage(1); }}
            options={[
              { value: 'PENDING', label: 'Pending' },
              { value: 'UNDER_REVIEW', label: 'Under Review' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'DISMISSED', label: 'Dismissed' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : data?.data?.length === 0 ? (
        <EmptyState icon={ShieldAlert} title="Queue is clear" description={`No ${status.toLowerCase()} reports right now.`} />
      ) : (
        <div className="card-base divide-y divide-border overflow-visible">
          {data.data.map((r) => {
            const isActive = r.status === 'PENDING' || r.status === 'UNDER_REVIEW';
            const statusVariant =
              r.status === 'RESOLVED'
                ? 'emerald'
                : r.status === 'PENDING'
                  ? 'amber'
                  : r.status === 'UNDER_REVIEW'
                    ? 'blue'
                    : 'neutral';

            return (
              <div key={r._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="orange">{r.entityType}</Badge>
                    <Badge variant="red">{r.reason}</Badge>
                    <Badge variant={statusVariant}>{r.status.replace('_', ' ')}</Badge>
                    {!isActive && r.actionTaken && r.actionTaken !== 'NONE' && (
                      <Badge variant="neutral">{r.actionTaken.replace(/_/g, ' ')}</Badge>
                    )}
                  </div>
                  <p className="text-sm text-fg">{r.description || 'No description provided.'}</p>
                  <p className="text-xs text-fg-muted">
                    Reported by {r.reporter?.fullName} • {formatRelativeTime(r.createdAt)}
                    {r.community?.name ? ` • ${r.community.name}` : ''}
                  </p>
                  {!isActive && (r.resolutionNotes || r.resolvedBy?.fullName) && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {r.resolvedBy?.fullName ? `By ${r.resolvedBy.fullName}: ` : ''}
                        {r.resolutionNotes || 'Report closed.'}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isActive ? (
                    <>
                      <Tooltip content="Soft-hide reported content from feed" position="left">
                        <button
                          type="button"
                          onClick={() => setPendingAction({ reportId: r._id, nextStatus: 'RESOLVED', actionTaken: 'HIDE_CONTENT', label: 'Hide Content' })}
                          aria-label="Hide reported content"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white hover:bg-orange-500 cursor-pointer transition-colors"
                        >
                          <EyeOff className="h-4 w-4" />
                        </button>
                      </Tooltip>
                      <Tooltip content="Send guidelines warning to user" position="left">
                        <button
                          type="button"
                          onClick={() => setPendingAction({ reportId: r._id, nextStatus: 'RESOLVED', actionTaken: 'WARN_USER', label: 'Warn User' })}
                          aria-label="Warn user"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-amber-600 hover:bg-amber-50 hover:border-amber-300 dark:hover:bg-amber-950/30 cursor-pointer transition-colors"
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </button>
                      </Tooltip>
                      <Tooltip content="Dismiss this report" position="left">
                        <button
                          type="button"
                          onClick={() => setPendingAction({ reportId: r._id, nextStatus: 'DISMISSED', actionTaken: 'DISMISSED', label: 'Dismiss Report' })}
                          aria-label="Dismiss report"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-fg-muted hover:text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/30 cursor-pointer transition-colors"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    </>
                  ) : (
                    <>
                      {r.actionTaken === 'HIDE_CONTENT' && (
                        <Tooltip content="Restore hidden content" position="left">
                          <button
                            type="button"
                            onClick={() => setPendingAction({ reportId: r._id, nextStatus: 'RESOLVED', actionTaken: 'RESTORE_CONTENT', label: 'Restore Content' })}
                            aria-label="Restore hidden content"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 dark:text-emerald-400 dark:hover:bg-emerald-950/30 cursor-pointer transition-colors"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      )}
                      <Tooltip content="Reopen report for review" position="left">
                        <button
                          type="button"
                          onClick={() => setPendingAction({ reportId: r._id, nextStatus: 'UNDER_REVIEW', actionTaken: 'NONE', label: 'Reopen Report' })}
                          aria-label="Reopen report"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-fg-muted hover:text-fg hover:bg-surface-muted cursor-pointer transition-colors"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <PromptModal
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onSubmit={confirmAction}
        loading={submitting}
        title={pendingAction ? `${pendingAction.label}` : 'Moderation Action'}
        description="Optionally add resolution notes for the reporter and audit log."
        label="Resolution notes (optional)"
        placeholder="Explain the decision clearly..."
        confirmLabel={pendingAction?.label || 'Confirm'}
      />
    </div>
  );
}
