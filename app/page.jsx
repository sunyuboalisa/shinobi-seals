'use client';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { cards, counters, countersTarget, linkEffect, chakraLimit, distanceBetween, removableZones, roster, seatOrder, nextAlly, squads, teams } from '../game.mjs';
import { animateJutsu } from './jutsu-effects.js';
import MatchFormat from './match-format.jsx';
import RoomPanel from './room-panel.jsx';
import { useLanRoom } from './use-lan-room.js';

function affinity(role) {
  const weakness = Object.keys(counters).find(element => counters[element] === role.element);
  return `${role.element}属性 · 克${counters[role.element]} · 怕${weakness}`;
}

function skillInfo(role) {
  const cost = role.skillCost ? `${role.skillCost} 点查克拉` : '免查克拉';
  if (role.ability === 'nightGuy') return cost + (role.spent ? ' · 本局已使用' : ' · 每局一次');
  return role.cooldown ? `${cost} · 发动后停用 ${role.cooldown} 个自己的回合` : `${cost} · 每回合限一次`;
}

// Clockwise slots around the perimeter, with the local player at the bottom.
const ring = [[50,82], [17,82], [17,50], [17,18], [50,18], [83,18], [83,50], [83,82]];
function seatFor(index, player, fighters) {
  const order = seatOrder(fighters);
  const offset = (order.indexOf(index) - order.indexOf(player) + order.length) % order.length;
  return ring[Math.round(offset * ring.length / order.length)].map(value => value + '%');
}

function AttackEffect({ attack, player, fighters }) {
  const canvas = useRef(null);
  // The key changes on a new cast. Polling the same cast must not restart it.
  const event = useRef(attack);
  useEffect(() => animateJutsu(canvas.current, event.current), []);
  const [fromX, fromY] = seatFor(attack.from, player, fighters);
  const [toX, toY] = seatFor(attack.to, player, fighters);
  const label = attack.result === 'hit' ? `−${attack.damage}` : attack.result === 'dodge' ? '闪避' : '格挡';
  return <div className={`attack-effect element-${attack.element} ${attack.result}`} aria-hidden="true"
    style={{ '--from-x': fromX, '--from-y': fromY, '--to-x': toX, '--to-y': toY }}>
    <canvas ref={canvas} />
    {attack.skill ? <span className="jutsu-name">{attack.skill}</span> :
      <span className="attack-impact" style={attack.card === 'nightGuy' ? { animationDelay: '620ms' } : undefined}>{label}</span>}
  </div>;
}

const busts = new Set('ao naruto temari sakura gaara itachi sasuke madara obito kakashi guy hinata shikamaru lee ino choji asuma kiba shino kurenai neji tenten jiraiya orochimaru tsunade yamato danzo sai kankuro chiyo mei zabuza haku onoki ay bee kimimaro zetsu kisame sasori deidara nagato'.split(' '));

const costumeArt = {
  sakura: [13, 187, 188], kurenai: [94], temari: [98, 189, 190], kankuro: [100],
  ao: [104], nagato: [126], madara: [128], neji: [136], tenten: [138, 157, 158],
  lee: [140], choji: [144], ino: [146], zetsu: [164], hinata: [181, 182],
  naruto: [183, 184], sasuke: [185, 186], 'pack-12': [191, 192],
};

function GalleryPortrait({ role }) {
  const [index, setIndex] = useState(0);
  const variants = (costumeArt[role.portrait] ?? []).map(id => 'pack-' + id);
  if (role.alternate) variants.push(role.alternate);
  if (role.standee && busts.has(role.portrait)) variants.unshift(role.portrait);
  const art = variants[index - 1];
  return <div>
    <Portrait role={art ? { ...role, standee: false, portrait: art } : role} className="hero-art" />
    {variants.length > 0 && <button className="art-switch" onClick={() => setIndex((index + 1) % (variants.length + 1))}>
      切换立绘 {index + 1}/{variants.length + 1}
    </button>}
  </div>;
}

function Portrait({ role, className }) {
  if (role.portrait.startsWith('pack-')) {
    return <span className={className + ' bust'}>
      <Image src={`${basePath}/busts/${role.portrait}.webp`} alt={role.name + '立绘'} fill sizes="180px" unoptimized />
    </span>;
  }
  if (busts.has(role.portrait) && (className === 'character-art' || (className === 'hero-art' && !role.standee))) {
    return <span className={className + ' bust'}>
      <Image src={`${basePath}/busts/${role.portrait}.webp`} alt={role.name + '立绘'} fill sizes="180px" unoptimized />
    </span>;
  }
  if (role.standee && className === 'hero-art') {
    return <span className="hero-art standee">
      <Image src={`${basePath}/standees/${role.portrait}.png`} alt={role.name + '立绘'} fill sizes="160px" unoptimized />
    </span>;
  }
  return <span className={className}>
    <Image src={`${basePath}/portraits/${role.portrait}.webp`} alt="" fill sizes="(max-width: 620px) 44vw, 180px" unoptimized />
  </span>;
}

