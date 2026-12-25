import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Calendar, CheckCircle2, Clock, Flag, MapPin, Users, XCircle } from 'lucide-react';
import api from '../../services/api.js';
import ReportModal from '../../components/modals/ReportModal.jsx';
import { Avatar, Badge, ConfirmModal, EmptyState, PageLoader, Tooltip } from '../../components/common/UI.jsx';
import { formatDate, getErrorMessage } from '../../utils/formatters.js';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelRegOpen, setCancelRegOpen] = useState(false);

  const { data: event, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: async () => (await api.get(`/events/${id}`)).data.data,
  });

  const { data: attendees } = useQuery({
    queryKey: ['event-attendees', id],
    enabled: Boolean(event?._id),
    queryFn: async () => (await api.get(`/events/${id}/attendees?limit=30`)).data.data,
  });

  if (isLoading) return <PageLoader />;
  if (!event) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <EmptyState icon={Calendar} title="Event not found" action={<Link to="/events" className="btn-primary !text-xs">All Events</Link>} />
      </div>
    );
  }

  const isFull = event.participantCount >= event.maxParticipants;
  const isOrganizer = user && String(user._id) === String(event.organizer?._id);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/events/${event._id}/register`);
      toast.success('Registration confirmed!');
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['event-attendees', id] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelReg = async () => {
    setBusy(true);
    try {
      await api.delete(`/events/${event._id}/register`);
      toast.success('Registration cancelled');
      setCancelRegOpen(false);
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['event-attendees', id] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelEvent = async () => {
    setBusy(true);
    try {
      await api.patch(`/events/${event._id}`, { status: 'CANCELLED', cancellationReason: 'Cancelled by organizer' });
      toast.success('Event marked as cancelled');
      setCancelOpen(false);
      queryClient.invalidateQueries({ queryKey: ['event', id] });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const pct = Math.min(100, Math.round((event.participantCount / event.maxParticipants) * 100));

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
      <div className="card-base overflow-hidden">
        <div className="h-44 sm:h-56 lg:h-64 bg-gradient-to-br from-orange-600 via-amber-600 to-emerald-900 relative">
          {event.bannerImage?.url && (
            <img src={event.bannerImage.url} alt={event.title} className="w-full h-full object-cover opacity-90" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
          <div className="absolute top-3 left-3 sm:top-4 sm:left-5 flex items-center gap-1.5 flex-wrap max-w-[calc(100%-2rem)]">
            <Badge variant="orange" className="!bg-white/95 !text-orange-800 shadow-sm">{event.category}</Badge>
            <Badge
              variant={event.status === 'CANCELLED' ? 'red' : 'emerald'}
              className="!bg-emerald-600 !text-white shadow-sm"
            >
              {event.status}
            </Badge>
          </div>
        </div>

        <div className="px-4 sm:px-6 pt-4 pb-2 border-b border-border space-y-1">
          <h1 className="font-display text-xl sm:text-3xl font-bold text-fg leading-tight break-words">
            {event.title}
          </h1>
          {event.community?.slug && (
            <Link
              to={`/communities/${event.community.slug}`}
              className="inline-block text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline pb-2"
            >
              Hosted by {event.community.name}
            </Link>
          )}
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          <div className="lg:col-span-8 space-y-6 min-w-0">
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-surface-muted p-4 flex items-start gap-3">
                <Calendar className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-fg-muted">Date</p>
                  <p className="font-semibold text-fg">{formatDate(event.eventDate)}</p>
                </div>
              </div>
              <div className="rounded-xl bg-surface-muted p-4 flex items-start gap-3">
                <Clock className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-fg-muted">Time</p>
                  <p className="font-semibold text-fg">
                    {event.startTime}{event.endTime ? ` – ${event.endTime}` : ''}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-surface-muted p-4 flex items-start gap-3 sm:col-span-2">
                <MapPin className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-fg-muted">Venue</p>
                  <p className="font-semibold text-fg">{event.venue}, {event.city}{event.state ? `, ${event.state}` : ''}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display font-semibold text-lg text-fg">About this Event</h2>
              <p className="text-sm text-fg-muted leading-relaxed whitespace-pre-wrap">{event.description}</p>
            </div>

            <div className="space-y-3 pt-4 border-t border-border">
              <h2 className="font-display font-semibold text-base text-fg flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-700" /> Registered Attendees ({event.participantCount})
              </h2>
              {attendees?.length === 0 ? (
                <p className="text-xs text-fg-muted">Be the first to RSVP!</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {attendees?.map((a) => (
                    <div key={a._id} className="flex items-center gap-2.5 rounded-xl border border-border p-2.5">
                      <Avatar src={a.user?.profileImage?.url} name={a.user?.fullName} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-fg truncate">{a.user?.fullName}</p>
                        <p className="text-[11px] text-fg-muted truncate">
                          {a.user?.hometown ? `From ${a.user.hometown}` : `@${a.user?.username}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-border bg-surface-muted/60 p-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-fg">{event.participantCount} registered</span>
                  <span className="text-fg-muted">of {event.maxParticipants}</span>
                </div>
                <div className="h-2 rounded-full bg-border overflow-hidden">
                  <div className={`h-full rounded-full ${isFull ? 'bg-red-500' : 'bg-emerald-600'}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-fg-muted">
                  {isFull ? 'Event is currently full.' : `${event.spotsLeft} spots remaining`}
                </p>
              </div>

              {event.status === 'CANCELLED' ? (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <XCircle className="h-4 w-4 shrink-0" /> This event has been cancelled.
                </div>
              ) : event.isRegistered ? (
                <div className="space-y-2">
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0" /> You are registered!
                  </div>
                  <Tooltip content="Cancel your event registration" className="w-full">
                    <button type="button" disabled={busy} onClick={() => setCancelRegOpen(true)} className="btn-secondary w-full !text-xs">
                      <XCircle className="h-3.5 w-3.5" /> Cancel Registration
                    </button>
                  </Tooltip>
                </div>
              ) : (
                <Tooltip content={isFull ? 'Maximum participant capacity reached' : 'Reserve your spot now'} className="w-full">
                  <button
                    type="button"
                    disabled={busy || isFull}
                    onClick={handleRegister}
                    className="btn-warm w-full"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isFull ? 'Capacity Reached' : busy ? 'Registering...' : 'Register for Event'}
                  </button>
                </Tooltip>
              )}

              {(isOrganizer || user?.role === 'SUPER_ADMIN') && event.status === 'UPCOMING' && (
                <Tooltip content="Cancel this event for all attendees" className="w-full">
                  <button type="button" onClick={() => setCancelOpen(true)} className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-red-600 hover:underline cursor-pointer pt-1">
                    <XCircle className="h-3.5 w-3.5" /> Cancel Event
                  </button>
                </Tooltip>
              )}

              {isAuthenticated && (
                <Tooltip content="Report this event to moderators" className="w-full">
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="w-full flex items-center justify-center gap-1.5 text-xs text-fg-muted hover:text-orange-600 cursor-pointer pt-1"
                  >
                    <Flag className="h-3.5 w-3.5" /> Report Event
                  </button>
                </Tooltip>
              )}
            </div>

            {event.organizer && (
              <div className="rounded-2xl border border-border p-4 flex items-center gap-3">
                <Avatar src={event.organizer.profileImage?.url} name={event.organizer.fullName} />
                <div>
                  <p className="text-[11px] text-fg-muted">Organized by</p>
                  <p className="text-sm font-semibold text-fg">{event.organizer.fullName}</p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        entityType="EVENT"
        entityId={event._id}
        communityId={event.community?._id}
      />

      <ConfirmModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelEvent}
        loading={busy}
        danger
        icon={XCircle}
        title="Cancel this event?"
        description="Registered participants will see this event marked as cancelled."
        confirmLabel="Cancel Event"
      />

      <ConfirmModal
        open={cancelRegOpen}
        onClose={() => setCancelRegOpen(false)}
        onConfirm={handleCancelReg}
        loading={busy}
        danger
        icon={XCircle}
        title="Cancel your registration?"
        description={`Your spot for "${event.title}" will be released to other community members.`}
        confirmLabel="Cancel RSVP"
      />
    </div>
  );
}
