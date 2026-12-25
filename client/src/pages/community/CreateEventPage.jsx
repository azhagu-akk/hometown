import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CalendarPlus, Send, X } from 'lucide-react';
import api from '../../services/api.js';
import { useCategories } from '../../hooks/useCategories.js';
import { CustomDatePicker, CustomSelect, FileDropzone } from '../../components/common/Controls.jsx';
import { Tooltip } from '../../components/common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { eventCategories } = useCategories();
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState(null);

  const { data: myComms } = useQuery({
    queryKey: ['my-communities-events'],
    queryFn: async () => {
      const res = await api.get('/communities?mine=true&limit=50');
      return (res.data.data || []).filter((c) => c.approvalStatus === 'APPROVED');
    },
  });

  const [form, setForm] = useState({
    title: '',
    description: '',
    community: params.get('community') || '',
    venue: '',
    city: '',
    eventDate: '',
    startTime: '10:00 AM',
    endTime: '01:00 PM',
    maxParticipants: 100,
    category: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const commId = form.community || myComms?.[0]?._id;
    if (!commId) {
      toast.error('Please join a community before creating an event');
      return;
    }
    if (!form.eventDate) {
      toast.error('Please select an event date');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      const selectedCategory = form.category || eventCategories[0] || 'General';
      Object.entries({ ...form, community: commId, category: selectedCategory }).forEach(([k, v]) => {
        if (v !== '' && v !== null) fd.append(k, v);
      });
      if (banner) fd.append('image', banner);

      const res = await api.post('/events', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Event created!');
      navigate(`/events/${res.data.data._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-fg flex items-center gap-2">
          <CalendarPlus className="h-6 w-6 text-orange-600" /> Host a Community Event
        </h1>
        <p className="text-sm text-fg-muted mt-1">Bring your hometown together for a festival, drive, or meetup.</p>
      </div>

      <form onSubmit={handleSubmit} className="card-base p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">Event Title *</label>
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Pongal Cultural Celebration 2027" className="input-field" />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Community *</label>
            <CustomSelect
              value={form.community || myComms?.[0]?._id || ''}
              onChange={(val) => setForm({ ...form, community: val })}
              options={(myComms || []).map((c) => ({ value: c._id, label: c.name }))}
              placeholder="Select a community"
              searchable={(myComms?.length || 0) > 5}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Category *</label>
            <CustomSelect
              value={form.category || eventCategories[0] || 'General'}
              onChange={(val) => setForm({ ...form, category: val })}
              options={eventCategories}
              searchable
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">Description *</label>
          <textarea required minLength={10} rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field resize-none" />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Venue *</label>
            <input required value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Community Hall" className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">City / Village *</label>
            <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Madurai" className="input-field" />
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-fg-muted mb-1">Event Date *</label>
            <CustomDatePicker
              value={form.eventDate}
              onChange={(val) => setForm({ ...form, eventDate: val })}
              placeholder="Select event date"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Start *</label>
            <input required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Max Seats *</label>
            <input type="number" min={1} required value={form.maxParticipants} onChange={(e) => setForm({ ...form, maxParticipants: Number(e.target.value) })} className="input-field" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1.5">Banner Image (optional)</label>
          <FileDropzone
            file={banner}
            onChange={setBanner}
            label="Upload an event banner"
            hint="JPEG, PNG, WebP, or GIF up to 5MB"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Tooltip content="Cancel and go back">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          </Tooltip>
          <Tooltip content="Publish event to community">
            <button type="submit" disabled={submitting} className="btn-warm">
              <Send className="h-3.5 w-3.5" /> {submitting ? 'Publishing...' : 'Publish Event'}
            </button>
          </Tooltip>
        </div>
      </form>
    </div>
  );
}
