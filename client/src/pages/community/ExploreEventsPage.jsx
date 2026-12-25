import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Plus, Search } from 'lucide-react';
import api from '../../services/api.js';
import EventCard from '../../components/cards/EventCard.jsx';
import { EmptyState, Pagination, SkeletonCard } from '../../components/common/UI.jsx';
import { CustomSelect } from '../../components/common/Controls.jsx';
import { useCategories } from '../../hooks/useCategories.js';
import { useDebounce } from '../../hooks/useDebounce.js';

export default function ExploreEventsPage() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { eventCategories } = useCategories();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [timeframe, setTimeframe] = useState('upcoming');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: ['events', debouncedSearch, category, timeframe, page],
    queryFn: async () => {
      const qs = new URLSearchParams({ page, limit: 50, timeframe });
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (category) qs.set('category', category);
      return (await api.get(`/events?${qs.toString()}`)).data;
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-fg">Community Events</h1>
          <p className="text-sm text-fg-muted">Cultural festivals, sports meets, blood camps, and local gatherings.</p>
        </div>
        {isAuthenticated && (
          <Link to="/events/new" className="btn-warm !text-xs">
            <Plus className="h-4 w-4" /> Create Event
          </Link>
        )}
      </div>

      <div className="card-base p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="h-4 w-4 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search events by title, venue, or city..."
            className="input-field !pl-9"
          />
        </div>
        <CustomSelect
          value={category}
          onChange={(val) => { setCategory(val); setPage(1); }}
          options={[
            { value: '', label: 'All Categories' },
            ...eventCategories.map((c) => ({ value: c, label: c })),
          ]}
          searchable
        />
        <CustomSelect
          value={timeframe}
          onChange={(val) => { setTimeframe(val); setPage(1); }}
          options={[
            { value: 'upcoming', label: 'Upcoming Events' },
            { value: 'past', label: 'Past & Cancelled' },
            { value: '', label: 'All Events' },
          ]}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : data?.data?.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events found"
          description="Try another filter or create the next celebration for your hometown!"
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
