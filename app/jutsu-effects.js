const tau = 2 * Math.PI;

function arc(ctx, x, y, radius, color, width, start = 0, length = tau) {
  ctx.beginPath();
  ctx.arc(x, y, radius, start, start + length);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function glow(ctx, x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, '#fff');
  light.addColorStop(.28, color);
  light.addColorStop(1, color + '00');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function cast(ctx, card, distance, time, color) {
  const progress = Math.min(1, time / 340);
  const x = distance * progress ** 1.5;
  ctx.shadowColor = color;
  ctx.globalAlpha = Math.min(1, time / 65, (390 - time) / 50);
  if (card === 'strike' || card === 'combo' || card === 'breaker') {
    ctx.shadowBlur = 8;
    for (let i = 0; i < 3; i++) {
      const spread = card === 'combo' ? 19 : 0;
      if (card === 'breaker') {
        ctx.fillStyle = i ? color : 'white';
        ctx.fillRect(x - 80, (i - 1) * 5, 80 - i * 7, 3);
      } else arc(ctx, x - 45 - i * 9, (i - 1) * spread, 45, i ? color : 'white', 3 - i, -.78, 1.56);
    }
    return;
  }
  for (let i = 1; i <= 22; i++) {
    const age = i / 22;
    const y = Math.sin(i * 13 + time / 55) * age * 17;
    ctx.globalAlpha = (1 - age) * .65;
    glow(ctx, Math.max(0, x - age * 95), y, 3 + (1 - age) * 10, color);
  }
  ctx.globalAlpha = Math.min(1, (390 - time) / 50);
  ctx.translate(x, 0);
  glow(ctx, 0, 0, 32, color);
  if (card === 'throwStar' || card === 'feint') {
    for (const offset of card === 'feint' ? [-16, 16] : [0]) {
      ctx.save();
      ctx.translate(0, offset);
      ctx.rotate(time / 28);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 6 : 20;
        ctx.lineTo(r * Math.cos(i * tau / 8), r * Math.sin(i * tau / 8));
      }
      ctx.fill();
      arc(ctx, 0, 0, 3, '#242225', 2);
      ctx.restore();
    }
  } else if (card === 'blast') {
    ctx.rotate(time / 65);
    ctx.fillStyle = '#ffe8be';
    ctx.fillRect(-10, -16, 20, 32);
    ctx.fillStyle = '#942b23';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('爆', -8, 6);
  } else {
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = color;
      ctx.fillRect(-65 + i * 6, i * 7, 68, 2);
    }
  }
}

function impact(ctx, attack, t, color) {
  const spread = 1 - (1 - t) ** 3;
  ctx.globalAlpha = 1 - t;
  ctx.shadowColor = color;
  ctx.shadowBlur = 7;
  if (attack.result === 'block') {
    for (let i = 0; i < 3; i++) arc(ctx, 0, 0, 30 + spread * 12 + i * 6, color, 2);
    return;
  }
  if (attack.result === 'dodge') {
    for (let i = 0; i < 7; i++) {
      const angle = tau * i / 7;
      glow(ctx, Math.cos(angle) * spread * 44, Math.sin(angle) * spread * 28 - t * 28, 22, '#cedce3');
    }
    return;
  }
  glow(ctx, 0, 0, 55 * (1 - t), color);
  arc(ctx, 0, 0, 12 + spread * 57, color, 3 * (1 - t));
  for (let i = 0; i < 18; i++) {
    ctx.rotate(tau / 18);
    const radius = spread * (45 + 34 * Math.sin(i * 17));
    if (attack.card === 'surprise') {
      arc(ctx, radius, 0, 2 + i % 5, color, 1.5);
    } else {
      ctx.fillStyle = i % 3 ? color : 'white';
      ctx.fillRect(radius, 0, (1 - t) * (7 + i % 8), 2);
    }
  }
}

