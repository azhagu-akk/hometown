import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { Badge } from '../common/UI.jsx';
import { useCategories } from '../../hooks/useCategories.js';
import { formatDate } from '../../utils/formatters.js';

export default function EventCard({ event }) {
  const { getCategoryColor } = useCategories();
  const catColor = getCategoryColor(event.category, '#ea580c');
  const spotsLeft = Math.max(0, (event.maxParticipants || 0) - (event.participantCount || 0));
  const isFull = spotsLeft === 0;
  const pct = event.maxParticipants
    ? Math.min(100, Math.round(((event.participantCount || 0) / event.maxParticipants) * 100))
    : 0;

  return (
    <Link
      to={`/events/${event._id}`}
      className="card-base overflow-hidden flex flex-col hover:border-orange-400/70 hover:shadow-md transition-all group"
    >
      <div className="h-32 bg-gradient-to-br from-orange-600 via-amber-600 to-emerald-800 relative overflow-hidden">
        {event.bannerImage?.url && (
          <img
            src={event.bannerImage.url}
            alt={event.title}
            className="h-full w-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-300"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold shadow-sm"
            style={{ color: catColor }}
          >
            <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: catColor }} />
            {event.category}
          </span>
          {event.status === 'CANCELLED' && <Badge variant="red">Cancelled</Badge>}
          {event.isRegistered && (
            <Badge variant="emerald" className="!bg-emerald-600 !text-white">
              Registered
            </Badge>
          )}
        </div>
        <div className="absolute bottom-3 left-3 right-3 text-white">
          <p className="text-xs font-medium text-amber-100 flex items-center gap-1">
            <Calendar className="h-3 w-3" /> {formatDate(event.eventDate)}
          </p>
          <h3 className="font-display font-semibold text-base line-clamp-1">{event.title}</h3>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5 text-xs text-fg-muted">
          <p className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-orange-600 shrink-0" />
            <span>
              {event.startTime}
              {event.endTime ? ` – ${event.endTime}` : ''}
            </span>
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </p>
          {event.community?.name && (
            <p className="text-emerald-700 dark:text-emerald-400 font-medium truncate">
              {event.community.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5 pt-2 border-t border-border">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-fg font-medium">
              <Users className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              {event.participantCount || 0} / {event.maxParticipants}
            </span>
            <span className={isFull ? 'text-red-600 font-medium' : 'text-fg-muted'}>
              {isFull ? 'Event Full' : `${spotsLeft} spots left`}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${isFull ? 'bg-red-500' : 'bg-emerald-600'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
