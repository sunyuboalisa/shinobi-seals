import { randomInt, randomUUID } from 'node:crypto';
import { actingSeat, autoTurn, createRoomBattle, validFormat, roster } from '../../../game.mjs';
import { applyPlayerAction, readAction, snapshot } from '../battle.mjs';

export const runtime = 'nodejs';

const rooms = new Map();
const roomLifetime = 2 * 60 * 60 * 1000;
const computerDelay = 850;

function availableCharacters(room, seat) {
  return roster.flatMap((_, index) =>
    !room.seats.some((member, position) =>
      member?.character === index && position !== seat) ? [index] : []);
}

function roomView(room, seat, knownRevision = -1) {
  const attack = room.attackRevision > knownRevision ? room.game?.lastAttack : null;
  return {
    code: room.code, seat, host: room.host, teamCount: room.teamCount,
    seats: room.seats.map((member, position) => ({
      human: Boolean(member), character: member?.character ?? null, team: position % room.teamCount,
    })),
    choices: room.game ? [] : availableCharacters(room, seat),
    game: room.game ? snapshot(room.code, room, seat, attack) : null,
    attackRevision: room.attackRevision,
  };
}

function advanceRevision(room, previousAttack, now) {
  room.revision++;
  room.botAt = now + computerDelay;
  if (room.game.lastAttack !== previousAttack) room.attackRevision = room.revision;
}

function fail(error, status = 400) {
  return Response.json({ error }, { status });
}

export async function POST(request) {
  const action = await readAction(request);
  if (!action) return fail('请求格式无效。');
  const now = Date.now();
  if (action.type === 'create') {
    for (const [code, room] of rooms) if (now - room.touched > roomLifetime) rooms.delete(code);
    if (rooms.size >= 500) return fail('房间已满，请稍后再试。', 503);

    let code;
    do { code = String(randomInt(100000, 1000000)); } while (rooms.has(code));
    const room = {
      code, seats: [null, null, null, null], teamCount: 2,
      host: 0, revision: 0, attackRevision: -1, touched: now, game: null,
    };
    const token = randomUUID();
    room.seats[0] = { token, character: availableCharacters(room, 0)[0] };
    rooms.set(code, room);
    return Response.json({ token, ...roomView(room, 0) });
  }

  const room = rooms.get(action.code);
  if (!room || now - room.touched > roomLifetime) {
    if (room) rooms.delete(room.code);
    return fail('房间不存在或已关闭。', 404);
  }
  if (action.type === 'join') {
    if (room.game) return fail('房间已经开局。', 409);
    const seat = room.seats.indexOf(null);
    if (seat < 0) return fail('房间已经坐满。', 409);
    const token = randomUUID();
    room.seats[seat] = { token, character: availableCharacters(room, seat)[0] };
    room.touched = now;
    return Response.json({ token, ...roomView(room, seat) });
  }

  if (typeof action.token !== 'string') return fail('房间身份已失效。', 403);
  const seat = room.seats.findIndex((member) => member?.token === action.token);
  if (seat < 0) return fail('房间身份已失效。', 403);
  room.touched = now;

  switch (action.type) {
    case 'configure': {
      if (room.host !== seat || room.game) return fail('仅房主可在开局前调整赛制。', 409);
      const { size, teamCount } = action;
      if (!validFormat(size, teamCount)) return fail('人数或队伍数无效。');
      const humans = room.seats.filter(Boolean);
      if (humans.length > size) return fail('人数不能少于已加入的玩家数。', 409);
      const seats = room.seats.slice(0, size);
      while (seats.length < size) seats.push(null);
      for (const member of room.seats.slice(size).filter(Boolean)) seats[seats.indexOf(null)] = member;
      room.host = seats.indexOf(room.seats[room.host]);
      room.seats = seats;
      room.teamCount = teamCount;
      return Response.json(roomView(room, room.host));
    }
    case 'move': {
      const destination = action.seat;
      if (room.game || !Number.isInteger(destination) || room.seats[destination] !== null) {
        return fail('该席位已不可用。', 409);
      }
      room.seats[destination] = room.seats[seat];
      room.seats[seat] = null;
      if (room.host === seat) room.host = destination;
      return Response.json(roomView(room, destination));
    }
    case 'leave':
      room.seats[seat] = null;
      if (!room.seats.some(Boolean)) rooms.delete(room.code);
      else if (room.host === seat) room.host = room.seats.findIndex(Boolean);
      return Response.json({ left: true });
    case 'choose':
      if (room.game || !availableCharacters(room, seat).includes(action.character)) return fail('该角色不可选。', 409);
      room.seats[seat].character = action.character;
      break;
    case 'start':
      if (room.host !== seat || room.game) return fail('只有房主可以开始尚未开局的房间。', 409);
      room.game = createRoomBattle(room.seats.map((member) => member?.character), room.teamCount);
      advanceRevision(room, null, now);
      break;
    case 'lobby':
      if (room.host !== seat || !room.game || room.game.winner === null) return fail('房主可在对局结束后返回大厅。', 409);
      room.game = null;
      room.attackRevision = -1;
      break;
    case 'state':
      if (room.game && room.game.winner === null && now >= room.botAt) {
        const acting = actingSeat(room.game);
        if (room.seats[acting] && !room.game.fighters[acting].autoplay) break;
        const previousAttack = room.game.lastAttack;
        autoTurn(room.game);
        advanceRevision(room, previousAttack, now);
      }
      break;
    default: {
      if (!room.game) return fail('房间还未开局。', 409);
      if (action.type === 'autoplay') {
        if (!applyPlayerAction(room.game, seat, action)) return fail('当前无法切换托管。', 409);
        if (actingSeat(room.game) === seat) room.botAt = now + computerDelay;
        room.revision++;
        break;
      }
      if (action.revision !== room.revision) return fail('战况已更新，请重新操作。', 409);
      const previousAttack = room.game.lastAttack;
      if (!applyPlayerAction(room.game, seat, action)) return fail('当前无法执行该操作。');
      advanceRevision(room, previousAttack, now);
    }
  }
  return Response.json(roomView(room, seat, action.revision));
}
