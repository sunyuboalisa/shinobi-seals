'use client';

import { useState } from 'react';
import MatchFormat from './match-format.jsx';
import { roster, squads } from '../game.mjs';

export default function RoomPanel({ lan, inDialog = false, close, onPick }) {
  const [code, setCode] = useState('');
  const { session, room, busy, error, act } = lan;

  if (!session) {
    return <>
      <h2>局域网联机</h2>
      <p>输入六位房间号加入。开局前可换到空位和朋友组队，同局角色不能重复。</p>
      <div className="room-entry">
        <form onSubmit={(event) => {
          event.preventDefault();
          void act({ type: 'create' }).then((ok) => { if (ok) close(); });
        }}>
          <button className="primary" disabled={busy}>创建房间</button>
        </form>
        <form onSubmit={(event) => {
          event.preventDefault();
          void act({ type: 'join', code }).then((ok) => { if (ok) close(); });
        }}>
          <label>六位房间号<input value={code} inputMode="numeric" maxLength={6}
            onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ''))} /></label>
          <button disabled={busy || code.length !== 6}>加入房间</button>
        </form>
      </div>
      {error && <p role="alert" className="room-error">{error}</p>}
    </>;
  }

  if (!room) return <p role="status">正在连接房间…</p>;
  const selected = roster[room.seats[room.seat].character];
  const isHost = room.seat === room.host;
  const humans = room.seats.filter((seat) => seat.human).length;
  return <>
    <div className="room-heading">
      <div><h2>房间 <span className="room-code">{room.code}</span></h2>
        <p>{room.teamCount} 队 · {humans}/{room.seats.length} 位玩家</p></div>
      {!inDialog && <button disabled={busy} onClick={() => void act({ type: 'leave' })}>退出房间</button>}
    </div>
    {isHost && !room.game && <MatchFormat size={room.seats.length} teamCount={room.teamCount}
      minimum={humans} disabled={busy} onChange={(size, teamCount) => void act({ type: 'configure', size, teamCount })} />}
    <p className="format-note">按席位轮流分队，空位由电脑补齐。最后留在场上的队伍获胜。</p>
    <ol className="room-seats">
      {room.seats.map((_, i) => i).sort((a, b) => room.seats[a].team - room.seats[b].team).map((index) => {
        const seat = room.seats[index];
        const role = room.game?.fighters[index] ?? roster[seat.character];
        return <li key={index} className={`team-${seat.team}`}>
          <strong>{index + 1}席 · {role?.name ?? '空位'}</strong>
          <span>{squads[seat.team]} · {index === room.seat ? '你' : seat.human ? '玩家' : room.game ? '电脑' : '待加入'}</span>
          {room.host === index && <small>房主</small>}
          {!room.game && !seat.human && <button disabled={busy}
            onClick={() => void act({ type: 'move', seat: index })}>
            {seat.team === room.seats[room.seat].team ? '换到此位' : '加入' + squads[seat.team]}
          </button>}
        </li>;
      })}
    </ol>
    {!room.game && <div className="room-controls">
      <button className="room-selected" disabled={busy} onClick={onPick}>
        <strong>选择角色 · {selected.name}</strong>
        <span>{selected.element}属性 · {selected.skill} · {selected.hp} 点生命</span>
        <small>搜索忍者与查看技能 ›</small>
      </button>
      {isHost
        ? <button className="primary" disabled={busy} onClick={() => void act({ type: 'start' }).then((ok) => { if (ok) close(); })}>
          {humans < room.seats.length ? `开始对局 · ${room.seats.length - humans} 位电脑补位` : '开始对局'}
        </button>
        : <p role="status">等待房主开始对局。</p>}
    </div>}
    {room.game && room.game.winner !== null && isHost &&
      <button className="primary" disabled={busy} onClick={() => void act({ type: 'lobby' }).then((ok) => { if (ok) close(); })}>返回联机大厅</button>}
    {inDialog && !room.game && <button disabled={busy} onClick={() => void act({ type: 'leave' }).then((ok) => { if (ok) close(); })}>退出房间</button>}
    {error && <p role="alert" className="room-error">{error}</p>}
  </>;
}

