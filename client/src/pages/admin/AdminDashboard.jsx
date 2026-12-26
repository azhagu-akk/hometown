import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Ban,
  Calendar,
  Check,
  EyeOff,
  MessageSquare,
  Pencil,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import api from '../../services/api.js';
import StatCard from '../../components/cards/StatCard.jsx';
import EditCommunityModal from '../../components/modals/EditCommunityModal.jsx';
import { Badge, ConfirmModal, Pagination, Spinner, Tooltip } from '../../components/common/UI.jsx';
import { CustomSelect } from '../../components/common/Controls.jsx';
import { CATEGORY_SCOPE_COLORS } from '../../constants/index.js';
import { formatDate, formatRelativeTime, getErrorMessage } from '../../utils/formatters.js';

const TABS = [
  { id: 'overview', label: 'Overview & Analytics' },
  { id: 'pending', label: 'Pending Requests' },
  { id: 'approvals', label: 'Communities' },
  { id: 'users', label: 'Users' },
  { id: 'posts', label: 'Posts' },
  { id: 'events', label: 'Events' },
  { id: 'reports', label: 'Reports' },
  { id: 'categories', label: 'Categories' },
  { id: 'logs', label: 'Activity Logs' },
];

export default function AdminDashboard() {
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') || 'overview');
  const [pages, setPages] = useState({ pending: 1, pendingMemberships: 1, approvals: 1, users: 1, posts: 1, events: 1, reports: 1, logs: 1 });
  const [newCat, setNewCat] = useState({ name: '', scope: 'POST' });
  const [editingCommunity, setEditingCommunity] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const queryClient = useQueryClient();

  const setTabPage = (key, p) => setPages((prev) => ({ ...prev, [key]: p }));

  const switchTab = (id) => {
    setTab(id);
    setParams({ tab: id });
  };

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data.data,
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/admin/analytics?days=14')).data.data,
  });

  const { data: pendingCommunitiesRes } = useQuery({
    queryKey: ['admin-pending-communities', pages.pending],
    enabled: tab === 'pending' || tab === 'overview',
    queryFn: async () =>
      (await api.get(`/admin/communities?approvalStatus=PENDING&page=${pages.pending}&limit=50`)).data,
  });

  const { data: pendingMembershipsRes } = useQuery({
    queryKey: ['admin-pending-memberships', pages.pendingMemberships],
    enabled: tab === 'pending' || tab === 'overview',
    queryFn: async () =>
      (await api.get(`/admin/membership-requests?page=${pages.pendingMemberships}&limit=50`)).data,
  });

  const { data: communitiesRes } = useQuery({
    queryKey: ['admin-communities', pages.approvals],
    enabled: tab === 'approvals',
    queryFn: async () => (await api.get(`/admin/communities?page=${pages.approvals}&limit=50`)).data,
  });

  const { data: usersRes } = useQuery({
    queryKey: ['admin-users', pages.users],
    enabled: tab === 'users',
    queryFn: async () => (await api.get(`/admin/users?page=${pages.users}&limit=50`)).data,
  });

  const { data: reportsRes } = useQuery({
    queryKey: ['admin-reports', pages.reports],
    enabled: tab === 'reports',
    queryFn: async () => (await api.get(`/admin/reports?page=${pages.reports}&limit=50`)).data,
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    enabled: tab === 'categories',
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: logsRes } = useQuery({
    queryKey: ['admin-logs', pages.logs],
    enabled: tab === 'logs',
    queryFn: async () => (await api.get(`/admin/activity-logs?page=${pages.logs}&limit=50`)).data,
  });

  const { data: postsRes } = useQuery({
    queryKey: ['admin-posts', pages.posts],
    enabled: tab === 'posts',
    queryFn: async () => (await api.get(`/admin/posts?page=${pages.posts}&limit=50`)).data,
  });

  const { data: eventsRes } = useQuery({
    queryKey: ['admin-events', pages.events],
    enabled: tab === 'events',
    queryFn: async () => (await api.get(`/admin/events?page=${pages.events}&limit=50`)).data,
  });

  const pendingCommunities = pendingCommunitiesRes?.data || [];
  const pendingMemberships = pendingMembershipsRes?.data || [];
  const pendingCommunityCount = stats?.pendingCommunities ?? pendingCommunitiesRes?.meta?.total ?? pendingCommunities.length;
  const pendingMembershipCount = stats?.pendingMembershipRequests ?? pendingMembershipsRes?.meta?.total ?? pendingMemberships.length;
  const totalPendingCount = pendingCommunityCount + pendingMembershipCount;
  const communities = communitiesRes?.data || [];
  const users = usersRes?.data || [];
  const reports = reportsRes?.data || [];
  const logs = logsRes?.data || [];
  const allPosts = postsRes?.data || [];
  const allEvents = eventsRes?.data || [];

  const handleApproval = async (id, approvalStatus, isFeatured) => {
    try {
      await api.patch(`/admin/communities/${id}/approval`, { approvalStatus, isFeatured });
      toast.success(`Community marked ${approvalStatus}`);
      queryClient.invalidateQueries({ queryKey: ['admin-pending-communities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-communities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleMembershipReview = async (communityId, membershipId, status) => {
    try {
      await api.patch(`/communities/${communityId}/members/${membershipId}`, { status });
      toast.success(status === 'APPROVED' ? 'Join request approved and notified' : 'Join request rejected and notified');
      queryClient.invalidateQueries({ queryKey: ['admin-pending-memberships'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin-communities'] });
      queryClient.invalidateQueries({ queryKey: ['comm-requests'] });
      queryClient.invalidateQueries({ queryKey: ['comm-dashboard'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteCommunity = async (id, name) => {
    try {
      await api.delete(`/communities/${id}`);
      toast.success(`"${name}" deleted`);
      queryClient.invalidateQueries({ queryKey: ['admin-pending-communities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-communities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['communities'] });
      queryClient.invalidateQueries({ queryKey: ['my-communities'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleUserStatus = async (id, accountStatus) => {
    try {
      await api.patch(`/admin/users/${id}/status`, { accountStatus });
      toast.success(`User status set to ${accountStatus}`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleUserRole = async (id, role) => {
    try {
      await api.patch(`/admin/users/${id}/role`, { role });
      toast.success(`Role updated to ${role}`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReport = async (id, status, actionTaken) => {
    try {
      await api.patch(`/reports/${id}`, { status, actionTaken, resolutionNotes: `Admin action: ${actionTaken}` });
      toast.success('Report resolved');
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const createCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', {
        ...newCat,
        color: CATEGORY_SCOPE_COLORS[newCat.scope] || CATEGORY_SCOPE_COLORS.GENERAL,
      });
      setNewCat({ name: '', scope: 'POST' });
      toast.success('Category added');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const deleteCategory = async (id, name) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      toast.success(`Category "${name}" removed`);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const runConfirmedAction = async () => {
    if (!confirmState?.onConfirm) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold text-fg flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-emerald-700 shrink-0" /> Super Admin Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-fg-muted">
          Platform-wide metrics, approvals, moderation, and audit logs across all roles.
        </p>
      </div>

      <div className="flex gap-2 border-b border-border pb-2 overflow-x-auto no-scrollbar">
        {TABS.map((t) => {
          const pendingCount = t.id === 'pending' ? totalPendingCount : 0;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                tab === t.id ? 'bg-emerald-800 text-white' : 'text-fg-muted hover:bg-surface-muted'
              }`}
            >
              <span>{t.label}</span>
              {pendingCount > 0 && (
                <span
                  className={`inline-flex min-w-4.5 h-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    tab === t.id ? 'bg-orange-400 text-slate-950' : 'bg-orange-600 text-white'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        statsLoading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? 0} subtitle={`DAU: ${stats?.dailyActiveUsers ?? 0} • MAU: ${stats?.monthlyActiveUsers ?? 0}`} accent="emerald" />
              <StatCard
                icon={Activity}
                label="Communities"
                value={stats?.totalCommunities ?? 0}
                subtitle={`${pendingCommunityCount} new hubs • ${pendingMembershipCount} join requests pending`}
                accent="orange"
              />
              <StatCard icon={MessageSquare} label="Posts & Engagement" value={stats?.totalPosts ?? 0} subtitle={`Avg ${stats?.engagementRate ?? 0} interactions/post`} accent="blue" />
              <StatCard icon={ShieldAlert} label="Pending Reports" value={stats?.pendingReports ?? 0} subtitle={`Avg resolution: ${stats?.avgReportResolutionHours ?? 0}h`} accent="red" />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card-base p-4 sm:p-5 space-y-3 min-w-0">
                <h2 className="font-display font-semibold text-base text-fg">14-Day Activity Trends</h2>
                <div className="h-56 sm:h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics?.timeline || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <RechartsTooltip />
                      <Legend />
                      <Line type="monotone" dataKey="users" stroke="#059669" strokeWidth={2} name="Users" />
                      <Line type="monotone" dataKey="posts" stroke="#ea580c" strokeWidth={2} name="Posts" />
                      <Line type="monotone" dataKey="registrations" stroke="#0284c7" strokeWidth={2} name="Event RSVPs" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-base p-4 sm:p-5 space-y-3 min-w-0">
                <h2 className="font-display font-semibold text-base text-fg">Top Communities by Members</h2>
                <div className="h-56 sm:h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.topCommunities || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={50} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <RechartsTooltip />
                      <Bar dataKey="memberCount" fill="#059669" name="Members" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="postCount" fill="#f97316" name="Posts" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card-base p-4 sm:p-5 space-y-3 min-w-0">
                <h2 className="font-display font-semibold text-base text-fg">Users Breakdown by Role</h2>
                <div className="h-52 sm:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.usersByRole || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" />
                      <XAxis dataKey="role" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <RechartsTooltip />
                      <Bar dataKey="count" fill="#047857" name="Users" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-base p-4 sm:p-5 space-y-3 min-w-0">
                <h2 className="font-display font-semibold text-base text-fg">Communities by Type</h2>
                <div className="h-52 sm:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.communitiesByType || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" />
                      <XAxis dataKey="type" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <RechartsTooltip />
                      <Bar dataKey="count" fill="#ea580c" name="Communities" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <StatCard icon={Calendar} label="Total Events" value={stats?.totalEvents ?? 0} subtitle={`${stats?.totalEventRegistrations ?? 0} total registrations`} accent="orange" />
              <StatCard icon={Users} label="Suspended Users" value={stats?.suspendedUsers ?? 0} accent="red" />
              <StatCard icon={Activity} label="Total Interactions" value={stats?.totalEngagement ?? 0} accent="emerald" />
            </div>

            <div className="card-base overflow-visible">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-4 border-b border-border">
                <div>
                  <h2 className="font-display font-semibold text-base text-fg flex items-center gap-2">
                    Pending Community Requests
                    {(stats?.pendingCommunities ?? pendingCommunities.length) > 0 && (
                      <Badge variant="amber">{stats?.pendingCommunities ?? pendingCommunities.length} pending</Badge>
                    )}
                  </h2>
                  <p className="text-xs text-fg-muted">User-requested communities awaiting your review.</p>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab('pending')}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  View all requests
                </button>
              </div>
              {pendingCommunities.length === 0 ? (
                <p className="p-6 text-center text-sm text-fg-muted">All caught up — no pending community requests.</p>
              ) : (
                <div className="divide-y divide-border">
                  {pendingCommunities.slice(0, 5).map((c) => (
                    <div key={c._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm text-fg">{c.name}</p>
                          <Badge variant="amber">PENDING</Badge>
                          <Badge variant="neutral">{c.type}</Badge>
                        </div>
                        <p className="text-xs text-fg-muted">
                          {c.locationName}{c.district ? `, ${c.district}` : ''}, {c.state} • Requested by{' '}
                          <span className="font-medium text-fg">{c.createdBy?.fullName || 'Unknown'}</span>
                          {c.createdBy?.email ? ` (${c.createdBy.email})` : ''} • {formatRelativeTime(c.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Tooltip content="Edit community fields & rules" position="top">
                          <button
                            type="button"
                            onClick={() => setEditingCommunity(c)}
                            aria-label={`Edit ${c.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-fg-muted hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </Tooltip>
                        <Tooltip content="Approve and publish community" position="top">
                          <button
                            type="button"
                            onClick={() => handleApproval(c._id, 'APPROVED')}
                            aria-label={`Approve ${c.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer transition-colors"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </Tooltip>
                        <Tooltip content="Reject community request" position="top-end">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Reject "${c.name}"?`,
                                description: 'The requester will be notified that their community was not approved.',
                                confirmLabel: 'Reject Community',
                                danger: true,
                                icon: X,
                                onConfirm: () => handleApproval(c._id, 'REJECTED'),
                              })
                            }
                            aria-label={`Reject ${c.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="card-base overflow-visible">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-4 border-b border-border">
                <div>
                  <h2 className="font-display font-semibold text-base text-fg flex items-center gap-2">
                    Pending Community Join Requests
                    {pendingMembershipCount > 0 && (
                      <Badge variant="orange">{pendingMembershipCount} pending</Badge>
                    )}
                  </h2>
                  <p className="text-xs text-fg-muted">Members waiting to join private communities across the platform.</p>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab('pending')}
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  View all requests
                </button>
              </div>
              {pendingMemberships.length === 0 ? (
                <p className="p-6 text-center text-sm text-fg-muted">No pending community join requests.</p>
              ) : (
                <div className="divide-y divide-border">
                  {pendingMemberships.slice(0, 5).map((r) => (
                    <div key={r._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm text-fg">{r.user?.fullName || 'Member'}</p>
                          <Badge variant="orange">JOIN REQUEST</Badge>
                          {r.community?.slug && (
                            <Link
                              to={`/communities/${r.community.slug}/manage`}
                              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              {r.community.name}
                            </Link>
                          )}
                        </div>
                        <p className="text-xs text-fg-muted">
                          {r.user?.email || `@${r.user?.username || 'user'}`} • {r.community?.locationName}{r.community?.state ? `, ${r.community.state}` : ''} • {formatRelativeTime(r.createdAt)}
                        </p>
                        {r.message && <p className="text-xs text-fg-muted italic">“{r.message}”</p>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Tooltip content="Approve join request" position="top">
                          <button
                            type="button"
                            onClick={() => handleMembershipReview(r.community?._id, r._id, 'APPROVED')}
                            aria-label={`Approve ${r.user?.fullName || 'member'} for ${r.community?.name || 'community'}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer transition-colors"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </Tooltip>
                        <Tooltip content="Reject join request" position="top-end">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Reject ${r.user?.fullName}'s request?`,
                                description: `They will be notified that their request to join ${r.community?.name || 'this community'} was not approved.`,
                                confirmLabel: 'Reject Request',
                                danger: true,
                                icon: X,
                                onConfirm: () => handleMembershipReview(r.community?._id, r._id, 'REJECTED'),
                              })
                            }
                            aria-label={`Reject ${r.user?.fullName || 'member'} for ${r.community?.name || 'community'}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {tab === 'pending' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display font-semibold text-base text-fg flex items-center gap-2">
                New Community Approval Requests
                <Badge variant="amber">{pendingCommunityCount}</Badge>
              </h2>
            </div>
            <div className="card-base divide-y divide-border overflow-visible">
            {pendingCommunities.length === 0 ? (
              <p className="p-8 text-center text-sm text-fg-muted">No pending community requests awaiting approval.</p>
            ) : (
              pendingCommunities.map((c) => (
                <div key={c._id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm text-fg">{c.name}</p>
                      <Badge variant="amber">PENDING</Badge>
                      <Badge variant="neutral">{c.type}</Badge>
                      {c.visibility === 'PRIVATE' && <Badge variant="orange">PRIVATE</Badge>}
                    </div>
                    <p className="text-xs text-fg-muted">
                      {c.locationName}{c.district ? `, ${c.district}` : ''}, {c.state}, {c.country} • Requested {formatDate(c.createdAt)}
                    </p>
                    <p className="text-xs text-fg-muted">
                      Requested by <span className="font-semibold text-fg">{c.createdBy?.fullName || 'Unknown'}</span>
                      {c.createdBy?.username ? ` (@${c.createdBy.username})` : ''}
                      {c.createdBy?.email ? ` • ${c.createdBy.email}` : ''}
                    </p>
                    {c.description && (
                      <p className="text-xs text-fg-muted/90 line-clamp-2 pt-0.5">{c.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Tooltip content="Edit community fields & rules" position="top">
                      <button
                        type="button"
                        onClick={() => setEditingCommunity(c)}
                        aria-label={`Edit ${c.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-fg-muted hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    <Tooltip content="Approve and publish community" position="top">
                      <button
                        type="button"
                        onClick={() => handleApproval(c._id, 'APPROVED')}
                        aria-label={`Approve ${c.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer transition-colors"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    <Tooltip content="Reject community request" position="top">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: `Reject "${c.name}"?`,
                            description: 'The requester will be notified that their community was not approved.',
                            confirmLabel: 'Reject Community',
                            danger: true,
                            icon: X,
                            onConfirm: () => handleApproval(c._id, 'REJECTED'),
                          })
                        }
                        aria-label={`Reject ${c.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    <Tooltip content="Delete community" position="top-end">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: `Delete "${c.name}"?`,
                            description: 'This will archive and remove the community from discovery, feeds, and listings.',
                            confirmLabel: 'Delete Community',
                            danger: true,
                            icon: Trash2,
                            onConfirm: () => handleDeleteCommunity(c._id, c.name),
                          })
                        }
                        aria-label={`Delete ${c.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              ))
            )}
          </div>
          <Pagination meta={pendingCommunitiesRes?.meta} onPageChange={(p) => setTabPage('pending', p)} />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display font-semibold text-base text-fg flex items-center gap-2">
                Community Member Join Requests
                <Badge variant="orange">{pendingMembershipCount}</Badge>
              </h2>
            </div>
            <div className="card-base divide-y divide-border overflow-visible">
              {pendingMemberships.length === 0 ? (
                <p className="p-8 text-center text-sm text-fg-muted">No pending community join requests across any community.</p>
              ) : (
                pendingMemberships.map((r) => (
                  <div key={r._id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm text-fg">{r.user?.fullName || 'Member'}</p>
                        <Badge variant="orange">JOIN REQUEST</Badge>
                        {r.community?.slug && (
                          <Link
                            to={`/communities/${r.community.slug}/manage`}
                            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            {r.community.name}
                          </Link>
                        )}
                      </div>
                      <p className="text-xs text-fg-muted">
                        @{r.user?.username || 'user'}{r.user?.email ? ` • ${r.user.email}` : ''}{r.user?.hometown ? ` • From ${r.user.hometown}` : ''} • Requested {formatDate(r.createdAt)}
                      </p>
                      <p className="text-xs text-fg-muted">
                        Target hub: <span className="font-medium text-fg">{r.community?.name}</span> ({r.community?.locationName}{r.community?.state ? `, ${r.community.state}` : ''})
                      </p>
                      {r.message && <p className="text-xs text-fg-muted italic pt-0.5">“{r.message}”</p>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Tooltip content="Approve join request" position="top">
                        <button
                          type="button"
                          onClick={() => handleMembershipReview(r.community?._id, r._id, 'APPROVED')}
                          aria-label={`Approve ${r.user?.fullName || 'member'} for ${r.community?.name || 'community'}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer transition-colors"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </Tooltip>
                      <Tooltip content="Reject join request" position="top-end">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Reject ${r.user?.fullName}'s request?`,
                              description: `They will be notified that their request to join ${r.community?.name || 'this community'} was not approved.`,
                              confirmLabel: 'Reject Request',
                              danger: true,
                              icon: X,
                              onConfirm: () => handleMembershipReview(r.community?._id, r._id, 'REJECTED'),
                            })
                          }
                          aria-label={`Reject ${r.user?.fullName || 'member'} for ${r.community?.name || 'community'}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                ))
              )}
            </div>
            <Pagination meta={pendingMembershipsRes?.meta} onPageChange={(p) => setTabPage('pendingMemberships', p)} />
          </div>
        </div>
      )}

      {tab === 'approvals' && (
        <div className="space-y-4">
          <div className="card-base divide-y divide-border overflow-visible">
            {communities.length === 0 ? (
              <p className="p-8 text-center text-sm text-fg-muted">No communities found.</p>
            ) : (
              communities.map((c) => (
                <div key={c._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm text-fg">{c.name}</p>
                      <Badge variant={c.approvalStatus === 'APPROVED' ? 'emerald' : c.approvalStatus === 'PENDING' ? 'amber' : 'red'}>
                        {c.approvalStatus}
                      </Badge>
                      <Badge variant="neutral">{c.type}</Badge>
                    </div>
                    <p className="text-xs text-fg-muted mt-0.5">
                      {c.locationName}, {c.state} • Created by {c.createdBy?.fullName} • {c.memberCount} members
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Tooltip content="Edit community fields & rules" position="left">
                      <button
                        type="button"
                        onClick={() => setEditingCommunity(c)}
                        aria-label={`Edit ${c.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-fg-muted hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 cursor-pointer transition-colors"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    {c.approvalStatus !== 'APPROVED' && (
                      <Tooltip content="Approve and publish community" position="left">
                        <button
                          type="button"
                          onClick={() => handleApproval(c._id, 'APPROVED')}
                          aria-label={`Approve ${c.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer transition-colors"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    )}
                    {c.approvalStatus === 'PENDING' && (
                      <Tooltip content="Reject community request" position="top">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Reject "${c.name}"?`,
                              description: 'The requester will be notified that their community was not approved.',
                              confirmLabel: 'Reject Community',
                              danger: true,
                              icon: X,
                              onConfirm: () => handleApproval(c._id, 'REJECTED'),
                            })
                          }
                          aria-label={`Reject ${c.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    )}
                    <Tooltip content="Delete community" position="top-end">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: `Delete "${c.name}"?`,
                            description: 'This will archive and remove the community from discovery, feeds, and listings.',
                            confirmLabel: 'Delete Community',
                            danger: true,
                            icon: Trash2,
                            onConfirm: () => handleDeleteCommunity(c._id, c.name),
                          })
                        }
                        aria-label={`Delete ${c.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              ))
            )}
          </div>
          <Pagination meta={communitiesRes?.meta} onPageChange={(p) => setTabPage('approvals', p)} />
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="card-base overflow-x-auto pb-36">
            <table className="w-full min-w-[680px] text-sm text-left">
              <thead className="border-b border-border bg-surface-muted/60 text-xs uppercase text-fg-muted">
                <tr>
                  <th className="p-3.5">User</th>
                  <th className="p-3.5">Hometown</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="p-3.5">
                      <p className="font-semibold text-fg">{u.fullName}</p>
                      <p className="text-xs text-fg-muted">{u.email}</p>
                    </td>
                    <td className="p-3.5 text-xs text-fg-muted">{u.hometown || '—'}</td>
                    <td className="p-3.5">
                      <div className="w-44">
                        <CustomSelect
                          size="sm"
                          value={u.role}
                          onChange={(val) => handleUserRole(u._id, val)}
                          options={[
                            { value: 'USER', label: 'USER' },
                            { value: 'MODERATOR', label: 'MODERATOR' },
                            { value: 'COMMUNITY_ADMIN', label: 'COMMUNITY ADMIN' },
                            { value: 'SUPER_ADMIN', label: 'SUPER ADMIN' },
                          ]}
                        />
                      </div>
                    </td>
                    <td className="p-3.5">
                      <Badge variant={u.accountStatus === 'ACTIVE' ? 'emerald' : 'red'}>{u.accountStatus}</Badge>
                    </td>
                    <td className="p-3.5 text-right">
                      <Tooltip
                        content={u.accountStatus === 'ACTIVE' ? 'Suspend this account' : 'Reactivate this account'}
                        position="left"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const suspending = u.accountStatus === 'ACTIVE';
                            setConfirmState({
                              title: suspending ? `Suspend ${u.fullName}?` : `Reactivate ${u.fullName}?`,
                              description: suspending
                                ? 'Their active sessions will be revoked and they cannot log in until reactivated.'
                                : 'They will regain normal access to Hometown Hub.',
                              confirmLabel: suspending ? 'Suspend User' : 'Reactivate User',
                              danger: suspending,
                              icon: suspending ? Ban : UserCheck,
                              onConfirm: () => handleUserStatus(u._id, suspending ? 'SUSPENDED' : 'ACTIVE'),
                            });
                          }}
                          aria-label={u.accountStatus === 'ACTIVE' ? `Suspend ${u.fullName}` : `Reactivate ${u.fullName}`}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface cursor-pointer transition-colors ${
                            u.accountStatus === 'ACTIVE'
                              ? 'text-orange-600 hover:bg-orange-50 hover:border-orange-300 dark:hover:bg-orange-950/30'
                              : 'text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 dark:text-emerald-400 dark:hover:bg-emerald-950/30'
                          }`}
                        >
                          {u.accountStatus === 'ACTIVE' ? (
                            <Ban className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </button>
                      </Tooltip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={usersRes?.meta} onPageChange={(p) => setTabPage('users', p)} />
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="card-base divide-y divide-border overflow-visible">
            {reports.length === 0 ? (
              <p className="p-8 text-center text-sm text-fg-muted">No reports found.</p>
            ) : (
              reports.map((r) => (
                <div key={r._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="orange">{r.entityType}</Badge>
                      <Badge variant="red">{r.reason}</Badge>
                      <Badge variant="neutral">{r.status}</Badge>
                    </div>
                    <p className="text-xs text-fg mt-1">{r.description || 'No description'}</p>
                  </div>
                  {(r.status === 'PENDING' || r.status === 'UNDER_REVIEW') ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Tooltip content="Soft-hide reported content" position="left">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Hide reported content?',
                              description: 'This will soft-hide the item from public feeds and mark the report resolved.',
                              confirmLabel: 'Hide Content',
                              danger: true,
                              icon: EyeOff,
                              onConfirm: () => handleReport(r._id, 'RESOLVED', 'HIDE_CONTENT'),
                            })
                          }
                          aria-label="Hide reported content"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white hover:bg-orange-500 cursor-pointer transition-colors"
                        >
                          <EyeOff className="h-4 w-4" />
                        </button>
                      </Tooltip>
                      <Tooltip content="Dismiss this report" position="left">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Dismiss this report?',
                              description: 'The report will be closed with no moderation action taken.',
                              confirmLabel: 'Dismiss Report',
                              danger: false,
                              icon: XCircle,
                              onConfirm: () => handleReport(r._id, 'DISMISSED', 'DISMISSED'),
                            })
                          }
                          aria-label="Dismiss report"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-fg-muted hover:text-red-600 hover:bg-red-50 hover:border-red-300 dark:hover:bg-red-950/30 cursor-pointer transition-colors"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    </div>
                  ) : (
                    <Badge variant={r.status === 'RESOLVED' ? 'emerald' : 'neutral'}>
                      {r.status}
                    </Badge>
                  )}
                </div>
              ))
            )}
          </div>
          <Pagination meta={reportsRes?.meta} onPageChange={(p) => setTabPage('reports', p)} />
        </div>
      )}

      {tab === 'categories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
            <span className="font-medium text-fg">Scope colors:</span>
            {Object.entries(CATEGORY_SCOPE_COLORS).map(([scope, hex]) => (
              <span
                key={scope}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold"
                style={{ backgroundColor: `${hex}1A`, borderColor: `${hex}55`, color: hex }}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hex }} />
                {scope}
              </span>
            ))}
          </div>

          <form onSubmit={createCategory} className="card-base p-4 flex flex-wrap gap-3 items-center">
            <input required value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="Category name" className="input-field !w-full sm:!w-56" />
            <div className="w-full sm:w-44">
              <CustomSelect
                size="sm"
                value={newCat.scope}
                onChange={(val) => setNewCat({ ...newCat, scope: val })}
                options={Object.entries(CATEGORY_SCOPE_COLORS).map(([scope]) => ({
                  value: scope,
                  label: scope,
                }))}
              />
            </div>
            <button type="submit" className="btn-primary !py-2 !text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Category
            </button>
          </form>

          <div className="flex flex-wrap gap-2.5">
            {categories?.map((c) => {
              const color = CATEGORY_SCOPE_COLORS[c.scope] || CATEGORY_SCOPE_COLORS.GENERAL;
              return (
                <div
                  key={c._id}
                  className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-shadow hover:shadow-sm"
                  style={{
                    backgroundColor: `${color}1A`,
                    borderColor: `${color}55`,
                    color,
                  }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-[10px] opacity-80 uppercase tracking-wide">({c.scope})</span>
                  <Tooltip content={`Delete ${c.name}`}>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: `Delete "${c.name}" category?`,
                          description: 'Existing posts and communities keep their saved label, but it will no longer appear in pickers.',
                          confirmLabel: 'Delete Category',
                          danger: true,
                          icon: Trash2,
                          onConfirm: () => deleteCategory(c._id, c.name),
                        })
                      }
                      aria-label={`Delete ${c.name}`}
                      className="ml-0.5 rounded-full p-0.5 opacity-70 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </Tooltip>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'posts' && (
        <div className="space-y-4">
          <div className="card-base divide-y divide-border overflow-hidden">
            {allPosts.length === 0 ? (
              <p className="p-8 text-center text-sm text-fg-muted">No posts found.</p>
            ) : (
              allPosts.map((p) => (
                <div key={p._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={p.moderationStatus === 'ACTIVE' ? 'emerald' : 'red'}>{p.moderationStatus}</Badge>
                      <Badge variant="neutral">{p.postType}</Badge>
                      {p.community?.name && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{p.community.name}</span>}
                    </div>
                    <p className="font-semibold text-sm text-fg mt-1 truncate">{p.title || p.content.slice(0, 70)}</p>
                    <p className="text-xs text-fg-muted">
                      By {p.author?.fullName} • {p.likeCount} likes • {p.commentCount} comments • {formatRelativeTime(p.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
          <Pagination meta={postsRes?.meta} onPageChange={(p) => setTabPage('posts', p)} />
        </div>
      )}

      {tab === 'events' && (
        <div className="space-y-4">
          <div className="card-base divide-y divide-border overflow-hidden">
            {allEvents.length === 0 ? (
              <p className="p-8 text-center text-sm text-fg-muted">No events found.</p>
            ) : (
              allEvents.map((ev) => (
                <div key={ev._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={ev.status === 'UPCOMING' ? 'emerald' : ev.status === 'CANCELLED' ? 'red' : 'neutral'}>{ev.status}</Badge>
                      <Badge variant="orange">{ev.category}</Badge>
                    </div>
                    <p className="font-semibold text-sm text-fg mt-1">{ev.title}</p>
                    <p className="text-xs text-fg-muted">
                      {ev.community?.name} • {formatDate(ev.eventDate)} • {ev.participantCount}/{ev.maxParticipants} registered
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
          <Pagination meta={eventsRes?.meta} onPageChange={(p) => setTabPage('events', p)} />
        </div>
      )}

      {tab === 'logs' && (
        <div className="space-y-4">
          <div className="card-base divide-y divide-border overflow-hidden">
            {logs.length === 0 ? (
              <p className="p-8 text-center text-sm text-fg-muted">No activity logs found.</p>
            ) : (
              logs.map((l) => (
                <div key={l._id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <div>
                    <span className="font-semibold text-fg">{l.action}</span>
                    <span className="text-fg-muted"> • by {l.actor?.fullName || 'System'}</span>
                  </div>
                  <span className="text-fg-muted shrink-0">{formatRelativeTime(l.createdAt)}</span>
                </div>
              ))
            )}
          </div>
          <Pagination meta={logsRes?.meta} onPageChange={(p) => setTabPage('logs', p)} />
        </div>
      )}

      <EditCommunityModal
        open={Boolean(editingCommunity)}
        community={editingCommunity}
        onClose={() => setEditingCommunity(null)}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-pending-communities'] });
          queryClient.invalidateQueries({ queryKey: ['admin-communities'] });
          queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
          queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
        }}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={runConfirmedAction}
        loading={confirmBusy}
        danger={confirmState?.danger}
        icon={confirmState?.icon}
        title={confirmState?.title || 'Confirm action'}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
      />
    </div>
  );
}