// All coordinates below are relative to a seat. The canvas never takes pointer input.
function dragon(ctx, length, t) {
  const head = length * Math.min(1, t / .58) ** 2;
  ctx.shadowColor = '#ff240e';
  ctx.shadowBlur = 12;
  ctx.lineCap = 'round';
  for (let i = 0; i < 19; i++) {
    const offset = i - 9;
    ctx.beginPath();
    ctx.moveTo(-12, offset * 2);
    ctx.bezierCurveTo(head * .3, -60 + 34 * Math.sin(i * 35 + t * 22),
      head * .6, 58 + offset * 5, head, offset);
    ctx.strokeStyle = i === 9 ? '#fffad0' : i % 3 ? '#ff221685' : '#ff8935';
    ctx.lineWidth = i === 9 ? 5 : 2;
    ctx.stroke();
  }
  ctx.translate(head, 0);
  ctx.scale(.55 + .55 * Math.sin(t * Math.PI), .55 + .55 * Math.sin(t * Math.PI));
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(1, sign);
    ctx.beginPath();
    ctx.moveTo(33, 1);
    ctx.lineTo(25, 12);
    ctx.lineTo(12, 15);
    ctx.lineTo(-10, 32);
    ctx.lineTo(-4, 21);
    ctx.lineTo(-53, 40);
    ctx.lineTo(-26, 15);
    ctx.lineTo(-60, 9);
    ctx.lineTo(-15, -1);
    ctx.closePath();
    ctx.fillStyle = '#aa1008';
    ctx.fill();
    ctx.strokeStyle = '#ff9934';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 7);
    ctx.lineTo(-15, 20);
    ctx.lineTo(0, 7);
    ctx.fillStyle = '#fffbd1';
    ctx.fill();
    ctx.restore();
  }
}

function eye(ctx, t) {
  ctx.scale(1, Math.min(1, t * 7));
  ctx.beginPath();
  ctx.moveTo(-75, 0);
  ctx.quadraticCurveTo(-3, -67, 75, 0);
  ctx.quadraticCurveTo(0, 62, -75, 0);
  ctx.fillStyle = '#fff1df';
  ctx.fill();
  ctx.strokeStyle = '#160e19';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.clip();
  arc(ctx, 0, 0, 17, '#c00e23', 34);
  ctx.rotate(t * 6);
  ctx.fillStyle = '#180914';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(tau / 4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -23, 31, -6);
    ctx.quadraticCurveTo(15, -8, 8, 8);
    ctx.fill();
  }
  arc(ctx, 0, 0, 5, '#120810', 8);
  arc(ctx, 0, 0, 8, '#ff5948', 2);
}