function Equipment({ fighter, details = false }) {
  const tool = cards[fighter.equipment.tool];
  const defense = cards[fighter.equipment.defense];
  return <dl className="equipment-slots" aria-label="装备">
    <div><dt>忍具</dt><dd>{tool?.name ?? '空'}</dd>{details && tool && <dd>{tool.description}</dd>}</div>
    <div><dt>防具</dt><dd>{defense?.name ?? '空'}</dd>{details && defense && <dd>{defense.description}</dd>}</div>
  </dl>;
}

function TeamFilters({ team, onChange, children }) {
  return <div className="roster-filters" role="group" aria-label="按出身筛选">
    {children}
    <button aria-pressed={team === null} onClick={() => onChange(null)}>全部</button>
    {teams.map((name, index) =>
      <button key={name} aria-pressed={team === index} onClick={() => onChange(index)}>{name}</button>)}
  </div>;
}

function SkillGuide({ player }) {
  const [team, setTeam] = useState(null);
  const [selected, setSelected] = useState(() =>
    roster.find((role) => role.portrait === player?.portrait) ?? roster[0]);
  const visibleRoles = team === null ? roster : roster.filter((role) => role.team === team);

  return <section className="skill-guide">
    <h2 id="skill-guide-title">角色技能</h2>
    <TeamFilters team={team} onChange={(nextTeam) => {
      setTeam(nextTeam);
      if (nextTeam !== null && selected.team !== nextTeam) {
        setSelected(roster.find((role) => role.team === nextTeam));
      }
    }} />
    <div className="skill-guide-layout">
      <ul className="skill-roster" aria-label="选择角色">
        {visibleRoles.map((role) => <li key={role.portrait}>
          <button className={`skill-role team-${role.team}`} aria-pressed={selected === role}
            onClick={() => setSelected(role)}>
            <Portrait role={role} className="portrait" />
            <span>{role.name}</span>
            <small>{teams[role.team]}</small>
          </button>
        </li>)}
      </ul>
      <article className={`skill-preview team-${selected.team}`} aria-live="polite" aria-atomic="true">
        <div className="skill-preview-character">
          <GalleryPortrait key={selected.portrait} role={selected} />
          <div>
            <h3>{selected.name}</h3>
            <p>{teams[selected.team]} · {selected.title}</p>
            <p>{selected.hp} 点生命</p>
            <p>{affinity(selected)}</p>
          </div>
        </div>
        <div className="skill-preview-effect">
          <h4>{selected.skill}</h4>
          <p>{selected.detail}</p>
          <small>{skillInfo(selected)}</small>
          <p>{selected.tactics}</p>
        </div>
      </article>
    </div>
  </section>;
}

const cardEntries = Object.entries(cards);
const cardTypes = [...new Set(cardEntries.map(([, card]) => card.type))];

function CardGuide() {
  const [type, setType] = useState('');
  const [selectedId, setSelectedId] = useState(cardEntries[0][0]);
  const selected = cards[selectedId];
  const visibleCards = type ? cardEntries.filter(([, card]) => card.type === type) : cardEntries;

  function filter(nextType) {
    setType(nextType);
    if (nextType && selected.type !== nextType) {
      setSelectedId(cardEntries.find(([, card]) => card.type === nextType)[0]);
    }
  }

  return <section className="skill-guide">
    <h2 id="card-guide-title">通用手牌图鉴</h2>
    <div className="roster-filters" role="group" aria-label="按牌型筛选">
      <button aria-pressed={!type} onClick={() => filter('')}>全部</button>
      {cardTypes.map((name) => <button key={name} aria-pressed={type === name} onClick={() => filter(name)}>{name}</button>)}
    </div>
    <div className="skill-guide-layout">
      <ul className="skill-roster card-guide-list" aria-label="选择手牌">
        {visibleCards.map(([id, card]) => <li key={id}>
          <button className={`card-guide-choice ${id}`} aria-pressed={selectedId === id} onClick={() => setSelectedId(id)}>
            <span className="card-guide-mark" aria-hidden="true">{card.mark}</span>
            <span><strong>{card.name}</strong><small>{card.type}</small></span>
          </button>
        </li>)}
      </ul>
      <article className="skill-preview card-guide-preview" aria-live="polite" aria-atomic="true">
        {selected.range && <p>随出招者的查克拉属性结算。火克风、风克雷、雷克土、土克水、水克火。</p>}
        <div className={`card-guide-header ${selectedId}`}>
          <span className="card-guide-mark" aria-hidden="true">{selected.mark}</span>
          <div><h3>{selected.name}</h3><p>{selected.type}{selected.bypassSubstitution ? ' · 不可替身' : ''}</p></div>
        </div>
        <div className="skill-preview-effect">
          <p>{selected.description}</p>
          {selected.cost && <p>消耗 {selected.cost} 点查克拉</p>}
          {selected.range && <small>基础攻击距离 {selected.range}</small>}
          {selected.slot && <small>装备栏位：{selected.type}</small>}
        </div>
      </article>
    </div>
  </section>;
}

