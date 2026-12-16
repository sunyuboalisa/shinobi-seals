import { squads } from '../game.mjs';

export default function MatchFormat({ size, teamCount, minimum = 2, disabled, onChange }) {
  const counts = Array.from({ length: teamCount }, (_, team) => Math.ceil((size - team) / teamCount));
  return <div className="match-format">
    <label>参战人数
      <select value={size} disabled={disabled} onChange={e => {
        const next = Number(e.target.value);
        onChange(next, Math.min(next, teamCount));
      }}>
        {squads.map((_, i) => i > 0 && <option key={i} disabled={i + 1 < minimum} value={i + 1}>{i + 1} 人</option>)}
      </select>
    </label>
    <label>队伍数
      <select value={teamCount} disabled={disabled} onChange={e => onChange(size, Number(e.target.value))}>
        {squads.slice(1, size).map((_, i) => <option key={i} value={i + 2}>{i + 2} 队</option>)}
      </select>
    </label>
    <strong>{size === teamCount ? '各自为战' : counts.join(' v ')}</strong>
  </div>;
}
