import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import api from '../../services/api.js';
import PostComposer from '../../components/posts/PostComposer.jsx';
import PostCard from '../../components/posts/PostCard.jsx';
import { EmptyState, Pagination, SkeletonCard } from '../../components/common/UI.jsx';
import { CustomSelect } from '../../components/common/Controls.jsx';
import { POST_TYPES } from '../../constants/index.js';
import { useCategories } from '../../hooks/useCategories.js';

export default function HomeFeedPage() {
  const queryClient = useQueryClient();
  const { postCategories } = useCategories();
  const [sort, setSort] = useState('latest');
  const [category, setCategory] = useState('');
  const [postTypeFilter, setPostTypeFilter] = useState('');
  const [scope, setScope] = useState('all');
  const [page, setPage] = useState(1);

  const { data: myComms } = useQuery({
    queryKey: ['joined-communities-for-post'],
    queryFn: async () => {
      const res = await api.get('/communities?mine=true&limit=50');
      return (res.data.data || []).filter((c) => c.approvalStatus === 'APPROVED');
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['feed-posts', scope, sort, category, postTypeFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page, limit: 50, sort });
      if (category) params.set('category', category);
      if (postTypeFilter) params.set('postType', postTypeFilter);
      const endpoint = scope === 'feed' ? '/posts/feed' : '/posts';
      return (await api.get(`${endpoint}?${params.toString()}`)).data;
    },
  });

  const refreshFeed = () => queryClient.invalidateQueries({ queryKey: ['feed-posts'] });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg">Community Feed</h1>
          <p className="text-sm text-fg-muted">Latest updates, stories, and discussions from your hometowns.</p>
        </div>
        <div className="flex items-center gap-1 bg-surface border border-border rounded-xl p-1">
          {[
            { id: 'all', label: 'Explore All' },
            { id: 'feed', label: 'My Hubs' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setScope(tab.id);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                scope === tab.id ? 'bg-emerald-800 text-white' : 'text-fg-muted hover:text-fg'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {myComms?.length > 0 && <PostComposer communities={myComms} onCreated={refreshFeed} />}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 min-w-0">
          <div className="w-full sm:w-44">
            <CustomSelect
              size="sm"
              value={postTypeFilter}
              onChange={(val) => {
                setPostTypeFilter(val);
                setPage(1);
              }}
              options={[
                { value: '', label: 'All Post Types' },
                ...POST_TYPES,
              ]}
            />
          </div>
          <div className="w-full sm:w-44">
            <CustomSelect
              size="sm"
              value={category}
              onChange={(val) => {
                setCategory(val);
                setPage(1);
              }}
              options={[
                { value: '', label: 'All Categories' },
                ...postCategories.map((c) => ({ value: c, label: c })),
              ]}
              searchable
            />
          </div>
        </div>

        <div className="w-full sm:w-40">
          <CustomSelect
            size="sm"
            align="right"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'latest', label: 'Sort: Latest' },
              { value: 'popular', label: 'Sort: Popular' },
            ]}
          />
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
        ) : data?.data?.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No posts yet"
            description="Join a hometown community and be the first to start a conversation!"
          />
        ) : (
          data?.data?.map((post) => (
            <PostCard key={post._id} post={post} onDeleted={refreshFeed} onUpdated={refreshFeed} />
          ))
        )}
      </div>

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
