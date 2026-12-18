// Credit for matches that come from a data service. Their terms ask for exactly this text.
export default function MatchSource({ matches, className = '' }) {
  if (!matches.some((m) => m.source === 'PandaScore')) return null;
  return (
    <p className={`text-xs text-subtle ${className}`}>
      <a href="https://pandascore.co" target="_blank" rel="noopener noreferrer" className="hover:text-ink">Source: PandaScore</a>
    </p>
  );
}
