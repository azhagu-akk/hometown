import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Briefcase, Camera, Globe, MapPin, Pencil, Save, X } from 'lucide-react';
import api from '../../services/api.js';
import { setUser } from '../../store/slices/authSlice.js';
import { Avatar, Badge, Tooltip } from '../../components/common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function ProfilePage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    bio: user?.bio || '',
    hometown: user?.hometown || '',
    district: user?.district || '',
    currentCity: user?.currentCity || '',
    state: user?.state || '',
    country: user?.country || 'India',
    occupation: user?.occupation || '',
    preferredLanguage: user?.preferredLanguage || 'English',
    interests: (user?.interests || []).join(', '),
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        interests: form.interests
          .split(',')
          .map((i) => i.trim())
          .filter(Boolean),
      };
      const res = await api.patch('/users/me', payload);
      dispatch(setUser(res.data.data));
      toast.success('Profile updated!');
      setEditing(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await api.post('/users/me/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      dispatch(setUser(res.data.data));
      toast.success('Profile photo updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="card-base overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-emerald-900 via-emerald-700 to-teal-700" />
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10">
            <div className="flex items-end gap-4">
              <div className="relative">
                <Avatar src={user?.profileImage?.url} name={user?.fullName} size="xl" className="ring-4 ring-surface" />
                <Tooltip content="Upload profile photo" className="!absolute bottom-0 right-0">
                  <label className="h-7 w-7 rounded-full bg-emerald-800 text-white flex items-center justify-center cursor-pointer hover:bg-emerald-700 shadow">
                    <Camera className="h-3.5 w-3.5" />
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                </Tooltip>
              </div>
              <div className="pb-1">
                <h1 className="font-display text-2xl font-bold text-fg">{user?.fullName}</h1>
                <p className="text-sm text-fg-muted">@{user?.username}</p>
              </div>
            </div>

            <Tooltip content={editing ? 'Discard unsaved edits' : 'Edit your profile details'}>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="btn-secondary !text-xs"
              >
                {editing ? <><X className="h-3.5 w-3.5" /> Cancel</> : <><Pencil className="h-3.5 w-3.5" /> Edit Profile</>}
              </button>
            </Tooltip>
          </div>

          {!editing ? (
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="emerald">{user?.role?.replace('_', ' ')}</Badge>
                {user?.isEmailVerified && <Badge variant="blue">Email Verified</Badge>}
              </div>
              {user?.bio && <p className="text-sm text-fg leading-relaxed">{user.bio}</p>}
              <div className="grid sm:grid-cols-2 gap-3 text-sm text-fg-muted pt-2 border-t border-border">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-700" />
                  Hometown: <strong className="text-fg">{user?.hometown || 'Not set'}</strong>
                </p>
                <p className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-orange-600" />
                  Lives in: <strong className="text-fg">{user?.currentCity || 'Not set'}</strong>
                </p>
                <p className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-sky-600" />
                  Occupation: <strong className="text-fg">{user?.occupation || 'Not set'}</strong>
                </p>
                <p>Language: <strong className="text-fg">{user?.preferredLanguage || 'English'}</strong></p>
              </div>
              {user?.interests?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {user.interests.map((tag) => <Badge key={tag} variant="neutral">{tag}</Badge>)}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-fg-muted block mb-1">Full name</label>
                  <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="text-xs font-medium text-fg-muted block mb-1">Occupation</label>
                  <input value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} className="input-field" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-fg-muted block mb-1">Bio</label>
                <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="input-field resize-none" />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-fg-muted block mb-1">Hometown</label>
                  <input value={form.hometown} onChange={(e) => setForm({ ...form, hometown: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="text-xs font-medium text-fg-muted block mb-1">District</label>
                  <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="text-xs font-medium text-fg-muted block mb-1">Current city</label>
                  <input value={form.currentCity} onChange={(e) => setForm({ ...form, currentCity: e.target.value })} className="input-field" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-fg-muted block mb-1">State</label>
                  <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="text-xs font-medium text-fg-muted block mb-1">Interests (comma separated)</label>
                  <input value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} placeholder="Culture, Education, Sports" className="input-field" />
                </div>
              </div>
              <Tooltip content="Save profile updates">
                <button type="submit" disabled={saving} className="btn-primary">
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </Tooltip>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
