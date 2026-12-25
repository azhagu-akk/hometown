import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Plus } from 'lucide-react';
import api from '../../services/api.js';
import EventCard from '../../components/cards/EventCard.jsx';
import { EmptyState, Pagination, SkeletonCard } from '../../components/common/UI.jsx';

export default function MyEventsPage() {
  const [type, setType] = useState('registered');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['my-events-page', type, page],
    queryFn: async () => (await api.get(`/events/my?type=${type}&page=${page}&limit=50`)).data,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg">My Events</h1>
          <p className="text-sm text-fg-muted">Track events you are attending or hosting.</p>
        </div>
        <Link to="/events/new" className="btn-warm !text-xs">
          <Plus className="h-4 w-4" /> Host Event
        </Link>
      </div>

      <div className="flex gap-2">
        {[
          { id: 'registered', label: 'Registered Events' },
          { id: 'organized', label: 'Hosted by Me' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => { setType(tab.id); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              type === tab.id ? 'bg-emerald-800 text-white' : 'bg-surface border border-border text-fg-muted hover:text-fg'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : data?.data?.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={type === 'registered' ? 'No registered events yet' : 'You have not hosted any events'}
          description="Explore upcoming hometown gatherings or create a new event for your community."
          action={<Link to="/events" className="btn-primary !text-xs">Explore Events</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {data.data.map((ev) => <EventCard key={ev._id} event={ev} />)}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
