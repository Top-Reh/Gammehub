import { GAME_OPTIONS } from '../games';

// Text box for a game, with suggestions.
export default function GameInput({ id, value, onChange, label = 'Game' }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label} <span className="font-normal text-subtle">(optional)</span></label>
      <input id={id} value={value} onChange={onChange} placeholder="e.g. Mobile Legends" maxLength={100} list={`${id}-options`} className="input" />
      <datalist id={`${id}-options`}>{GAME_OPTIONS.map((g) => <option key={g} value={g} />)}</datalist>
    </div>
  );
}
