import { useState } from 'react';
import toast from 'react-hot-toast';
import { Flag, X } from 'lucide-react';
import api from '../../services/api.js';
import { REPORT_REASONS } from '../../constants/index.js';
import { CustomSelect } from '../common/Controls.jsx';
import { Tooltip } from '../common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function ReportModal({ open, onClose, entityType, entityId, communityId = null }) {
  const [reason, setReason] = useState('SPAM');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/reports', {
        entityType,
        entityId,
        community: communityId,
        reason,
        description,
      });
      toast.success('Report submitted for moderation review.');
      setDescription('');
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="card-base w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-fg flex items-center gap-2">
            <Flag className="h-4 w-4 text-orange-600" /> Report {entityType?.toLowerCase()}
          </h3>
          <Tooltip content="Close modal" position="left">
            <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-surface-muted cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1.5">Reason</label>
            <CustomSelect
              value={reason}
              onChange={setReason}
              options={REPORT_REASONS}
              placeholder="Choose a reason"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1.5">Additional context (optional)</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain why this content violates community guidelines..."
              className="input-field resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Tooltip content="Cancel reporting">
              <button type="button" onClick={onClose} className="btn-secondary">
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            </Tooltip>
            <Tooltip content="Send report to moderation team">
              <button type="submit" disabled={submitting} className="btn-warm">
                <Flag className="h-3.5 w-3.5" /> {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </Tooltip>
          </div>
        </form>
      </div>
    </div>
  );
}
