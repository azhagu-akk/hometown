import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bell, Calendar, Compass, MapPin, MessageSquare, Plus, Users } from 'lucide-react';
import api from '../../services/api.js';
import StatCard from '../../components/cards/StatCard.jsx';
import CommunityCard from '../../components/cards/CommunityCard.jsx';
import EventCard from '../../components/cards/EventCard.jsx';
import { SkeletonCard, Tooltip } from '../../components/common/UI.jsx';

export default function DashboardOverview() {
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);

  const { data: myComms } = useQuery({
    queryKey: ['my-communities'],
    queryFn: async () => (await api.get('/communities?mine=true&limit=50')).data.data,
  });

  const { data: recommended, isLoading: recLoading } = useQuery({
    queryKey: ['recommended-communities'],
    queryFn: async () => (await api.get('/communities/recommendations?limit=6')).data.data,
  });

  const { data: myEvents } = useQuery({
    queryKey: ['my-events'],
    queryFn: async () => (await api.get('/events/my?limit=50')).data.data,
  });

  const { data: feedData } = useQuery({
    queryKey: ['overview-feed'],
    queryFn: async () => (await api.get('/posts/feed?limit=50')).data.data,
  });

  return (
    <div className="space-y-8">
      <div className="card-base p-5 sm:p-8 bg-gradient-to-r from-emerald-900 to-teal-800 text-white border-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-emerald-200 uppercase tracking-wider">Welcome home</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Hello, {user?.fullName?.split(' ')[0]}!
          </h1>
          <p className="text-sm text-emerald-100/90 flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-orange-300 shrink-0" />
            {user?.hometown
              ? `Roots in ${user.hometown}${user.state ? `, ${user.state}` : ''}`
              : 'Add your hometown in Profile to get personalized community matches.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Tooltip content="View latest hometown posts">
            <Link to="/feed" className="btn-warm !text-xs">
              <MessageSquare className="h-4 w-4" /> Open Feed
            </Link>
          </Tooltip>
          <Tooltip content={user?.role === 'SUPER_ADMIN' ? 'Create and publish a community' : 'Request a new hometown community'}>
            <Link
              to="/communities/new"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Plus className="h-4 w-4" /> {user?.role === 'SUPER_ADMIN' ? 'Create Community' : 'Request Community'}
            </Link>
          </Tooltip>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="My Communities" value={myComms?.length ?? 0} subtitle="Joined & created" accent="emerald" />
        <StatCard icon={Calendar} label="Upcoming RSVPs" value={myEvents?.length ?? 0} subtitle="Events you registered for" accent="orange" />
        <StatCard icon={MessageSquare} label="Feed Updates" value={feedData?.length ?? 0} subtitle="Recent posts in your hubs" accent="blue" />
        <StatCard icon={Bell} label="Unread Alerts" value={unreadCount} subtitle="Real-time notifications" accent="amber" />
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-fg">Recommended for Your Roots</h2>
          <Tooltip content="Browse all communities">
            <Link to="/discover" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0">
              Explore all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Tooltip>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {recLoading ? (
            Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
          ) : recommended?.length > 0 ? (
            recommended.map((c) => <CommunityCard key={c._id} community={c} showReason />)
          ) : (
            <div className="sm:col-span-2 lg:col-span-3 card-base p-6 text-sm text-fg-muted flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2">
                <Compass className="h-4 w-4 text-emerald-700" /> No approved communities available yet.
              </span>
              <Link to="/discover" className="btn-secondary !text-xs">Browse directory</Link>
            </div>
          )}
        </div>
      </section>

      {myEvents?.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg sm:text-xl font-bold text-fg">Your Registered Events</h2>
            <Tooltip content="View all your events">
              <Link to="/my-events" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0">
                Manage all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Tooltip>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {myEvents.slice(0, 4).map((ev) => <EventCard key={ev._id} event={ev} />)}
          </div>
        </section>
      )}
    </div>
  );
}
