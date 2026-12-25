import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Calendar,
  Check,
  Crown,
  Lock,
  MessageSquare,
  Pencil,
  Shield,
  ShieldAlert,
  ShieldOff,
  Trash2,
  TrendingUp,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import api from '../../services/api.js';
import StatCard from '../../components/cards/StatCard.jsx';
import EditCommunityModal from '../../components/modals/EditCommunityModal.jsx';
import { Avatar, Badge, ConfirmModal, PageLoader, Pagination, Tooltip } from '../../components/common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function CommunityAdminDashboard() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('requests');
  const [reqPage, setReqPage] = useState(1);
  const [memPage, setMemPage] = useState(1);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const { data: community, isLoading: commLoading } = useQuery({
    queryKey: ['community', slug],
    queryFn: async () => (await api.get(`/communities/${slug}`)).data.data,
  });

  const { data: dashboard } = useQuery({
    queryKey: ['comm-dashboard', community?._id],
    enabled: Boolean(community?._id),
    queryFn: async () => (await api.get(`/communities/${community._id}/dashboard`)).data.data,
  });

  const { data: requestsRes } = useQuery({
    queryKey: ['comm-requests', community?._id, reqPage],
    enabled: Boolean(community?._id),
    queryFn: async () => (await api.get(`/communities/${community._id}/requests?page=${reqPage}&limit=50`)).data,
  });

  const { data: membersRes } = useQuery({
    queryKey: ['comm-members-manage', community?._id, memPage],
    enabled: Boolean(community?._id && tab === 'members'),
    queryFn: async () => (await api.get(`/communities/${community._id}/members?page=${memPage}&limit=50`)).data,
  });

  const requests = requestsRes?.data || [];
  const members = membersRes?.data || [];

  if (commLoading) return <PageLoader />;
  if (!community) return null;

  const updateMember = async (membershipId, payload) => {
    setActionBusy(true);
    try {
      await api.patch(`/communities/${community._id}/members/${membershipId}`, payload);
      const feedback =
        payload.status === 'REMOVED'
          ? 'Member removed and notified'
          : payload.status === 'APPROVED'
            ? 'Member approved and notified'
            : payload.status === 'REJECTED'
              ? 'Request rejected and notified'
              : payload.role === 'ADMIN'
                ? 'Member promoted to Community Admin and notified'
                : payload.role === 'MODERATOR'
                  ? 'Member promoted to Moderator'
                  : payload.role === 'MEMBER'
                    ? 'Member role updated to Member'
                    : 'Membership updated';
      toast.success(feedback);
      setConfirmAction(null);
      queryClient.invalidateQueries({ queryKey: ['community', slug] });
      queryClient.invalidateQueries({ queryKey: ['comm-requests', community._id] });
      queryClient.invalidateQueries({ queryKey: ['comm-members-manage', community._id] });
      queryClient.invalidateQueries({ queryKey: ['comm-dashboard', community._id] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteCommunity = async () => {
    setDeleting(true);
    try {
      await api.delete(`/communities/${community._id}`);
      toast.success(`"${community.name}" deleted`);
      setDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['communities'] });
      queryClient.invalidateQueries({ queryKey: ['my-communities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-communities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      navigate(isSuperAdmin ? '/admin?tab=approvals' : '/my-communities');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const canAssignAdmins =
    isSuperAdmin ||
    community.admins?.some((a) => String(a._id || a) === String(user?._id));
  const adminCount = community.admins?.length || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-fg truncate">
            {community.name} — Management
          </h1>
          <p className="text-xs sm:text-sm text-fg-muted">
            Review join requests, manage members, and update community settings.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Tooltip content="Edit community details, rules, and banner" position="bottom-end">
            <button type="button" onClick={() => setEditOpen(true)} className="btn-primary !text-xs shrink-0">
              <Pencil className="h-3.5 w-3.5" /> Edit Community
            </button>
          </Tooltip>
          {canAssignAdmins && (
            <Tooltip content="Delete this community" position="bottom-end">
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                aria-label={`Delete ${community.name}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:border-red-900/60 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Members" value={dashboard?.stats?.memberCount ?? community.memberCount} accent="emerald" />
        <StatCard icon={ShieldAlert} label="Pending Requests" value={dashboard?.stats?.pendingRequests ?? 0} accent="orange" />
        <StatCard icon={MessageSquare} label="Posts" value={dashboard?.stats?.postCount ?? community.postCount} accent="blue" />
        {isSuperAdmin && dashboard?.canViewAnalytics ? (
          <StatCard
            icon={TrendingUp}
            label="Engagement"
            value={dashboard?.stats?.totalEngagement ?? 0}
            subtitle={`${dashboard?.stats?.likes ?? 0} likes • ${dashboard?.stats?.comments ?? 0} comments • ${dashboard?.stats?.shares ?? 0} shares`}
            accent="amber"
          />
        ) : (
          <div className="card-base p-5 flex items-start gap-3">
            <div className="h-10 w-10 rounded-2xl bg-surface-muted flex items-center justify-center text-fg-muted shrink-0">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Analytics</p>
              <p className="text-xs text-fg-muted mt-1">
                Full engagement & platform analytics are restricted to Super Admin.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 border-b border-border pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'requests', label: `Pending Requests (${requestsRes?.meta?.total ?? requests.length})` },
          { id: 'members', label: 'Manage Members' },
          { id: 'overview', label: 'Recent Activity' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id ? 'bg-emerald-800 text-white' : 'text-fg-muted hover:bg-surface-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'requests' && (
        <div className="space-y-4">
          <div className="card-base divide-y divide-border overflow-visible">
            {requests.length === 0 ? (
              <p className="p-8 text-center text-sm text-fg-muted">No pending membership requests.</p>
            ) : (
              requests.map((r) => (
                <div key={r._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={r.user?.profileImage?.url} name={r.user?.fullName} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-fg truncate">{r.user?.fullName}</p>
                      <p className="text-xs text-fg-muted truncate">@{r.user?.username}</p>
                      {r.message && <p className="text-xs text-fg-muted italic mt-0.5 line-clamp-2">“{r.message}”</p>}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Tooltip content="Approve membership request" position="top">
                      <button
                        type="button"
                        onClick={() => updateMember(r._id, { status: 'APPROVED' })}
                        className="btn-primary !py-1.5 !px-3 !text-xs"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                    </Tooltip>
                    <Tooltip content="Reject membership request" position="top">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            membershipId: r._id,
                            payload: { status: 'REJECTED' },
                            title: `Reject ${r.user?.fullName}'s request?`,
                            description: 'They will be notified that their join request was not approved.',
                            confirmLabel: 'Reject Request',
                            danger: true,
                            icon: X,
                          })
                        }
                        className="btn-secondary !py-1.5 !px-3 !text-xs"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </Tooltip>
                  </div>
                </div>
              ))
            )}
          </div>
          <Pagination meta={requestsRes?.meta} onPageChange={setReqPage} />
        </div>
      )}

      {tab === 'members' && (
        <div className="space-y-4">
          {canAssignAdmins && adminCount <= 1 && (
            <div className="rounded-xl border border-amber-300/70 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-800/60 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
              <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                You are the only Community Admin. To leave this community later, promote another approved member using <strong>Make Admin</strong>.
              </span>
            </div>
          )}

          <div className="card-base divide-y divide-border overflow-visible">
            {members.map((m) => (
              <div key={m._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={m.user?.profileImage?.url} name={m.user?.fullName} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-fg truncate">{m.user?.fullName}</p>
                    <p className="text-xs text-fg-muted truncate">@{m.user?.username}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={m.role === 'ADMIN' ? 'orange' : m.role === 'MODERATOR' ? 'blue' : 'neutral'}>{m.role}</Badge>
                  {canAssignAdmins && m.role === 'ADMIN' && adminCount > 1 && (
                    <Tooltip content="Remove Community Admin role" position="top">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({
                            membershipId: m._id,
                            payload: { role: 'MEMBER' },
                            title: `Remove admin role from ${m.user?.fullName}?`,
                            description: `They will remain a regular member of ${community.name}.`,
                            confirmLabel: 'Remove Admin',
                            danger: false,
                            icon: ShieldOff,
                          })
                        }
                        className="btn-secondary !py-1.5 !px-2.5 !text-xs"
                      >
                        <ShieldOff className="h-3.5 w-3.5" /> Remove Admin
                      </button>
                    </Tooltip>
                  )}
                  {m.role !== 'ADMIN' && (
                    <>
                      {canAssignAdmins && (
                        <Tooltip content="Promote member to Community Admin" position="top">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                membershipId: m._id,
                                payload: { role: 'ADMIN' },
                                title: `Make ${m.user?.fullName} a Community Admin?`,
                                description: `They will be able to manage members, requests, rules, settings, and moderators in ${community.name}.`,
                                confirmLabel: 'Make Admin',
                                danger: false,
                                icon: Crown,
                              })
                            }
                            className="btn-secondary !py-1.5 !px-2.5 !text-xs"
                          >
                            <Crown className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" /> Make Admin
                          </button>
                        </Tooltip>
                      )}
                      <Tooltip content={m.role === 'MODERATOR' ? 'Demote moderator to member' : 'Promote member to moderator'} position="top">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              membershipId: m._id,
                              payload: { role: m.role === 'MODERATOR' ? 'MEMBER' : 'MODERATOR' },
                              title: m.role === 'MODERATOR'
                                ? `Remove moderator role from ${m.user?.fullName}?`
                                : `Promote ${m.user?.fullName} to Moderator?`,
                              description: m.role === 'MODERATOR'
                                ? 'They will return to standard member permissions.'
                                : 'Moderators can review reported content and help manage discussions.',
                              confirmLabel: m.role === 'MODERATOR' ? 'Remove Mod' : 'Promote to Mod',
                              danger: false,
                              icon: m.role === 'MODERATOR' ? ShieldOff : Shield,
                            })
                          }
                          className="btn-secondary !py-1.5 !px-2.5 !text-xs"
                        >
                          {m.role === 'MODERATOR' ? (
                            <><ShieldOff className="h-3.5 w-3.5" /> Remove Mod</>
                          ) : (
                            <><Shield className="h-3.5 w-3.5 text-sky-600" /> Make Mod</>
                          )}
                        </button>
                      </Tooltip>
                      <Tooltip content="Remove member from community">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              membershipId: m._id,
                              payload: { status: 'REMOVED' },
                              title: `Remove ${m.user?.fullName}?`,
                              description: `They will lose access to ${community.name} until they rejoin.`,
                              confirmLabel: 'Remove Member',
                              danger: true,
                              icon: UserMinus,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                        >
                          <UserMinus className="h-3.5 w-3.5" /> Remove
                        </button>
                      </Tooltip>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          <Pagination meta={membersRes?.meta} onPageChange={setMemPage} />
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="card-base p-5 space-y-3">
            <h3 className="font-display font-semibold text-fg flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-emerald-700" /> Recent Posts
            </h3>
            {dashboard?.recentPosts?.map((p) => (
              <div key={p._id} className="text-xs border-b border-border pb-2 last:border-0">
                <p className="font-semibold text-fg">{p.title || p.content.slice(0, 60)}</p>
                <p className="text-fg-muted">By {p.author?.fullName} • {p.likeCount} likes</p>
              </div>
            ))}
          </div>
          <div className="card-base p-5 space-y-3">
            <h3 className="font-display font-semibold text-fg flex items-center gap-2">
              <Calendar className="h-4 w-4 text-orange-600" /> Upcoming Events
            </h3>
            {dashboard?.upcomingEvents?.map((ev) => (
              <div key={ev._id} className="text-xs border-b border-border pb-2 last:border-0">
                <p className="font-semibold text-fg">{ev.title}</p>
                <p className="text-fg-muted">{ev.participantCount}/{ev.maxParticipants} registered</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <EditCommunityModal
        open={editOpen}
        community={community}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['community', slug] });
          queryClient.invalidateQueries({ queryKey: ['comm-dashboard', community._id] });
        }}
      />

      <ConfirmModal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && updateMember(confirmAction.membershipId, confirmAction.payload)}
        loading={actionBusy}
        danger={confirmAction?.danger}
        icon={confirmAction?.icon}
        title={confirmAction?.title || 'Confirm action'}
        description={confirmAction?.description}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
      />
      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteCommunity}
        loading={deleting}
        danger
        icon={Trash2}
        title={`Delete "${community.name}"?`}
        description="This will archive and remove the community from public discovery, feeds, and member listings."
        confirmLabel="Delete Community"
      />
    </div>
  );
}