function GameMenu({ onSolo, onLan, onResumeSolo, soloGame, roomCode }) {
  return <main className="menu-main">
    <section className="game-menu" aria-labelledby="menu-title">
      <div className="menu-content">
        <h1 id="menu-title">忍印</h1>
        <p className="menu-subtitle">小队对决</p>
        <div className="menu-modes">
          <button className="mode-button mode-solo" onClick={onSolo}>
            <span><strong>人机对战</strong><small>自选人数与队伍，挑战随机对手</small></span>
            <span aria-hidden="true">›</span>
          </button>
          <button className="mode-button mode-lan" onClick={onLan}>
            <span><strong>局域网联机</strong><small>{roomCode ? `返回房间 ${roomCode}` : '创建房间，或输入房间号加入'}</small></span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
        {soloGame && soloGame.winner === null && <button className="resume-solo" onClick={onResumeSolo}>继续人机对战</button>}
      </div>
      <div className="menu-art" aria-hidden="true">
        {['sasuke', 'naruto', 'sakura'].map((portrait) =>
          <Portrait key={portrait} role={roster.find((role) => role.portrait === portrait)} className={`menu-portrait menu-portrait-${portrait}`} />)}
      </div>
    </section>
  </main>;
}

export default function GamePage() {
  const [mode, setMode] = useState(null);
  const [soloGame, setGame] = useState(null);
  const [selected, setSelected] = useState(null);
  const [discard, setDiscard] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState('');
  const [examined, setExamined] = useState(null);
  const [format, setFormat] = useState({ size: 4, teamCount: 2 });
  const [picks, setPicks] = useState([]);
  const captain = picks[0] ?? null;
  const squadSize = Math.ceil(format.size / format.teamCount);
  const [query, setQuery] = useState('');
  const [rosterTeam, setRosterTeam] = useState(null);
  const dialogRef = useRef(null);
  const lan = useLanRoom();
  const lanDraft = dialog === 'lanDraft';
  const picking = lanDraft || dialog === 'restart';
  const roomChoice = lanDraft ? lan.room?.seats[lan.room.seat].character : null;
  const draftOptions = roster.flatMap((role, index) =>
    (!lanDraft || lan.room?.choices.includes(index)) && !picks.includes(index) && (rosterTeam === null || rosterTeam === role.team) &&
    [role.name, role.skill, role.title, role.element].some(text => text.includes(query.trim())) ? [index] : []);
  const rosterScrollRef = useRef(null);
  const inFlight = useRef(false);
  const online = mode === 'lan' && Boolean(lan.session);
  const screen = mode === 'solo' ? 'solo' : online ? 'lan' : 'menu';
  const game = online ? lan.room?.game : screen === 'solo' ? soloGame : null;
  const gameError = online ? lan.error : error;
  const confirming = dialog === 'surrender' || dialog === 'quit';

  const sendSolo = useCallback(async (action, current) => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(basePath + '/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: current?.id, revision: current?.revision, ...action }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.state) {
          setGame(data.state);
          setSelected(null);
          setDiscard(null);
        }
        throw new Error(data.error);
      }
      setGame(data.left ? null : data);
      setSelected(null);
      setDiscard(null);
      return true;
    } catch (failure) {
      setError(failure.message || '无法连接战场，请重试。');
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, []);

  async function send(action, current) {
    if (!online) return sendSolo(action, current);
    if (await lan.act({ ...action, revision: current?.revision })) {
      setSelected(null);
      setDiscard(null);
      return true;
    }
    return false;
  }

  useEffect(() => {
    if (confirming || screen !== 'solo' || !game || game.humanTurn || (game.response?.seat === game.player && !game.fighters[game.player].autoplay) || game.winner !== null || error) return;
    const timer = setTimeout(() => void sendSolo({ type: 'computer' }, game), 850);
    return () => clearTimeout(timer);
  }, [game, error, screen, sendSolo, confirming]);

  useEffect(() => {
    setSelected(null);
    setDiscard(null);
  }, [game?.id, game?.revision]);

  function resetDraft(next = []) {
    setPicks(next);
    setQuery('');
    setRosterTeam(null);
    if (rosterScrollRef.current) rosterScrollRef.current.scrollTop = 0;
  }

  useEffect(() => {
    if (lanDraft && (!lan.room || lan.room.game)) dialogRef.current.close();
  }, [lanDraft, lan.room]);

  async function chooseRole(index) {
    if (lanDraft) {
      if (index === roomChoice || await lan.act({ type: 'choose', character: index })) {
        dialogRef.current.close();
      }
    } else if (picks.length + 1 < squadSize) resetDraft([...picks, index]);
    else await startSolo([...picks, index]);
  }

  async function startSolo([player, ...partners]) {
    if (await sendSolo({ type: 'new', player, partners, ...format })) {
      setMode('solo');
      dialogRef.current.close();
    }
  }

  function openDialog(kind) {
    if (kind === 'restart' || kind === 'lanDraft') resetDraft();
    setDialog(kind);
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }

  const player = game?.fighters[game.player];
  const teammate = game && nextAlly(game.fighters, game.player);
  const hero = game?.fighters[examined];
  const active = game?.fighters[game.turn];
  const excess = Math.max(0, (game?.hand.length ?? 0) - (player?.life ?? 0));
  const won = Boolean(game && game.winner !== null);
  const response = game?.response;
  const autoplay = Boolean(player?.autoplay && !won);
  const responding = Boolean(!autoplay && response && response.seat === game.player);
  const waiting = online ? lan.busy : busy;
  const playable = game?.humanTurn && !waiting;
  const dying = response?.kind === 'rescue' ? response.target : null;
  const options = game?.targets[selected] ?? [];

  function selectCard(index) {
    if (responding) {
      void send({ type: 'respond', index }, game);
      return;
    }
    if (discard) {
      if (discard.includes(index)) setDiscard(discard.filter((card) => card !== index));
      else if (discard.length < excess) setDiscard([...discard, index]);
      return;
    }
    const card = cards[game.hand[index]];
    if (card.type === '补牌' || card.slot) {
      void send({ type: 'play', index, target: game.player }, game);
    } else {
      setSelected(selected === index ? null : index);
    }
  }

  async function confirmChoice() {
    if (dialog === 'quit') {
      const left = online ? await lan.act({ type: 'leave' }) : await sendSolo({ type: 'quit' }, game);
      if (!left) return;
      setMode(null);
    } else if (!await send({ type: 'surrender' }, game)) return;
    dialogRef.current.close();
  }

  function finishTurn() {
    if (excess && !discard) {
      setSelected(null);
      setDiscard([]);
      return;
    }
    void send({ type: 'end', discard: discard ?? [] }, game);
  }

  let hint = '正在进入战场…';
  if (game) {
    if (won) hint = squads[game.winner] + (player.surrendered ? '获胜 · 你已认输。' : game.winner === player.team ? '获胜 · 你赢了！' : '获胜 · 你输了。');
    else if (player.surrendered) hint = '你已认输，可以继续观战或退出对局。';
    else if (autoplay && (response?.seat ?? game.turn) === game.player) hint = '托管中，电脑将自动行动。取消托管可接手下一次操作。';
    else if (response) {
      const who = responding ? '你' : game.fighters[response.seat].name;
      hint = response.kind === 'defend'
        ? `${active.name}施放「${cards[response.card].name}」，等待${who}选择是否闪避。`
        : `${game.fighters[dying].name}濒死，还需恢复 ${response.needed} 点生命，等待${who}救援。`;
    }
    else if (!game.humanTurn) hint = player.life ? active.name + '正在行动…' : '你已退场，正在观战。';
    else if (discard) hint = '选择 ' + excess + ' 张牌弃置，剩余手牌需等于当前生命。';
    else if (cards[game.hand[selected]]) hint = '请选择「' + cards[game.hand[selected]].name + '」的目标。';
    else if (player.controlled) hint = '别天神生效中，本回合不能攻击或发动技能，仍可使用其他手牌。';
    else if (game.canUseSkill && ['nightGuy', 'koto'].includes(player.ability)) {
      hint = `「${player.skill}」目标：${game.skillRecipient}。` + (player.ability === 'nightGuy' ? '发动后自身生命降至 1，本局只能使用一次。' : '封锁目标下回合的攻击和专属技能。');
    }
    else if (player.seal) hint = `${player.seal}印已就绪，下次攻击触发${player.seal}${player.element}连携：${linkEffect(player)}。回合结束时失效。`;
    else if (teammate && game.canUseSkill) hint = `发动「${player.skill}」可为${teammate.name}留下${player.element}印，下次攻击可触发：${linkEffect({ element: teammate.element, seal: player.element })}。`;
    else hint = '点角色查看英雄牌，或选择技能牌出牌。';
  }

  return <>
    <header className="top">
      <div className="brand"><span className="seal">印</span><div><strong>忍印</strong><small>小队对决</small></div></div>
      <div className="top-actions">
        {screen !== 'menu' && <button onClick={() => setMode(null)}>主菜单</button>}
        {game && <button disabled={waiting} onClick={() => openDialog('quit')}>退出对局</button>}
        <button onClick={() => openDialog('skills')}>角色技能</button>
        <button onClick={() => openDialog('cards')}>手牌图鉴</button>
        <button onClick={() => openDialog('rules')}>游戏规则</button>
        {online && <button onClick={() => openDialog('room')}>房间 {lan.session.code}</button>}
        {screen === 'solo' && <button onClick={() => openDialog('restart')}>重新开局</button>}
      </div>
    </header>
    {screen === 'menu' ? <GameMenu soloGame={soloGame} roomCode={lan.session?.code}
      onSolo={() => openDialog('restart')}
      onLan={() => lan.session ? setMode('lan') : openDialog('room')}
      onResumeSolo={() => setMode('solo')} /> : online && !game ? <main>
      <section className="room-lobby" aria-label="联机大厅">
        <RoomPanel lan={lan} onPick={() => openDialog('lanDraft')} close={() => dialogRef.current.close()} />
      </section>
    </main> : <main>
      <section className="intro"><div><span className="eyebrow">{player ? `${squads[player.team]} · ${game.fighters.length} 人参战` : '小队对决'}</span><h1>结印，开战。</h1></div><p>最后留在场上的队伍获胜。</p></section>
      <div className="layout">
        <div>
          <section className="arena" aria-label="战场">
            <div className="arena-bar"><span>{game && '第 ' + game.round + ' 轮'}</span><span id="turn">{won ? '战斗结束' : autoplay && (response?.seat ?? game.turn) === game.player ? '电脑代打中' : game?.humanTurn ? '你的回合' : active?.name && active.name + '的回合'}</span><span>{game && '牌堆 ' + game.deckCount}</span>
              {!won && player && (player.life > 0 || dying === game.player) && <>
                <button className="concede" disabled={waiting} onClick={() => openDialog('surrender')}>认输</button>
                <button className="autoplay"  aria-pressed={autoplay} disabled={waiting}
                  onClick={() => void send({ type: 'autoplay', enabled: !autoplay }, game)}>
                  {autoplay ? '取消托管' : '开启托管'}
                </button></>}</div>
            <div className={`formation round-table ${game?.fighters.length > 4 ? 'large-table' : ''}`}>
              <div className="table-surface" aria-hidden="true"><span>印</span></div>
                {game?.fighters.map((fighter, index) => {
                  const targetable = playable && options.includes(index);
                  const counter = targetable && cards[game.hand[selected]].type === '攻击' && countersTarget(player, fighter);
                  const [seatX, seatY] = seatFor(index, game.player, game.fighters);
                  const distance = distanceBetween(game.fighters, game.player, index);
                  const equipped = Object.values(fighter.equipment).filter(Boolean);
                  const classes = ['fighter', `team-${fighter.team}`, game.turn === index && !won && 'current', targetable && 'target', !fighter.life && dying !== index && 'out'].filter(Boolean).join(' ');
                  return <button key={fighter.name} className={classes} title={targetable ? `对${fighter.name}出牌` : `查看${fighter.name}的英雄牌`}
                    style={{ '--seat-x': seatX, '--seat-y': seatY }}
                    onClick={() => {
                      if (targetable && cards[game.hand[selected]].type === '策略') {
                        setExamined(index);
                        openDialog('strategy');
                      } else if (targetable) {
                        void send({ type: 'play', index: selected, target: index }, game);
                      } else {
                        setExamined(index);
                        openDialog('hero');
                      }
                    }}>
                    <Portrait role={fighter} className="portrait" />
                    <span className="identity">
                      <strong>{fighter.name}{index === game.player && <em>你</em>}{fighter.autoplay && !won && fighter.life > 0 && <em>托管</em>}</strong>
                      <small className="seat-team">{index + 1}席 · {fighter.element} · {squads[fighter.team]}{distance > 0 && ` · 距离 ${distance}`}</small>
                      {counter && <small className="seat-status">克制 · {fighter.phased ? '破' + fighter.skill : fighter.armor ? '破护甲' : '命中削查克拉'}</small>}
                      {fighter.seal && <small className="seat-status">{fighter.seal}印 · {linkEffect(fighter)}</small>}
                      <span className="life"><span style={{ '--life': fighter.life / fighter.hp * 100 + '%' }} /></span>
                      <small>{dying === index ? '濒死 · 等待救援' : fighter.life ? <>生命 {fighter.life}/{fighter.hp} · 手牌 {fighter.handCount}</> : fighter.surrendered ? '已认输' : '已退场'}</small>
                      {online && lan.room?.seats[index] && index !== game.player &&
                        <small>{lan.room.seats[index].human ? '玩家' : '电脑'}</small>}
                      {fighter.life > 0 && (fighter.armor > 0 || fighter.phased || fighter.bound || fighter.controlled) &&
                        <small className="seat-status">{[fighter.armor && '护甲', fighter.phased && fighter.skill, fighter.bound && '束缚', fighter.controlled && '别天神'].filter(Boolean).join(' · ')}</small>}
                      {equipped.length > 0 && <span className="seat-equipment">
                        {equipped.map((id) => <span className={`equipped-${cards[id].slot}`} key={id}>
                          <span className="equipment-type">{cards[id].type}</span>{cards[id].name}
                        </span>)}
                      </span>}
                    </span>
                  </button>;
                })}
              {game?.skillEffect && <AttackEffect key={`${game.id}:skill:${game.skillEffect.sequence}`}
                attack={game.skillEffect} player={game.player} fighters={game.fighters} />}
              {game?.attack && <AttackEffect key={`${game.id}:${game.revision}`} attack={game.attack} player={game.player} fighters={game.fighters} />}
            </div>
            <div className="hint" role="status">{gameError || hint} {!online && error && game && !game.humanTurn && !responding && !won && <button onClick={() => void send({ type: 'computer' }, game)}>重试</button>}</div>
          </section>
          <section className="hand-area" aria-label="我的手牌">
            <div className="hand-bar"><h2>我的手牌 <span id="count">{game?.hand.length}</span>
              {player && <span className="chakra">查克拉 {player.chakra}/{chakraLimit}</span>}</h2><div className="actions">
              {responding ? <>
                {[...new Set(response.options.map(i => game.hand[i]))].map(id =>
                  <button className="primary" key={id} disabled={waiting}
                    onClick={() => void send({ type: 'respond', index: game.hand.indexOf(id) }, game)}>
                    {cards[id].name}{cards[id].healing ? ' +' + cards[id].healing : ''}
                  </button>)}
                <button disabled={waiting} onClick={() => void send({ type: 'respond', index: null }, game)}>
                  {response.kind === 'defend' ? '不闪避' : '放弃救援'}
                </button>
              </> : <>
              {player && <button title={player.detail} disabled={!playable || !!discard || !game.canUseSkill} onClick={() => void send({ type: 'skill' }, game)}>{player.skill} · {player.spent ? '已使用' : player.controlled ? '别天神控制中' : player.readyRound > game.round ? `第 ${player.readyRound} 轮可用` : player.skillCost ? `${player.skillCost} 点` : '免费'}</button>}
              <button className="primary" disabled={!playable || (!!discard && discard.length !== excess)} onClick={finishTurn}>
                {discard ? '确认弃牌 ' + discard.length + '/' + excess : '结束回合'}
              </button>
            </>}
            </div></div>
            {player && <p className="player-skill"><strong>{player.skill} · {affinity(player)}</strong> · {player.detail} {skillInfo(player)}</p>}
            {player && <Equipment fighter={player} />}
            <div className="hand-content">
              {player && <article className={`hand-profile team-${player.team}`} aria-label="我的角色和身份">
                <Portrait role={player} className="hand-profile-art" />
                <div className="hand-profile-info">
                  <strong>{player.name}</strong>
                  <span>队伍 · {squads[player.team]}</span>
                  <small>生命 {player.life}/{player.hp}</small>
                  <small>目标：淘汰其他队伍</small>
                </div>
              </article>}
              <div className="hand">
                {game?.hand.length === 0 && '当前没有手牌。'}
                {game?.hand.map((id, index) => {
                  const card = cards[id];
                  const chosen = selected === index || Boolean(discard?.includes(index));
                  return <button key={index} className={'technique ' + id + (chosen ? ' chosen' : '')} aria-pressed={chosen}
                    disabled={responding ? waiting || !response.options.includes(index) : !playable || (!discard && !game.targets[index].length)} onClick={() => selectCard(index)}>
                    <span className="card-top"><span>{card.range && player.element + "·"}{card.bypassSubstitution ? '不可替身' : card.type}</span><span>{card.range ? `距离 ≤ ${card.range + game.rangeBonus}` : '◇'}</span></span>
                    <b>{card.mark}</b><strong>{card.name}</strong>
                    {card.range && <span className="chakra">{player.element}克{counters[player.element]}</span>}
                    {card.cost && <span className="chakra">{card.cost} 点查克拉{player.chakra < card.cost ? ' · 不足' : ''}</span>}<small>{card.description}</small>
                  </button>;
                })}
              </div>
            </div>
          </section>
        </div>
        <aside><h2>战斗记录</h2><ol id="log" aria-label="战斗记录">{game?.log.toReversed().map((message, index) => <li key={index}>{message}</li>)}</ol></aside>
      </div>
    </main>}
    <dialog ref={dialogRef} onClose={() => { if (confirming) setDialog(''); }} className={picking ? 'roster-dialog' : dialog === 'skills' || dialog === 'cards' ? 'skill-dialog' : undefined}
      aria-labelledby={confirming ? 'confirm-title' : dialog === 'skills' ? 'skill-guide-title' : dialog === 'cards' ? 'card-guide-title' : picking ? 'roster-title' : dialog === 'rules' ? 'rules-title' : undefined}>
      {confirming ? <section>
        <h2 id="confirm-title">{dialog === 'quit' ? '退出对局？' : '确认认输？'}</h2>
        <p>{dialog === 'quit'
          ? online ? '你将离开房间并返回主菜单。若对局仍在进行，电脑会接手你的席位。' : '本局进度将清除，返回主菜单后无法继续本局。'
          : '你的忍者会立即退场，无法再被救援。队友仍可继续战斗，你可以留在场边观战。'}</p>
        {gameError && <p role="alert">{gameError}</p>}
        <div className="actions">
          <button disabled={waiting} onClick={() => dialogRef.current.close()}>取消</button>
          <button className="concede" disabled={waiting || !game || (dialog === 'surrender' && (won || (!player.life && dying !== game.player)))}
            onClick={() => void confirmChoice()}>{dialog === 'quit' ? '确认退出' : '确认认输'}</button>
        </div>
      </section> : dialog === 'strategy' ? hero && options.includes(examined) && <section>
        <h2>{cards[game.hand[selected]].name} · {hero.name}</h2>
        <p>{game.hand[selected] === 'steal' ? '选中的牌将加入你的手牌。' : '选中的牌将进入弃牌堆。'}</p>
        <div className="identity-choices">
          {removableZones(hero).map(zone => {
            const item = cards[hero.equipment[zone]];
            return <button key={zone} disabled={!playable} onClick={() => {
              dialogRef.current.close();
              void send({ type: 'play', index: selected, target: examined, zone }, game);
            }}>
              {zone === 'hand' ? `随机手牌 1 张（共 ${hero.handCount} 张）` : `${item.type} · ${item.name}`}
            </button>;
          })}
        </div>
      </section> : dialog === 'room' ? <RoomPanel lan={lan} onPick={() => openDialog('lanDraft')} inDialog close={() => {
        setMode('lan');
        dialogRef.current.close();
      }} /> : picking ? <section className="roster-picker">
        <div className="draft-heading">
          <div>
            <h2 id="roster-title">{captain === null ? '选择你的忍者' : '为' + roster[captain].name + '选择搭档'}</h2>
            <p>{lanDraft ? '点击卡片选定角色，其他玩家已选的角色会自动隐藏。' : captain === null ? '最后留在场上的队伍获胜。' : '已选：' + picks.map(i => roster[i].name).join('、') + ' · 还需选 ' + (squadSize - picks.length) + ' 人'}</p>
          </div>
          {!lanDraft && captain === null && <MatchFormat {...format} disabled={busy}
            onChange={(size, teamCount) => setFormat({ size, teamCount })} />}
          {captain !== null && <div className="actions">
            <button disabled={busy} onClick={() => resetDraft()}>重选自己</button>
            <button className="primary" disabled={busy} onClick={() => void startSolo(picks)}>随机补齐</button>
          </div>}
        </div>
        <TeamFilters team={rosterTeam} onChange={(team) => {
          setRosterTeam(team);
          rosterScrollRef.current.scrollTop = 0;
        }}>
          <input type="search" aria-label="搜索忍者或技能" placeholder={`搜索忍者或技能 · ${draftOptions.length} 可选`}
            value={query} onChange={event => {
              setQuery(event.target.value);
              rosterScrollRef.current.scrollTop = 0;
            }} />
        </TeamFilters>
        <div className="roster-options" ref={rosterScrollRef}>
          {!draftOptions.length && <p className="empty-roster">
            <Image src={basePath + "/busts/pack-153.webp"} width={70} height={70} alt="" unoptimized />
            没有符合条件的忍者
            <button onClick={() => { setQuery(''); setRosterTeam(null); }}>清空筛选</button>
          </p>}
          <div className="choices">{draftOptions.map(index => {
            const role = roster[index];
            return <button className={`character-card team-${role.team}`} disabled={lanDraft ? lan.busy : busy} key={role.name}
              aria-pressed={lanDraft ? roomChoice === index : undefined}
              onClick={() => void chooseRole(index)}>
            <Portrait role={role} className="character-art" />
            <span className="character-team">{roomChoice === index && '已选 · '}{teams[role.team]}</span>
            {captain !== null && <span className="link-preview">
              {roster[picks.at(-1)].element}{role.element} · {linkEffect({ element: role.element, seal: roster[picks.at(-1)].element })}
            </span>}
            <strong>{role.name}</strong>
            <span className="character-stats">{role.title} · {role.hp} 点生命<br />{affinity(role)}</span>
            <span className="character-skill"><b>{role.skill}</b><span className="skill-cost">{skillInfo(role)}</span>{role.detail}</span>
          </button>;
          })}</div>
        </div>
        {(lanDraft ? lan.error : error) && <p role="alert">{lanDraft ? lan.error : error}</p>}
      </section> : dialog === 'hero' && hero ? <>
        <h2>{hero.name}</h2>
        <div className={`hero-details team-${hero.team}`}>
          <Portrait role={hero} className="hero-art" />
          <div>
            <p className="hero-affiliation">{teams[hero.origin]} · {hero.title}</p>
            <p>{dying === examined ? `濒死 · 还需恢复 ${response.needed} 点生命` : hero.life ? `生命 ${hero.life}/${hero.hp} · 手牌 ${hero.handCount} · 查克拉 ${hero.chakra}/${chakraLimit}` : '已退场'}</p>
            {examined !== game.player && hero.life > 0 && player.life > 0 &&
              <p>与你的距离：{distanceBetween(game.fighters, game.player, examined)}</p>}
            <p>{affinity(hero)}{hero.seal && ` · ${hero.seal}印：${linkEffect(hero)}`}</p>
            <h3>{hero.skill}</h3>
            <p>{hero.detail}</p>
            <p>{skillInfo(hero)}{!hero.spent && hero.readyRound > game.round && ` · 第 ${hero.readyRound} 轮恢复`}</p>
            <p>{hero.tactics}</p>
            <Equipment fighter={hero} details />
          </div>
        </div>
      </> : dialog === 'skills' ? <SkillGuide player={player} /> : dialog === 'cards' ? <CardGuide /> : <>
        <section className="rules">
          <h2 id="rules-title">游戏规则</h2>
          <p className="win-rule"><strong>最后一支仍有忍者存活的队伍获胜。</strong><br />
            救援结束后才判定退场。即使你先退场，只要队友还在，你仍有机会获胜。</p>
          <details open>
            <summary>人数与分队</summary>
            <p>人机对战在选人页设置，联机由房主在大厅设置。可选 2 至 8 人，至少两队，默认 2 对 2。</p>
            <p>6 人分 3 队就是 2 对 2 对 2。队数等于人数时各自为战。人数不能平分时，排在前面的队伍各多一人。</p>
            <p>可以跨村组队，同一角色形态不能重复。人机可自选队友或随机补齐。联机可换到空位，开局时电脑补齐空位。</p>
          </details>
          <details>
            <summary>托管、退出与认输</summary>
            <p>「主菜单」保留当前对局。退出人机对战会清除进度，退出联机房间则由电脑接手。认输时自己的忍者直接退场，不再接受救援，队友仍可继续战斗。</p>
            <p>点击战场右上角的「开启托管」，电脑会代你出牌、发动技能、弃牌、闪避和救援。点击「取消托管」可接手下一次操作，已结算的行动保留。每局默认手动。</p>
            <p>人机对战需保持在对战页面。联机只要有玩家保持房间连接，托管就会继续。</p>
          </details>
          <details>
            <summary>回合、距离与查克拉</summary>
            <p>按席位编号依次行动。每人起手 4 张，先手首回合摸 1 张，其他回合摸 2 张。通常每回合可攻击一次、发动专属技能一次。结束时手牌超过生命值的部分需要弃掉。</p>
            <p>初始 1 点查克拉，每回合开始恢复 2 点，最多 5 点。费用按牌面扣除，攻击被闪避也会消耗查克拉。牌堆用尽时重洗弃牌。</p>
            <p>沿圆桌走较短的路径，相邻距离为 1，退场席位跳过。攻击距离受忍具、技能与连携影响，治疗不限距离。</p>
          </details>
          <details>
            <summary>属性克制与队友连携</summary>
            <p>火克风、风克雷、雷克土、土克水、水克火。通用攻击继承出招者属性。克制时优先破自动闪避，其次破一层护甲，否则造成伤害时削减 1 点查克拉。每次只触发一项。</p>
            <p>发动专属技能给下一位存活队友留下属性印。下次攻击消耗印，即使被闪避也会消耗。未用的印在该队友回合结束时消失。</p>
            <p>风火增加 1 点射程，水雷穿甲，水土获得护甲，同属性摸 1 张牌，其他组合恢复 1 点查克拉。组合顺序不限。</p>
          </details>
          <details>
            <summary>出牌、装备与闪避</summary>
            <p>选牌后点击高亮目标。补牌、装备可直接使用。忍具和防具各限一件，换下的装备进入弃牌堆。护身软甲每回合重整，防风斗篷抵挡距离至少为 2 的攻击伤害 1 点。</p>
            <p>变身术可夺取距离 1 的敌人的牌，扰乱术可弃掉任意距离敌人的牌。可指定装备或随机取一张手牌。策略牌不占攻击次数。</p>
            <p>自动闪避优先结算。替身术挡不住佯攻投掷和瞬身突袭。瞬身之术仅限距离至少为 2 的攻击。夜凯无视反应牌，仍可能被自动闪避。</p>
          </details>
          <details>
            <summary>濒死、救援与战场消耗</summary>
            <p>生命降至 0 或以下时，先自救，再由存活队友按行动顺序依次救援。可连续使用治疗牌，补到至少 1 点生命即可存活。无牌自动跳过。</p>
            <p>救援失败就退场，跳过后续回合。队伍全员退场才被淘汰。场上若仍有多支队伍，对战继续。</p>
            <p>从第 16 轮起，每名忍者在自己回合开始时失去 1 点生命，之后每 3 轮增加 1 点。</p>
          </details>
        </section>
      </>}
      {!confirming && <form method="dialog"><button>{screen === 'menu' ? '返回主菜单' : game ? '返回战场' : '关闭'}</button></form>}
    </dialog>
  </>;
}
