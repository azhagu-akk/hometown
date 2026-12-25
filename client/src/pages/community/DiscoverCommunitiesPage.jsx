import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Plus, Search } from 'lucide-react';
import api from '../../services/api.js';
import CommunityCard from '../../components/cards/CommunityCard.jsx';
import { EmptyState, Pagination, SkeletonCard } from '../../components/common/UI.jsx';
import { CustomSelect } from '../../components/common/Controls.jsx';
import { COMMUNITY_TYPES, INDIAN_STATES } from '../../constants/index.js';
import { useDebounce } from '../../hooks/useDebounce.js';

export default function DiscoverCommunitiesPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const communityCtaLabel = isSuperAdmin ? 'Create Community' : 'Request Community';
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [type, setType] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: ['communities', debouncedSearch, type, state, district, sort, page],
    queryFn: async () => {
      const qs = new URLSearchParams({ page, limit: 50, sort });
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (type) qs.set('type', type);
      if (state) qs.set('state', state);
      if (district) qs.set('district', district);
      return (await api.get(`/communities?${qs.toString()}`)).data;
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-fg">Discover Communities</h1>
          <p className="text-sm text-fg-muted">Find your village, town, city, or district hub.</p>
        </div>
        {isAuthenticated && (
          <Link to="/communities/new" className="btn-primary !text-xs">
            <Plus className="h-4 w-4" /> {communityCtaLabel}
          </Link>
        )}
      </div>

      <div className="card-base p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search hometown name..."
            className="input-field !pl-9"
          />
        </div>
        <CustomSelect
          value={type}
          onChange={(val) => { setType(val); setPage(1); }}
          options={[
            { value: '', label: 'All Types' },
            ...COMMUNITY_TYPES,
          ]}
        />
        <CustomSelect
          value={state}
          onChange={(val) => { setState(val); setPage(1); }}
          options={[
            { value: '', label: 'All States' },
            ...INDIAN_STATES.map((s) => ({ value: s, label: s })),
          ]}
          searchable
        />
        <input
          type="text"
          value={district}
          onChange={(e) => { setDistrict(e.target.value); setPage(1); }}
          placeholder="Filter district..."
          className="input-field"
        />
      </div>

      <div className="flex justify-end">
        <div className="w-44">
          <CustomSelect
            size="sm"
            align="right"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'recent', label: 'Recently Updated' },
              { value: 'popular', label: 'Most Popular' },
              { value: 'active', label: 'Most Active' },
              { value: 'newest', label: 'Recently Created' },
              { value: 'name', label: 'Alphabetical' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : data?.data?.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No matching communities found"
          description="Try broadening your search filters or request to launch this hometown community!"
          action={
            isAuthenticated && (
              <Link to="/communities/new" className="btn-primary !text-xs">
                Request Community
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.data.map((c) => <CommunityCard key={c._id} community={c} />)}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
