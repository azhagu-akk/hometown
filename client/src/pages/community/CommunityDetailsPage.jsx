import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Calendar,
  Flag,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import api from '../../services/api.js';
import PostComposer from '../../components/posts/PostComposer.jsx';
import PostCard from '../../components/posts/PostCard.jsx';
import EventCard from '../../components/cards/EventCard.jsx';
import ReportModal from '../../components/modals/ReportModal.jsx';
import EditCommunityModal from '../../components/modals/EditCommunityModal.jsx';
import { Avatar, Badge, ConfirmModal, EmptyState, PageLoader, Pagination, Tooltip } from '../../components/common/UI.jsx';
import { CategoryBadge } from '../../components/common/CategoryUI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function CommunityDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [tab, setTab] = useState('posts');
  const [postPage, setPostPage] = useState(1);
  const [eventPage, setEventPage] = useState(1);
  const [memberPage, setMemberPage] = useState(1);
  const [reportOpen, setReportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const { data: community, isLoading, error } = useQuery({
    queryKey: ['community', slug],
    queryFn: async () => (await api.get(`/communities/${slug}`)).data.data,
  });

  const { data: postsRes } = useQuery({
    queryKey: ['community-posts', community?._id, postPage],
    enabled: Boolean(community?._id && tab === 'posts'),
    queryFn: async () => (await api.get(`/posts?community=${community._id}&page=${postPage}&limit=50`)).data,
  });

  const { data: eventsRes } = useQuery({
    queryKey: ['community-events', community?._id, eventPage],
    enabled: Boolean(community?._id && tab === 'events'),
    queryFn: async () => (await api.get(`/events?community=${community._id}&page=${eventPage}&limit=50`)).data,
  });

  const { data: membersRes } = useQuery({
    queryKey: ['community-members', community?._id, memberPage],
    enabled: Boolean(community?._id && tab === 'members'),
    queryFn: async () => (await api.get(`/communities/${community._id}/members?page=${memberPage}&limit=50`)).data,
  });

  const postsData = postsRes?.data;
  const eventsData = eventsRes?.data;
  const membersData = membersRes?.data;

  if (isLoading) return <PageLoader />;
  if (error || !community) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <EmptyState
          icon={MapPin}
          title="Community not found"
          description="This community may still be awaiting approval or does not exist."
          action={<Link to="/discover" className="btn-primary !text-xs">Discover Communities</Link>}
        />
      </div>
    );
  }

  const membership = community.myMembership;
  const isMember = membership?.status === 'APPROVED';
  const isPending = membership?.status === 'PENDING';
  const isAdmin =
    user?.role === 'SUPER_ADMIN' ||
    membership?.role === 'ADMIN' ||
    community.admins?.some((a) => String(a._id || a) === String(user?._id));

  const handleJoin = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/communities/${community._id}/join`);
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['community', slug] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleLeave = async () => {
    setLeaving(true);
    try {
      await api.post(`/communities/${community._id}/leave`);
      toast.success('Left community');
      setLeaveOpen(false);
      queryClient.invalidateQueries({ queryKey: ['community', slug] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLeaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
      {/* Header card */}
      <div className="card-base overflow-hidden">
        {/* Clean responsive cover banner */}
        <div className="h-32 sm:h-48 lg:h-56 bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-700 relative">
          {community.coverImage?.url && (
            <img
              src={community.coverImage.url}
              alt={community.name}
              className="w-full h-full object-cover opacity-90"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />

          <div className="absolute top-3 left-3 sm:top-4 sm:left-5 flex items-center gap-1.5 flex-wrap max-w-[calc(100%-5rem)]">
            <Badge variant="emerald" className="!bg-white/95 !text-emerald-900 shadow-sm">
              {community.type}
            </Badge>
            {community.visibility === 'PRIVATE' && (
              <Badge variant="orange" className="!bg-orange-500 !text-white shadow-sm">
                <Lock className="h-3 w-3" /> Private
              </Badge>
            )}
            {community.approvalStatus !== 'APPROVED' && (
              <Badge variant="amber" className="shadow-sm">{community.approvalStatus}</Badge>
            )}
          </div>

          {isAuthenticated && (
            <Tooltip content="Report this community" position="left">
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                aria-label="Report community"
                className="absolute top-3 right-3 sm:top-4 sm:right-5 p-2 rounded-xl bg-black/35 hover:bg-black/55 text-white backdrop-blur-sm cursor-pointer transition-colors"
              >
                <Flag className="h-4 w-4" />
              </button>
            </Tooltip>
          )}
        </div>

        {/* Identity & action bar below cover (never clips on mobile/tablet!) */}
        <div className="px-4 sm:px-6 pt-3 pb-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex items-start sm:items-end gap-3 sm:gap-4 min-w-0">
              {community.profileImage?.url ? (
                <img
                  src={community.profileImage.url}
                  alt={`${community.name} emblem`}
                  className="-mt-10 sm:-mt-14 relative z-10 h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover ring-4 ring-surface shadow-md shrink-0 bg-surface"
                />
              ) : (
                <div className="-mt-10 sm:-mt-14 relative z-10 h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-gradient-to-br from-emerald-800 to-teal-600 text-white ring-4 ring-surface shadow-md shrink-0 flex items-center justify-center font-display text-2xl sm:text-3xl font-bold">
                  {(community.name || 'C').charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 pt-0.5 space-y-1">
                <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-fg leading-tight break-words">
                  {community.name}
                </h1>
                <p className="text-xs sm:text-sm text-fg-muted flex items-start sm:items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
                  <span className="break-words">
                    {community.locationName}
                    {community.district ? `, ${community.district}` : ''}, {community.state}, {community.country}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto md:justify-end shrink-0">
              {isAdmin && (
                <>
                  <Tooltip content="Edit community details & rules">
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="btn-secondary !py-2 !px-3.5 !text-xs flex-1 sm:flex-none"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                  </Tooltip>
                  <Tooltip content="Open member & request management">
                    <Link
                      to={`/communities/${community.slug}/manage`}
                      className="btn-secondary !py-2 !px-3.5 !text-xs flex-1 sm:flex-none"
                    >
                      <Settings className="h-4 w-4" /> Manage Hub
                    </Link>
                  </Tooltip>
                </>
              )}
              {isMember ? (
                <Tooltip content="Leave this community">
                  <button
                    type="button"
                    onClick={() => setLeaveOpen(true)}
                    className="btn-secondary !py-2 !px-3.5 !text-xs flex-1 sm:flex-none"
                  >
                    <LogOut className="h-4 w-4" /> Leave
                  </button>
                </Tooltip>
              ) : isPending ? (
                <Badge variant="amber" className="!py-2 !px-3">Request Pending</Badge>
              ) : (
                <Tooltip content={community.visibility === 'PRIVATE' ? 'Send a join request' : 'Join this community'}>
                  <button
                    type="button"
                    onClick={handleJoin}
                    className="btn-warm !py-2 !px-4 !text-xs w-full sm:w-auto"
                  >
                    <UserPlus className="h-4 w-4" />
                    {community.visibility === 'PRIVATE' ? 'Request to Join' : 'Join Community'}
                  </button>
                </Tooltip>
              )}
            </div>
          </div>
        </div>

        {/* Stats + Tabs bar */}
        <div className="px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-t border-border bg-surface-muted/30">
          <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm flex-wrap">
            <span>
              <strong className="text-fg">{community.memberCount}</strong>{' '}
              <span className="text-fg-muted">Members</span>
            </span>
            <span>
              <strong className="text-fg">{community.postCount}</strong>{' '}
              <span className="text-fg-muted">Posts</span>
            </span>
            <span>
              <strong className="text-fg">{community.upcomingEventCount ?? 0}</strong>{' '}
              <span className="text-fg-muted">Upcoming Events</span>
            </span>
          </div>

          <div className="flex items-center gap-1 bg-surface-muted rounded-xl p-1 overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'posts', label: 'Feed' },
              { id: 'events', label: 'Events' },
              { id: 'members', label: 'Members' },
              { id: 'about', label: 'About & Rules' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 flex-1 sm:flex-none ${
                  tab === t.id ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {tab === 'posts' && (
            <>
              {isMember && community.approvalStatus === 'APPROVED' && (
                <PostComposer
                  defaultCommunityId={community._id}
                  onCreated={() => queryClient.invalidateQueries({ queryKey: ['community-posts', community._id] })}
                />
              )}
              {postsData?.length === 0 ? (
                <EmptyState icon={Users} title="No posts in this hub yet" description="Be the first neighbor to share an update!" />
              ) : (
                postsData?.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    onDeleted={() => queryClient.invalidateQueries({ queryKey: ['community-posts', community._id] })}
                  />
                ))
              )}
              <Pagination meta={postsRes?.meta} onPageChange={setPostPage} />
            </>
          )}

          {tab === 'events' && (
            <div className="space-y-4">
              {isMember && (
                <div className="flex justify-end">
                  <Link to={`/events/new?community=${community._id}`} className="btn-primary !text-xs">
                    <Calendar className="h-4 w-4" /> Create Event
                  </Link>
                </div>
              )}
              {eventsData?.length === 0 ? (
                <EmptyState icon={Calendar} title="No events scheduled" description="Host a gathering, festival, or meetup for your hometown!" />
              ) : (
                <div className="grid sm:grid-cols-2 gap-5">
                  {eventsData?.map((ev) => <EventCard key={ev._id} event={ev} />)}
                </div>
              )}
              <Pagination meta={eventsRes?.meta} onPageChange={setEventPage} />
            </div>
          )}

          {tab === 'members' && (
            <div className="space-y-4">
              <div className="card-base divide-y divide-border overflow-hidden">
                {membersData?.map((m) => (
                  <div key={m._id} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={m.user?.profileImage?.url} name={m.user?.fullName} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-fg truncate">{m.user?.fullName}</p>
                        <p className="text-xs text-fg-muted truncate">
                          @{m.user?.username}
                          {m.user?.currentCity ? ` • Lives in ${m.user.currentCity}` : ''}
                        </p>
                      </div>
                    </div>
                    <Badge variant={m.role === 'ADMIN' ? 'orange' : m.role === 'MODERATOR' ? 'blue' : 'neutral'}>
                      {m.role}
                    </Badge>
                  </div>
                ))}
              </div>
              <Pagination meta={membersRes?.meta} onPageChange={setMemberPage} />
            </div>
          )}

          {tab === 'about' && (
            <div className="card-base p-6 space-y-5">
              <div>
                <h2 className="font-display font-semibold text-lg text-fg mb-2">About this community</h2>
                <p className="text-sm text-fg-muted leading-relaxed whitespace-pre-wrap">{community.description}</p>
              </div>
              {community.rules?.length > 0 && (
                <div className="pt-4 border-t border-border space-y-3">
                  <h3 className="font-display font-semibold text-base text-fg flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-700" /> Community Rules
                  </h3>
                  {community.rules.map((r, i) => (
                    <div key={i} className="rounded-xl bg-surface-muted p-3.5">
                      <p className="text-sm font-semibold text-fg">{i + 1}. {r.title}</p>
                      {r.description && <p className="text-xs text-fg-muted mt-0.5">{r.description}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="card-base p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-fg">About</h3>
            <p className="text-xs text-fg-muted leading-relaxed line-clamp-4">{community.description}</p>
            {community.categories?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {community.categories.map((cat) => <CategoryBadge key={cat} name={cat} />)}
              </div>
            )}
          </div>

          <div className="card-base p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-fg">Community Admins</h3>
            <div className="space-y-2.5">
              {community.admins?.map((admin) => (
                <div key={admin._id} className="flex items-center gap-2.5">
                  <Avatar src={admin.profileImage?.url} name={admin.fullName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-fg truncate">{admin.fullName}</p>
                    <p className="text-[11px] text-fg-muted truncate">@{admin.username}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        entityType="COMMUNITY"
        entityId={community._id}
        communityId={community._id}
      />

      <EditCommunityModal
        open={editOpen}
        community={community}
        onClose={() => setEditOpen(false)}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ['community', slug] })}
      />

      <ConfirmModal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        onConfirm={handleLeave}
        loading={leaving}
        danger
        icon={LogOut}
        title={`Leave ${community.name}?`}
        description="You can rejoin anytime, though private communities require admin approval again."
        confirmLabel="Leave Community"
      />
    </div>
  );
}
