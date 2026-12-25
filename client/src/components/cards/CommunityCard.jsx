import { Link } from 'react-router-dom';
import { Lock, MapPin, MessageSquare, Users } from 'lucide-react';
import { Badge } from '../common/UI.jsx';

export default function CommunityCard({ community, showReason = false }) {
  return (
    <Link
      to={`/communities/${community.slug}`}
      className="card-base overflow-hidden flex flex-col hover:border-emerald-500/60 hover:shadow-md transition-all group"
    >
      <div className="min-h-32 sm:min-h-36 bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 relative overflow-hidden flex flex-col justify-between p-3">
        {community.coverImage?.url && (
          <img
            src={community.coverImage.url}
            alt={community.name}
            className="absolute inset-0 h-full w-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/15" />
        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="emerald" className="!bg-white/95 !text-emerald-900">
              {community.type}
            </Badge>
            {community.visibility === 'PRIVATE' && (
              <Badge variant="orange" className="!bg-orange-500 !text-white">
                <Lock className="h-3 w-3" /> Private
              </Badge>
            )}
          </div>
          {community.isFeatured && (
            <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-semibold text-white shrink-0">
              Featured
            </span>
          )}
        </div>
        <div className="relative z-10 text-white pt-4">
          <h3 className="font-display font-semibold text-base leading-snug line-clamp-1">{community.name}</h3>
          <p className="text-xs text-emerald-100 flex items-center gap-1 min-w-0">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">
              {community.locationName}
              {community.district && community.district !== community.locationName ? `, ${community.district}` : ''}
              , {community.state}
            </span>
          </p>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <p className="text-sm text-fg-muted line-clamp-2">{community.description}</p>

        {showReason && community.recommendationReason && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            ✦ {community.recommendationReason}
          </p>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1 font-medium text-fg">
            <Users className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            {community.memberCount || 0} members
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            {community.postCount || 0} posts
          </span>
        </div>
      </div>
    </Link>
  );
}
