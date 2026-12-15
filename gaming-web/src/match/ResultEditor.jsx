import { useState } from 'react';
import { api, errorMessage } from '../api';

const STATUSES = [
  ['upcoming', 'Upcoming'],
  ['live', 'Live'],
  ['finished', 'Finished']
];

const toInput = (n) => (n == null ? '' : String(n));
const toScore = (s) => (s.trim() === '' ? null : Number(s));

// Admin-only box on the match page: enter the score and set the status.
// Saving "Finished" moves the match from the schedule to the results.
export default function ResultEditor({ match, onSaved }) {
  const [scoreA, setScoreA] = useState(toInput(match.scoreA));
  const [scoreB, setScoreB] = useState(toInput(match.scoreB));
  const [status, setStatus] = useState(match.status);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    const a = toScore(scoreA);
    const b = toScore(scoreB);
    if ([a, b].some((n) => n !== null && (!Number.isInteger(n) || n < 0 || n > 99))) {
      setError('Scores must be whole numbers from 0 to 99.');
      return;
    }
    if (status === 'finished' && (a === null || b === null)) {
      setError('Enter both scores before marking the match finished.');
      return;
    }
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const { data } = await api.patch(`/matches/${match._id}`, { scoreA: a, scoreB: b, status });
      onSaved(data);
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const scoreField = (id, label, value, set) => (
    <div className="min-w-0">
      <label htmlFor={id} className="label truncate">{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={99}
        value={value}
        onChange={(e) => { set(e.target.value); setSaved(false); }}
        className="input text-center font-display text-lg font-semibold"
      />
    </div>
  );

  return (
    <form onSubmit={save} aria-label="Update result" className="hud p-5">
      <p className="eyebrow">Admin</p>
      <h2 className="mt-1 font-display text-lg font-semibold">Update result</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {scoreField('score-a', `${match.teamA} score`, scoreA, setScoreA)}
        {scoreField('score-b', `${match.teamB} score`, scoreB, setScoreB)}
      </div>
      <label htmlFor="match-status" className="label mt-3">Status</label>
      <select
        id="match-status"
        value={status}
        onChange={(e) => { setStatus(e.target.value); setSaved(false); }}
        className="input"
      >
        {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-4 flex items-center gap-3">
        <button type="submit" disabled={saving} className="btn btn-primary">
          {saving ? 'Saving…' : 'Save result'}
        </button>
        {saved && <span role="status" className="text-sm text-brand">Saved</span>}
      </div>
    </form>
  );
}
