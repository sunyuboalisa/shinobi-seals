import { randomUUID } from 'node:crypto';
import { actingSeat, autoTurn, createRoomBattle, validFormat, roster } from '../../../game.mjs';
import { applyPlayerAction, readAction, snapshot } from '../battle.mjs';

export const runtime = 'nodejs';

const matches = new Map();
const lifetime = 2 * 60 * 60 * 1000;
const matchLimit = 1000;

export async function POST(request) {
  const action = await readAction(request);
  if (!action) return Response.json({ error: '请求格式无效。' }, { status: 400 });
  const now = Date.now();
  if (action.type === 'new') {
    const { size = 4, teamCount = 2 } = action;
    const partners = action.partners ?? (action.partner == null ? [] : [action.partner]);
    if (!validFormat(size, teamCount) || !Array.isArray(partners) || partners.length >= Math.ceil(size / teamCount)) {
      return Response.json({ error: '请检查人数、队伍数和搭档数量。' }, { status: 400 });
    }
    const picks = [action.player, ...partners];
    if (picks.some(i => !Number.isInteger(i) || !roster[i]) || new Set(picks).size !== picks.length) {
      return Response.json({ error: '请选用不同的有效角色。' }, { status: 400 });
    }
    const lineup = Array(size).fill(null);
    picks.forEach((id, index) => { lineup[index * teamCount] = id; });
    for (const [id, match] of matches) {
      if (now - match.touched > lifetime) matches.delete(id);
    }
    if (matches.size >= matchLimit) {
      return Response.json({ error: '战场已满，请稍后再试。' }, { status: 503 });
    }
    const id = randomUUID();
    const match = { game: createRoomBattle(lineup, teamCount), revision: 0, touched: now };
    matches.set(id, match);
    return Response.json(snapshot(id, match, match.game.player));
  }

  const match = matches.get(action.id);
  if (action.type === 'quit') {
    matches.delete(action.id);
    return Response.json({ left: true });
  }
  if (!match || now - match.touched > lifetime) {
    if (match) matches.delete(action.id);
    return Response.json({ error: '对局已失效，请重新开局。' }, { status: 404 });
  }
  const { game } = match;
  if (action.revision !== match.revision) {
    return Response.json({ error: '战况已更新，请重试。', state: snapshot(action.id, match, game.player) }, { status: 409 });
  }
  const previousAttack = game.lastAttack;
  if (game.winner === null && (actingSeat(game) !== game.player || game.fighters[game.player].autoplay) && action.type === 'computer') {
    autoTurn(game);
  } else if (!applyPlayerAction(game, game.player, action)) {
    return Response.json({ error: '当前无法执行该操作。' }, { status: 400 });
  }
  match.revision++;
  match.touched = now;
  const attack = game.lastAttack === previousAttack ? null : game.lastAttack;
  return Response.json(snapshot(action.id, match, game.player, attack));
}
