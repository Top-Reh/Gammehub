import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';
import Modal from '../ui/Modal';
import { FlagIcon, ShieldIcon } from '../ui/Icons';
import { REASONS } from './reasons';

const WHAT = { comment: 'comment', user: 'profile', problem: 'problem' };

// The form inside the dialog. `target` is { post, comment } for a comment, { user } for a profile.
function ReportForm({ kind, target, about, onClose }) {
  const location = useLocation();
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState({ sending: false, error: '', done: '' });
  const problem = kind === 'problem';

  const send = async (e) => {
    e.preventDefault();
    if (!problem && !reason) return setState({ sending: false, error: 'Choose why you are reporting this.', done: '' });
    if (problem && !message.trim()) return setState({ sending: false, error: 'Tell us what is wrong.', done: '' });
    setState({ sending: true, error: '', done: '' });
    try {
      const body = problem
        ? { kind, message: message.trim(), page: `${location.pathname}${location.search}`.slice(0, 300) }
        : { kind, ...target, reason, ...(message.trim() && { message: message.trim() }) };
      const { data } = await api.post('/reports', body);
      setState({ sending: false, error: '', done: data.message || 'Thank you. The GamingWeb team will look at it.' });
    } catch (err) {
      setState({ sending: false, error: errorMessage(err, 'Could not send the report, please try again.'), done: '' });
    }
  };

  if (state.done) {
    return (
      <Modal title="Report sent" onClose={onClose} footer={<button type="button" onClick={onClose} className="btn btn-primary">Close</button>}>
        <p className="flex items-start gap-3 text-sm text-ink">
          <ShieldIcon className="size-6 shrink-0 text-brand" /> {state.done}
        </p>
        <p className="text-sm text-muted">Only the GamingWeb team sees reports. The person you reported is not told who sent it.</p>
      </Modal>
    );
  }

  return (
    <Modal
      as="form"
      onSubmit={send}
      title={problem ? 'Report a problem' : `Report this ${WHAT[kind]}`}
      onClose={onClose}
      error={state.error}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={state.sending} className="btn btn-primary">{state.sending ? 'Sending…' : 'Send report'}</button>
        </>
      }
    >
      {about && <p className="rounded-lg border border-line bg-bg/60 px-3 py-2 text-sm text-muted line-clamp-3">{about}</p>}
      {!problem && (
        <fieldset>
          <legend className="label">Why are you reporting it?</legend>
          <div className="space-y-2">
            {REASONS.map(([value, label, hint]) => (
              <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition ${reason === value ? 'border-brand/60 bg-brand/10' : 'border-line hover:bg-surface-2'}`}>
                <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} className="mt-1 accent-[var(--color-brand)]" />
                <span>
                  <span className="block text-sm font-medium text-ink">{label}</span>
                  {hint && <span className="block text-xs text-muted">{hint}</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label className="label" htmlFor="report-message">{problem ? 'What is wrong?' : 'Anything to add? (optional)'}</label>
        <textarea
          id="report-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={problem ? 1000 : 500}
          rows={problem ? 4 : 3}
          placeholder={problem ? 'For example: the score is wrong, a link does not work…' : ''}
          className="input resize-none"
        />
      </div>
      <p className="text-xs text-muted">
        Never send passwords or codes here. GamingWeb will never ask for your password or your game account.
      </p>
    </Modal>
  );
}

// A small "Report" button that opens the report dialog. People who aren't logged in are asked to log in first.
export default function ReportButton({ kind, target, about, label = 'Report', title, className = 'text-xs text-subtle hover:text-danger', icon = false }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const start = () => {
    // Right after a page opens, a saved login is still being checked: open the form, don't send people to log in.
    if (!user && !loading) {
      navigate('/login', { state: { from: location.pathname + location.search, message: 'Log in to send a report.' } });
      return;
    }
    setOpen(true);
  };
  return (
    <>
      <button type="button" onClick={start} title={title || label} aria-label={title || label} className={`inline-flex items-center gap-1 ${className}`}>
        {icon && <FlagIcon className="size-4" />}
        {label && <span>{label}</span>}
      </button>
      {open && <ReportForm kind={kind} target={target} about={about} onClose={() => setOpen(false)} />}
    </>
  );
}
