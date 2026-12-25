import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Plus, Save, Trash2, X } from 'lucide-react';
import api from '../../services/api.js';
import { COMMUNITY_TYPES, INDIAN_STATES } from '../../constants/index.js';
import { CustomSelect, FileDropzone, ToggleSwitch } from '../common/Controls.jsx';
import { CategoryMultiSelect } from '../common/CategoryUI.jsx';
import { Spinner, Tooltip } from '../common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function EditCommunityModal({ open, community, onClose, onSaved }) {
  const { user } = useSelector((state) => state.auth);
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [saving, setSaving] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [profileFile, setProfileFile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    type: 'CITY',
    locationName: '',
    district: '',
    state: 'Tamil Nadu',
    country: 'India',
    description: '',
    categories: [],
    visibility: 'PUBLIC',
    isFeatured: false,
    rules: [],
  });

  useEffect(() => {
    if (open && community) {
      setCoverFile(null);
      setProfileFile(null);
      setForm({
        name: community.name || '',
        type: community.type || 'CITY',
        locationName: community.locationName || '',
        district: community.district || '',
        state: community.state || 'Tamil Nadu',
        country: community.country || 'India',
        description: community.description || '',
        categories: Array.isArray(community.categories) ? community.categories : [],
        visibility: community.visibility || 'PUBLIC',
        isFeatured: Boolean(community.isFeatured),
        rules: Array.isArray(community.rules)
          ? community.rules.map((r) => ({ title: r.title || '', description: r.description || '' }))
          : [],
      });
    }
  }, [open, community]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open || !community) return null;

  const updateRule = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      rules: prev.rules.map((r, i) => (i === idx ? { ...r, [key]: val } : r)),
    }));
  };

  const addRule = () => {
    setForm((prev) => {
      if (prev.rules.length >= 20) return prev;
      return { ...prev, rules: [...prev.rules, { title: '', description: '' }] };
    });
  };

  const removeRule = (idx) => {
    setForm((prev) => ({ ...prev, rules: prev.rules.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        district: form.district.trim(),
        visibility: form.visibility,
        categories: form.categories,
        rules: form.rules
          .map((r) => ({ title: r.title.trim(), description: r.description.trim() }))
          .filter((r) => r.title.length >= 2),
      };

      if (isSuperAdmin) {
        payload.type = form.type;
        payload.locationName = form.locationName.trim();
        payload.state = form.state;
        payload.country = form.country.trim() || 'India';
        payload.isFeatured = form.isFeatured;
      }

      const res = await api.patch(`/communities/${community._id}`, payload);
      let updated = res.data.data;

      if (coverFile || profileFile) {
        const fd = new FormData();
        if (coverFile) fd.append('coverImage', coverFile);
        if (profileFile) fd.append('profileImage', profileFile);
        const mediaRes = await api.post(`/communities/${community._id}/media`, fd);
        updated = mediaRes.data.data;
      }

      toast.success('Community updated successfully!');
      if (onSaved) onSaved(updated);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={() => !saving && onClose()}
    >
      <div
        className="card-base w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold text-fg">Edit Community</h2>
            <p className="text-xs text-fg-muted">
              {isSuperAdmin
                ? 'Super Admin edit access — all community fields enabled.'
                : 'Update community description, rules, visibility, and banner.'}
            </p>
          </div>
          <Tooltip content="Close modal" position="left">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-muted cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Community Name *</label>
              <input
                required
                minLength={3}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">District</label>
              <input
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className={`grid gap-3 items-stretch ${isSuperAdmin ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
            <div className="rounded-xl border border-border bg-surface-muted/40 p-3 flex items-center">
              <div className="w-full">
                <ToggleSwitch
                  label={form.visibility === 'PRIVATE' ? 'Private Community' : 'Public Community'}
                  description={
                    form.visibility === 'PRIVATE'
                      ? 'Admins approve join requests before access.'
                      : 'Anyone can join this hub immediately.'
                  }
                  checked={form.visibility === 'PRIVATE'}
                  onChange={(isPrivate) =>
                    setForm({ ...form, visibility: isPrivate ? 'PRIVATE' : 'PUBLIC' })
                  }
                />
              </div>
            </div>

            {isSuperAdmin && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 flex items-center">
                <div className="w-full">
                  <ToggleSwitch
                    label="Featured Community"
                    description="Highlight on the landing page and discovery."
                    checked={form.isFeatured}
                    onChange={(v) => setForm({ ...form, isFeatured: v })}
                  />
                </div>
              </div>
            )}
          </div>

          {isSuperAdmin && (
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Super Admin Location & Type Controls
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1">Type</label>
                  <CustomSelect
                    value={form.type}
                    onChange={(val) => setForm({ ...form, type: val })}
                    options={COMMUNITY_TYPES}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1">City / Village</label>
                  <input
                    required
                    value={form.locationName}
                    onChange={(e) => setForm({ ...form, locationName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1">State</label>
                  <CustomSelect
                    value={form.state}
                    onChange={(val) => setForm({ ...form, state: val })}
                    options={INDIAN_STATES}
                    searchable
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1">Country</label>
                  <input
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1.5">
              Categories (select up to 10)
            </label>
            <CategoryMultiSelect
              selected={form.categories}
              onChange={(cats) => setForm({ ...form, categories: cats })}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-fg-muted">
                About This Community (Description) *
              </label>
              <span className="text-[11px] text-fg-muted">{form.description.length}/1500</span>
            </div>
            <textarea
              rows={3}
              required
              minLength={15}
              maxLength={1500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Shown in the community's About & Rules tab, sidebar, and cards..."
              className="input-field resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1.5">Cover Image (optional)</label>
              <FileDropzone
                file={coverFile}
                currentUrl={community.coverImage?.url || ''}
                onChange={setCoverFile}
                label="Upload a new cover banner"
                hint="Wide image (16:9), PNG/JPG/WebP up to 5MB"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1.5">Profile Image / Emblem (optional)</label>
              <FileDropzone
                file={profileFile}
                currentUrl={community.profileImage?.url || ''}
                onChange={setProfileFile}
                label="Upload logo or emblem"
                hint="Square image (1:1), PNG/JPG/WebP up to 5MB"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                Community Rules ({form.rules.length}/20)
              </label>
              <Tooltip content={form.rules.length >= 20 ? 'Maximum 20 rules reached' : 'Add a new community rule'} position="left">
                <button
                  type="button"
                  disabled={form.rules.length >= 20}
                  onClick={addRule}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Rule
                </button>
              </Tooltip>
            </div>
            {form.rules.map((rule, idx) => (
              <div key={idx} className="rounded-xl border border-border bg-surface-muted/40 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    value={rule.title}
                    onChange={(e) => updateRule(idx, 'title', e.target.value)}
                    placeholder={`Rule ${idx + 1} title`}
                    className="input-field !py-1.5 !text-xs"
                  />
                  <Tooltip content="Remove this rule" position="left">
                    <button
                      type="button"
                      onClick={() => removeRule(idx)}
                      className="p-1.5 rounded-lg text-fg-muted hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                      aria-label="Remove rule"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Tooltip>
                </div>
                <input
                  value={rule.description}
                  onChange={(e) => updateRule(idx, 'description', e.target.value)}
                  placeholder="Optional rule details..."
                  className="input-field !py-1.5 !text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Tooltip content="Discard changes and close">
              <button type="button" disabled={saving} onClick={onClose} className="btn-secondary">
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            </Tooltip>
            <Tooltip content="Save community updates">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? <Spinner size="sm" className="text-white" /> : <Save className="h-3.5 w-3.5" />}
                Save Changes
              </button>
            </Tooltip>
          </div>
        </form>
      </div>
    </div>
  );
}