function skillCast(ctx, event, t, dx, dy, tint) {
  const { ability, skill } = event;
  const healing = ['heal','heal-two','relay','cleanse','shed'].includes(ability);
  const guard = ['armor','armor-draw','ally-armor','forest','paper'].includes(ability);
  const control = ['bind','chains','drain','absorb','disrupt'].includes(ability);
  const color = healing ? '#55ffbc' : ability === 'koto' ? '#ff2944' : tint;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const travel = Math.min(1, t * 2.2);
  const fade = Math.min(1, t * 9, (1 - t) * 3);
  ctx.globalAlpha = fade;
  ctx.shadowColor = color;
  ctx.shadowBlur = 9;
  if (ability === 'nightGuy') {
    ctx.rotate(angle);
    dragon(ctx, length, t);
    if (t > .55) {
      ctx.translate(length, 0);
      for (let i = 0; i < 32; i++) {
        ctx.rotate(tau / 32);
        ctx.fillStyle = i % 2 ? '#ff5b25' : '#ffce82';
        ctx.fillRect((t - .55) * 260, 0, 12 + 30 * Math.sin(i * 19) ** 2, 2);
      }
    }
    return;
  }
  if (ability === 'koto') {
    ctx.save();
    eye(ctx, t);
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      const p = (t * 1.75 + i / 4) % 1;
      arc(ctx, dx * p, dy * p, 9 + p * 43, color, 2);
    }
    ctx.translate(dx, dy);
    ctx.rotate(-t * 5);
    for (let i = 0; i < 6; i++) arc(ctx, 0, 0, 15 + i * 7, color, 3, i, 4);
    return;
  }
  // A rotating seal at the caster, then a trail to the affected fighter.
  ctx.save();
  ctx.rotate(t * 4);
  const radius = 22 + 24 * Math.sin(Math.PI * travel);
  arc(ctx, 0, 0, radius, color, 2);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(tau / 12);
    ctx.fillStyle = color;
    ctx.fillRect(radius + 3, -1, i % 3 ? 3 : 11, 2);
  }
  ctx.restore();
  if (length) {
    for (let i = 0; i < 10; i++) {
      const p = Math.max(0, travel - i * .03);
      glow(ctx, dx * p, dy * p - Math.sin(p * Math.PI) * 38, 13 - i, color);
    }
  }
  ctx.translate(dx * travel, dy * travel);
  if (healing) {
    glow(ctx, 0, 0, 54, color);
    for (let i = 0; i < 18; i++) {
      const x = 40 * Math.sin(i * 12);
      const y = 43 - 98 * ((t + i * .37) % 1);
      ctx.fillStyle = '#acffdc';
      ctx.fillRect(x - 4, y, 9, 2);
      ctx.fillRect(x, y - 4, 2, 9);
    }
  } else if (guard || control) {
    ctx.rotate(control ? t * 3 : -t);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(tau / 6);
      const r = control ? 74 - travel * 42 : 35 + 12 * travel;
      ctx.beginPath();
      ctx.moveTo(r, -r * .58);
      ctx.lineTo(r, r * .58);
      if (control) ctx.lineTo(-r, -r * .58);
      ctx.strokeStyle = color;
      ctx.lineWidth = control ? 2 : 5;
      ctx.stroke();
    }
  } else if (/分身/.test(skill)) {
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1;
      glow(ctx, side * (44 + Math.cos(i * 12) * 20) * travel, Math.sin(i * 7) * 32 - t * 22, 22, '#cbe3eb');
    }
  } else if (event.element === '雷' || /千鸟|雷切/.test(skill)) {
    for (let i = 0; i < 9; i++) {
      ctx.rotate(tau / 9);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let j = 1; j <= 7; j++) ctx.lineTo(j * 10, 11 * Math.sin(i * 8 + j * 22 + Math.floor(t * 15)));
      ctx.strokeStyle = '#bdeaff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    ctx.rotate(t * 7);
    for (let i = 0; i < 16; i++) {
      ctx.rotate(tau / 16);
      const r = 18 + 35 * ((t + i * .37) % 1);
      arc(ctx, 0, 0, r, i % 3 ? color : '#fff', 2, 0, .86);
      glow(ctx, r, 0, 7, color);
    }
  }
}

export function animateJutsu(canvas, attack) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.scale(ratio, ratio);
  const style = getComputedStyle(canvas);
  const position = (key, size) => parseFloat(style.getPropertyValue(key)) * size / 100;
  const x = position('--from-x', width);
  const y = position('--from-y', height);
  const dx = position('--to-x', width) - x;
  const dy = position('--to-y', height) - y;
  const color = style.getPropertyValue('--effect').trim();
  const hitAt = attack.card === 'nightGuy' ? 620 : 330;
  const duration = attack.skill ? 1100 : hitAt + 470;
  const start = performance.now();
  let frame;
  function draw(now) {
    const time = Math.max(0, now - start);
    ctx.clearRect(0, 0, width, height);
    if (time >= duration) return;
    ctx.save();
    ctx.translate(x, y);
    if (attack.skill) {
      skillCast(ctx, attack, time / duration, dx, dy, color);
      ctx.restore();
      frame = requestAnimationFrame(draw);
      return;
    }
    ctx.rotate(Math.atan2(dy, dx));
    const distance = Math.hypot(dx, dy);
    if (time < 390 && attack.card !== 'nightGuy') {
      ctx.save();
      cast(ctx, attack.card, distance, time, color);
      ctx.restore();
    }
    if (time >= hitAt) {
      ctx.translate(distance, 0);
      impact(ctx, attack, (time - hitAt) / 470, attack.result === 'hit' ? color : '#a5eaff');
    }
    ctx.restore();
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
