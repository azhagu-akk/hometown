import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { Plus, Settings, Users } from 'lucide-react';
import api from '../../services/api.js';
import CommunityCard from '../../components/cards/CommunityCard.jsx';
import { Badge, EmptyState, Pagination, SkeletonCard, Tooltip } from '../../components/common/UI.jsx';

export default function MyCommunitiesPage() {
  const { user } = useSelector((state) => state.auth);
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const communityCtaLabel = isSuperAdmin ? 'Create Community' : 'Request Community';
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['my-communities', page],
    queryFn: async () => (await api.get(`/communities?mine=true&page=${page}&limit=50`)).data,
  });

  const communities = data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg">My Communities</h1>
          <p className="text-sm text-fg-muted">Communities you joined, requested, or created.</p>
        </div>
        <Tooltip content={isSuperAdmin ? 'Create and publish a community immediately' : 'Submit a new community for Super Admin approval'}>
          <Link to="/communities/new" className="btn-primary !text-xs">
            <Plus className="h-4 w-4" /> {communityCtaLabel}
          </Link>
        </Tooltip>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : communities.length === 0 ? (
        <EmptyState
          icon={Users}
          title="You haven’t joined any communities yet"
          description="Explore hometown hubs across villages, towns, and cities to stay connected."
          action={<Link to="/discover" className="btn-primary !text-xs">Discover Communities</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {communities.map((c) => (
            <div key={c._id} className="space-y-2">
              <CommunityCard community={c} />
              <div className="flex items-center justify-between px-1 gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {c.approvalStatus === 'PENDING' && <Badge variant="amber">Awaiting Admin Approval</Badge>}
                  {c.approvalStatus === 'REJECTED' && <Badge variant="red">Rejected</Badge>}
                  {c.myMembership?.status === 'PENDING' && <Badge variant="orange">Join Request Pending</Badge>}
                  {c.myMembership?.role === 'ADMIN' && <Badge variant="emerald">Admin</Badge>}
                </div>
                {c.myMembership?.role === 'ADMIN' && c.approvalStatus === 'APPROVED' && (
                  <Tooltip content={`Manage ${c.name}`}>
                    <Link
                      to={`/communities/${c.slug}/manage`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline"
                    >
                      <Settings className="h-3.5 w-3.5" /> Manage
                    </Link>
                  </Tooltip>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
