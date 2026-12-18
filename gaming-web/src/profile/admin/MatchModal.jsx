import { useState } from 'react';
import { api, errorMessage } from '../../api';
import { toLocalInput } from '../../format';
import { uploadImage } from '../../images';
import { MAIN_GAME } from '../../games';
import GameInput from '../../ui/GameInput';
import ImagePicker from '../../ui/ImagePicker';
import Modal from '../../ui/Modal';

const toScore = (s) => (String(s).trim() === '' ? null : Number(s));

// Add a match, or edit one when `match` is given. `onSaved(match)` gets the server's copy.
export default function MatchModal({ match, onClose, onSaved }) {
  const editing = Boolean(match);
  const [form, setForm] = useState({
    teamA: match?.teamA ?? '',
    teamB: match?.teamB ?? '',
    teamALogo: match?.teamALogo ?? '',
    teamBLogo: match?.teamBLogo ?? '',
    game: match?.game ?? MAIN_GAME,
    competition: match?.competition ?? '',
    thumbnail: match?.thumbnail ?? '',
    startTime: toLocalInput(match?.startTime),
    status: match?.status ?? 'upcoming',
    scoreA: match?.scoreA ?? '',
    scoreB: match?.scoreB ?? ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const put = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));
  const set = (field) => (e) => put(field)(e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.teamA.trim() || !form.teamB.trim() || !form.startTime) return setError('Both teams and a start time are required.');
    // An upcoming match has no score yet.
    const scores = form.status === 'upcoming' ? [null, null] : [toScore(form.scoreA), toScore(form.scoreB)];
    if (scores.some((n) => n !== null && (!Number.isInteger(n) || n < 0 || n > 99))) return setError('Scores must be whole numbers from 0 to 99.');
    if (form.status === 'finished' && scores.includes(null)) return setError('Enter both scores for a finished match.');

    setSubmitting(true);
    setError('');
    try {
      const [teamALogo, teamBLogo, thumbnail] = await Promise.all([form.teamALogo, form.teamBLogo, form.thumbnail].map(uploadImage));
      const body = {
        ...form, teamALogo, teamBLogo, thumbnail,
        startTime: new Date(form.startTime).toISOString(),
        scoreA: scores[0],
        scoreB: scores[1]
      };
      const { data } = editing ? await api.patch(`/matches/${match._id}`, body) : await api.post('/matches', body);
      onSaved(data);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  const team = (side, label) => (
    <div className="min-w-0 space-y-4">
      <div>
        <label className="label" htmlFor={`match-${side}`}>{label}</label>
        <input id={`match-${side}`} value={form[side]} onChange={set(side)} maxLength={100} placeholder="Team name" className="input" />
      </div>
      <ImagePicker id={`match-${side}-logo`} label={`${label} logo`} shape="logo" maxSide={256} value={form[`${side}Logo`]} onChange={put(`${side}Logo`)} />
    </div>
  );
  const score = (key, label) => (
    <div>
      <label className="label truncate" htmlFor={key}>{label}</label>
      <input id={key} type="number" min={0} max={99} inputMode="numeric" value={form[key]} onChange={set(key)} className="input text-center font-display text-lg font-semibold" />
    </div>
  );

  return (
    <Modal
      as="form"
      onSubmit={handleSubmit}
      noValidate
      title={editing ? 'Edit match' : 'Add a match'}
      onClose={onClose}
      error={error}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Add match'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        {team('teamA', 'Team A')}
        {team('teamB', 'Team B')}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <GameInput id="match-game" value={form.game} onChange={set('game')} />
        <div>
          <label className="label" htmlFor="match-competition">Competition <span className="font-normal text-subtle">(optional)</span></label>
          <input id="match-competition" value={form.competition} onChange={set('competition')} maxLength={100} placeholder="e.g. MPL Indonesia" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="match-start">Start time</label>
          <input id="match-start" type="datetime-local" value={form.startTime} onChange={set('startTime')} className="input [color-scheme:dark]" />
        </div>
        <div>
          <label className="label" htmlFor="match-form-status">Status</label>
          <select id="match-form-status" value={form.status} onChange={set('status')} className="input">
            <option value="upcoming">Upcoming</option>
            <option value="live">Live</option>
            <option value="finished">Finished</option>
          </select>
        </div>
      </div>
      {form.status !== 'upcoming' && (
        <div className="grid grid-cols-2 gap-4">
          {score('scoreA', `${form.teamA || 'Team A'} score`)}
          {score('scoreB', `${form.teamB || 'Team B'} score`)}
        </div>
      )}
      <ImagePicker id="match-thumb" label="Background picture" value={form.thumbnail} onChange={put('thumbnail')} hint="Optional. Shown softly behind the score on the match page." />
    </Modal>
  );
}
