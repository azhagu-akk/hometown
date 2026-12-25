import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { AlertTriangle, Building2, Plus, Send, Trash2, X } from 'lucide-react';
import api from '../../services/api.js';
import { COMMUNITY_TYPES, INDIAN_STATES } from '../../constants/index.js';
import { CustomSelect, FileDropzone, ToggleSwitch } from '../../components/common/Controls.jsx';
import { CategoryMultiSelect } from '../../components/common/CategoryUI.jsx';
import { Tooltip } from '../../components/common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function CreateCommunityPage() {
  const { user } = useSelector((state) => state.auth);
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [dupWarning, setDupWarning] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [profileFile, setProfileFile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    type: 'VILLAGE',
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

  const addRule = () => {
    setForm((prev) => {
      if (prev.rules.length >= 20) return prev;
      return { ...prev, rules: [...prev.rules, { title: '', description: '' }] };
    });
  };

  const updateRule = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      rules: prev.rules.map((r, i) => (i === idx ? { ...r, [key]: val } : r)),
    }));
  };

  const removeRule = (idx) => {
    setForm((prev) => ({
      ...prev,
      rules: prev.rules.filter((_, i) => i !== idx),
    }));
  };

  const checkDuplicate = async () => {
    if (!form.name || !form.locationName) return;
    try {
      const qs = new URLSearchParams({
        name: form.name,
        locationName: form.locationName,
        district: form.district,
        state: form.state,
        country: form.country,
      });
      const res = await api.get(`/communities/check-duplicate?${qs.toString()}`);
      setDupWarning(res.data.data?.isDuplicate ? res.data.data.existing : null);
    } catch {
      // Ignore check errors
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const cleanedRules = form.rules
        .map((r) => ({ title: r.title.trim(), description: r.description.trim() }))
        .filter((r) => r.title.length >= 2);
      const payload = {
        ...form,
        name: form.name.trim(),
        locationName: form.locationName.trim(),
        district: form.district.trim(),
        country: form.country.trim() || 'India',
        description: form.description.trim(),
        rules: cleanedRules,
      };
      if (!isSuperAdmin) delete payload.isFeatured;

      const res = await api.post('/communities', payload);
      const created = res.data.data;

      if (coverFile || profileFile) {
        try {
          const fd = new FormData();
          if (coverFile) fd.append('coverImage', coverFile);
          if (profileFile) fd.append('profileImage', profileFile);
          await api.post(`/communities/${created._id}/media`, fd);
        } catch (mediaErr) {
          toast.error(`Community created, but image upload failed: ${getErrorMessage(mediaErr)}`);
        }
      }

      toast.success(res.data.message);
      navigate(
        created.approvalStatus === 'APPROVED'
          ? `/communities/${created.slug}`
          : '/my-communities'
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-fg flex items-center gap-2">
          <Building2 className="h-6 w-6 text-emerald-700" />
          {isSuperAdmin ? 'Create New Community' : 'Request New Community'}
        </h1>
        <p className="text-sm text-fg-muted mt-1">
          {isSuperAdmin
            ? 'As Super Admin, communities you create are published immediately.'
            : 'All new community requests are reviewed by a Super Admin before going live to prevent duplicates.'}
        </p>
      </div>

      {dupWarning && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Possible duplicate found</p>
            <p className="text-xs mt-0.5">
              “{dupWarning.name}” already exists in {dupWarning.locationName}, {dupWarning.state} ({dupWarning.approvalStatus}).
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card-base p-4 sm:p-6 space-y-6">
        {/* Section 1: Identity & Location */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              1. Basic Details & Location
            </h2>
            <p className="text-[11px] text-fg-muted">
              Used for community identity, discovery filters, and duplicate detection.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Community Name *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onBlur={checkDuplicate}
                placeholder="e.g. Pollachi Town Community"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Community Type *</label>
              <CustomSelect
                value={form.type}
                onChange={(val) => setForm({ ...form, type: val })}
                options={COMMUNITY_TYPES}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">City / Village *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={form.locationName}
                onChange={(e) => setForm({ ...form, locationName: e.target.value })}
                onBlur={checkDuplicate}
                placeholder="Pollachi"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">District</label>
              <input
                type="text"
                maxLength={80}
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="Coimbatore"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">State *</label>
              <CustomSelect
                value={form.state}
                onChange={(val) => setForm({ ...form, state: val })}
                options={INDIAN_STATES}
                searchable
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Country *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                onBlur={checkDuplicate}
                placeholder="India"
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Section 2: About & Branding */}
        <div className="space-y-4 pt-4 border-t border-border">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              2. About & Branding
            </h2>
            <p className="text-[11px] text-fg-muted">
              Shown in your community’s <strong>About & Rules</strong> tab, sidebar, header, and discovery cards.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-fg-muted">
                About This Community (Description) *
              </label>
              <span className="text-[11px] text-fg-muted">{form.description.length}/1500</span>
            </div>
            <textarea
              rows={4}
              required
              minLength={15}
              maxLength={1500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Write your community's About section: history, landmarks, culture, who should join, and how neighbors will connect..."
              className="input-field resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1.5">
              Categories (select up to 10)
            </label>
            <CategoryMultiSelect
              selected={form.categories}
              onChange={(cats) => setForm({ ...form, categories: cats })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1.5">
                Cover Banner Image (optional)
              </label>
              <FileDropzone
                file={coverFile}
                onChange={setCoverFile}
                label="Upload cover banner"
                hint="Wide image (16:9), PNG/JPG/WebP up to 5MB"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1.5">
                Community Emblem / Profile Image (optional)
              </label>
              <FileDropzone
                file={profileFile}
                onChange={setProfileFile}
                label="Upload logo or emblem"
                hint="Square image (1:1), PNG/JPG/WebP up to 5MB"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Visibility & Rules */}
        <div className="space-y-4 pt-4 border-t border-border">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              3. Access & Community Rules
            </h2>
            <p className="text-[11px] text-fg-muted">
              Choose who can join and publish clear guidelines for respectful discussions.
            </p>
          </div>

          <div className={`grid gap-4 items-stretch ${isSuperAdmin ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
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

          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-fg-muted block">
                  Community Rules ({form.rules.length}/20)
                </label>
                <p className="text-[11px] text-fg-muted">
                  Optional guidelines shown inside the community’s <strong>About & Rules</strong> tab.
                </p>
              </div>
              <Tooltip content={form.rules.length >= 20 ? 'Maximum 20 rules reached' : 'Add a community rule'} position="left">
                <button
                  type="button"
                  disabled={form.rules.length >= 20}
                  onClick={addRule}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 disabled:opacity-50 cursor-pointer shrink-0 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Rule
                </button>
              </Tooltip>
            </div>

            {form.rules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-surface-muted/30 px-4 py-3 text-xs text-fg-muted">
                No rules added yet. Click <strong>Add Rule</strong> to set expectations like “Be respectful to neighbors” or “No spam or unverified rumors”.
              </div>
            ) : (
              <div className="space-y-2.5">
                {form.rules.map((rule, idx) => (
                  <div key={idx} className="rounded-xl border border-border bg-surface-muted/40 p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={100}
                        value={rule.title}
                        onChange={(e) => updateRule(idx, 'title', e.target.value)}
                        placeholder={`Rule ${idx + 1} title (e.g. Be Respectful)`}
                        className="input-field !py-1.5 !text-xs"
                      />
                      <Tooltip content="Remove this rule" position="left">
                        <button
                          type="button"
                          onClick={() => removeRule(idx)}
                          className="p-1.5 rounded-lg text-fg-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer shrink-0"
                          aria-label={`Remove rule ${idx + 1}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </Tooltip>
                    </div>
                    <input
                      type="text"
                      maxLength={400}
                      value={rule.description}
                      onChange={(e) => updateRule(idx, 'description', e.target.value)}
                      placeholder="Optional details for this rule..."
                      className="input-field !py-1.5 !text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-border">
          <Tooltip content="Cancel and go back" className="w-full sm:w-auto">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary w-full sm:w-auto">
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          </Tooltip>
          <Tooltip content={isSuperAdmin ? 'Publish community immediately' : 'Send request to Super Admin for review'} className="w-full sm:w-auto">
            <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
              <Send className="h-3.5 w-3.5" />
              {submitting
                ? isSuperAdmin
                  ? 'Creating...'
                  : 'Submitting...'
                : isSuperAdmin
                  ? 'Create & Publish'
                  : 'Submit for Approval'}
            </button>
          </Tooltip>
        </div>
      </form>
    </div>
  );
}
