import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark } from 'lucide-react';
import api from '../../services/api.js';
import PostCard from '../../components/posts/PostCard.jsx';
import { EmptyState, Pagination, SkeletonCard } from '../../components/common/UI.jsx';

export default function SavedPostsPage() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['saved-posts', page],
    queryFn: async () => (await api.get(`/posts/saved?page=${page}&limit=50`)).data,
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-fg">Saved Posts</h1>
        <p className="text-sm text-fg-muted">Bookmarked stories, announcements, and local guides.</p>
      </div>

      {isLoading ? (
        Array.from({ length: 2 }).map((_, i) => <SkeletonCard key={i} />)
      ) : data?.data?.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved posts yet"
          description="Tap the bookmark icon on any post in the feed to revisit it here."
        />
      ) : (
        <div className="space-y-4">
          {data.data.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onDeleted={() => queryClient.invalidateQueries({ queryKey: ['saved-posts'] })}
            />
          ))}
        </div>
      )}
      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
