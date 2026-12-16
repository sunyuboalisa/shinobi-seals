import { surrender, actingSeat, respond, responseOptions, attackRangeBonus, endTurn, play, skillTarget, targets, useSkill } from '../../game.mjs';

export function snapshot(id, match, player, attack = null) {
  const { game, revision } = match;
  const manual = !game.fighters[player].autoplay;
  const humanTurn = manual && game.turn === player && !game.pending && game.winner === null;
  const pending = game.pending;
  const response = pending && {
    kind: pending.kind, seat: pending.seat, target: pending.target,
    card: pending.attack?.card, needed: pending.needed,
    options: manual && pending.seat === player ? responseOptions(game) : [],
  };
  const skillRecipient = humanTurn ? skillTarget(game) : null;
  const hand = game.fighters[player].hand;
  return {
    id, revision, humanTurn, response, hand, attack, skillEffect: game.lastSkill, player, round: game.round,
    rangeBonus: humanTurn ? attackRangeBonus(game) : 0,
    turn: game.turn, winner: game.winner, deckCount: game.deck.length,
    log: game.log.slice(-50), canUseSkill: Boolean(skillRecipient), skillRecipient: skillRecipient?.name,
    targets: hand.map((card) => humanTurn ? targets(game, card) : []),
    fighters: game.fighters.map(({ hand, ...role }) => ({ ...role, handCount: hand.length })),
  };
}

export async function readAction(request) {
  try {
    const action = await request.json();
    return action && typeof action === 'object' && !Array.isArray(action) ? action : null;
  } catch {
    return null;
  }
}

export function applyPlayerAction(game, player, action) {
  if (game.winner !== null) return false;
  const fighter = game.fighters[player];
  if (action.type === 'surrender') return surrender(game, player);
  if (action.type === 'autoplay') {
    if (typeof action.enabled !== 'boolean' || (!fighter.life && game.pending?.target !== player)) return false;
    fighter.autoplay = action.enabled;
    game.log.push(fighter.name + (action.enabled ? '开启了托管。' : '取消了托管。'));
    return true;
  }
  if (fighter.autoplay || actingSeat(game) !== player) return false;
  if (game.pending) return action.type === 'respond' && respond(game, action.index);
  switch (action.type) {
    case 'play':
      return Number.isInteger(action.index) && Number.isInteger(action.target) && play(game, action.index, action.target, action.zone);
    case 'skill':
      return useSkill(game);
    case 'end':
      return Array.isArray(action.discard) && endTurn(game, action.discard);
    default:
      return false;
  }
}
