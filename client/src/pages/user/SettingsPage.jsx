import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Bell, Lock, Save, Shield } from 'lucide-react';
import api from '../../services/api.js';
import { setUser } from '../../store/slices/authSlice.js';
import { PasswordInput, ToggleSwitch } from '../../components/common/Controls.jsx';
import { Tooltip } from '../../components/common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function SettingsPage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const [privacy, setPrivacy] = useState(user?.privacy || {});
  const [prefs, setPrefs] = useState(user?.notificationPreferences || {});
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const savePrivacy = async () => {
    try {
      const res = await api.patch('/users/me/privacy', privacy);
      dispatch(setUser(res.data.data));
      toast.success('Privacy settings updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const savePrefs = async () => {
    try {
      const res = await api.patch('/users/me/notifications', prefs);
      dispatch(setUser(res.data.data));
      toast.success('Notification preferences updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/users/me/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-fg">Settings & Privacy</h1>
        <p className="text-sm text-fg-muted">Manage visibility, notification alerts, and account security.</p>
      </div>

      <section className="card-base p-6 space-y-3">
        <h2 className="font-display font-semibold text-lg text-fg flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-700" /> Privacy Controls
        </h2>
        <div className="divide-y divide-border">
          <ToggleSwitch label="Show my email on profile" checked={privacy.showEmail} onChange={(v) => setPrivacy({ ...privacy, showEmail: v })} />
          <ToggleSwitch label="Show my current city" checked={privacy.showCurrentCity} onChange={(v) => setPrivacy({ ...privacy, showCurrentCity: v })} />
          <ToggleSwitch label="Show my occupation" checked={privacy.showOccupation} onChange={(v) => setPrivacy({ ...privacy, showOccupation: v })} />
          <ToggleSwitch label="Show my name in public event attendee lists" checked={privacy.showInEventAttendees} onChange={(v) => setPrivacy({ ...privacy, showInEventAttendees: v })} />
        </div>
        <Tooltip content="Save your visibility settings">
          <button type="button" onClick={savePrivacy} className="btn-primary !text-xs">
            <Save className="h-3.5 w-3.5" /> Save Privacy Settings
          </button>
        </Tooltip>
      </section>

      <section className="card-base p-6 space-y-3">
        <h2 className="font-display font-semibold text-lg text-fg flex items-center gap-2">
          <Bell className="h-5 w-5 text-orange-600" /> Notification Preferences
        </h2>
        <div className="divide-y divide-border">
          <ToggleSwitch label="Real-time in-app notifications" checked={prefs.inApp} onChange={(v) => setPrefs({ ...prefs, inApp: v })} />
          <ToggleSwitch label="Comments & replies" checked={prefs.comments} onChange={(v) => setPrefs({ ...prefs, comments: v })} />
          <ToggleSwitch label="Post likes" checked={prefs.likes} onChange={(v) => setPrefs({ ...prefs, likes: v })} />
          <ToggleSwitch label="Announcements" checked={prefs.announcements} onChange={(v) => setPrefs({ ...prefs, announcements: v })} />
          <ToggleSwitch label="Event reminders & confirmations" checked={prefs.events} onChange={(v) => setPrefs({ ...prefs, events: v })} />
        </div>
        <Tooltip content="Save your notification preferences">
          <button type="button" onClick={savePrefs} className="btn-primary !text-xs">
            <Save className="h-3.5 w-3.5" /> Save Notification Preferences
          </button>
        </Tooltip>
      </section>

      <section className="card-base p-6 space-y-4">
        <h2 className="font-display font-semibold text-lg text-fg flex items-center gap-2">
          <Lock className="h-5 w-5 text-sky-600" /> Change Password
        </h2>
        <form onSubmit={changePassword} className="space-y-3 max-w-md">
          <PasswordInput
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            placeholder="Current password"
            autoComplete="current-password"
            required
          />
          <PasswordInput
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            placeholder="New password (min 8 chars + number)"
            autoComplete="new-password"
            required
          />
          <Tooltip content="Update your account password">
            <button type="submit" className="btn-secondary !text-xs">
              <Lock className="h-3.5 w-3.5" /> Update Password
            </button>
          </Tooltip>
        </form>
      </section>
    </div>
  );
}
