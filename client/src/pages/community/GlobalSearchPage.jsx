import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import api from '../../services/api.js';
import CommunityCard from '../../components/cards/CommunityCard.jsx';
import EventCard from '../../components/cards/EventCard.jsx';
import PostCard from '../../components/posts/PostCard.jsx';
import { Avatar, EmptyState, Spinner } from '../../components/common/UI.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';

export default function GlobalSearchPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const debounced = useDebounce(q, 300);

  const { data, isLoading } = useQuery({
    queryKey: ['global-search', debounced],
    queryFn: async () => (await api.get(`/search?q=${encodeURIComponent(debounced)}&limit=8`)).data.data,
  });

  const handleChange = (val) => {
    setQ(val);
    setParams(val ? { q: val } : {});
  };

  const totalResults =
    (data?.counts?.communities || 0) +
    (data?.counts?.posts || 0) +
    (data?.counts?.events || 0) +
    (data?.counts?.users || 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="relative">
        <Search className="h-5 w-5 text-fg-muted absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={q}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Search communities, posts, events, locations, or members..."
          className="input-field !pl-12 !py-3.5 !text-base"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : totalResults === 0 ? (
        <EmptyState icon={Search} title="No results found" description="Try searching by village name, district, topic, or username." />
      ) : (
        <div className="space-y-8">
          {data?.communities?.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-fg">Communities ({data.communities.length})</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {data.communities.map((c) => <CommunityCard key={c._id} community={c} />)}
              </div>
            </section>
          )}

          {data?.events?.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-fg">Events ({data.events.length})</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {data.events.map((ev) => <EventCard key={ev._id} event={ev} />)}
              </div>
            </section>
          )}

          {data?.users?.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-fg">People ({data.users.length})</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.users.map((u) => (
                  <div key={u._id} className="card-base p-4 flex items-center gap-3">
                    <Avatar src={u.profileImage?.url} name={u.fullName} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-fg truncate">{u.fullName}</p>
                      <p className="text-xs text-fg-muted truncate">@{u.username}{u.hometown ? ` • ${u.hometown}` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data?.posts?.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-fg">Posts ({data.posts.length})</h2>
              <div className="space-y-4 max-w-3xl">
                {data.posts.map((p) => <PostCard key={p._id} post={p} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
