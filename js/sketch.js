let skyShare = 0;
let cam = { x: 0, y: 0, zoom: 1, tx: 0, ty: 0, tzoom: 1 };
let endDim = 0;
let endDimT = 0;
let mePos = { x: 0, y: 0 };

let bubbles = [];
let sparks = [];
let rings = [];
let pops = [];
let deathFlashes = [];
let linesFade = 1;

function setup() {
  createCanvas(windowWidth, windowHeight).parent('stage');
  pixelDensity(min(2, displayDensity()));
  textFont(SANS);
  makeColours();
  pickNewWorld();
  makeWorld();
  placeEveryone();
  updateTopBar();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  placeEveryone();
  if (typeof state.focus === 'number') showPosts(state.focus);
}

function placeEveryone() {
  let R = min(width, height);
  mePos.x = width / 2;
  mePos.y = height * 0.47;
  let n = state.friends.length;

  for (let i = 0; i < users.length; i++) {
    let u = users[i];
    let k = state.friends.indexOf(u.id);

    if (k >= 0) {
      u.angle = -HALF_PI + k * TWO_PI / n + 0.35;
      if (u.px === undefined || !u.wasFriend) {
        u.px = mePos.x + cos(u.angle) * R * 0.2;
        u.py = mePos.y + sin(u.angle) * R * 0.17;
      }
      u.wasFriend = true;
    } else if (u.isOmen) {
      let a = -HALF_PI + 0.35 + PI / max(n, 2);
      u.px = mePos.x + cos(a) * R * 0.11;
      u.py = mePos.y + sin(a) * R * 0.1;
    } else {
      u.wasFriend = false;
      u.px = boxX(u.nx);
      u.py = boxY(u.ny);
    }
  }
}

function boxX(x) {
  return 40 + x * (width - 80);
}
function boxY(y) {
  return 70 + y * (height - 190);
}

function worldToScreen(x, y) {
  return {
    x: (x - width / 2 - cam.x) * cam.zoom + width / 2,
    y: (y - height / 2 - cam.y) * cam.zoom + height / 2
  };
}

function draw() {
  cam.x = lerp(cam.x, cam.tx, 0.05);
  cam.y = lerp(cam.y, cam.ty, 0.05);
  cam.zoom = lerp(cam.zoom, cam.tzoom, 0.05);

  let year = state.ended ? filmYear() : state.year;
  skyShare = lerp(skyShare, deadCount[year - START_YEAR] / users.length, 0.03);
  drawSky(skyShare);

  push();
  translate(width / 2, height / 2);
  scale(cam.zoom);
  translate(-width / 2 - cam.x, -height / 2 - cam.y);

  moveFriends();
  placeLabels(year);
  drawGalaxy(skyShare);
  drawStrangers(year);
  drawFriendLines(year);
  drawFriends(year);

  if (state.friends.length > 0) {
    drawMe(mePos.x, mePos.y, myLook(), 16);
    noStroke();
    fill(236, 232, 223);
    textAlign(CENTER);
    textSize(12.5);
    text(state.nickname, mePos.x, mePos.y + 34);
  }

  drawRings();
  drawPops();
  drawSparks();
  drawBubbles();
  pop();

  endDim = lerp(endDim, endDimT, 0.04);
  if (endDim > 0.01) drawDim(endDim);

  drawFocusView();
  nextBubble();
  strangerTalks();
  if (scene) runScene();
  else if (phone) drawPhone();
  placeCards();
}

function drawDim(k) {
  let ctx = drawingContext;
  let grad = ctx.createRadialGradient(width / 2, height / 2, min(width, height) * 0.07, width / 2, height / 2, min(width, height) * 0.42);
  grad.addColorStop(0, 'rgba(2, 3, 8, 0)');
  grad.addColorStop(1, 'rgba(2, 3, 8, ' + 0.93 * k + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

function drawSky(deadShare) {
  let ctx = drawingContext;
  let cx = width / 2;
  let cy = height * 0.47;
  let r = 18 - 8 * deadShare;
  let g = 26 - 12 * deadShare;
  let b = 54 - 34 * deadShare;
  let grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, max(width, height) * 0.7);
  grad.addColorStop(0, 'rgb(' + r + ',' + g + ',' + b + ')');
  grad.addColorStop(1, '#04060c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  noStroke();
  for (let i = 0; i < backgroundStars.length; i++) {
    let s = backgroundStars[i];
    fill(255, 255 * s.alpha * (1 - deadShare * 0.6));
    rect(s.x * width, s.y * height, s.size, s.size);
  }

  let light = 1 - deadShare * 0.7;
  let t = millis() / 1000;
  for (let i = 0; i < lowDust.length; i++) {
    let d = lowDust[i];
    ctx.globalAlpha = d.alpha * light * (0.8 + 0.2 * sin(t + i));
    ctx.fillStyle = d.colour;
    ctx.fillRect(d.x * width, d.y * height, d.size, d.size);
  }
  ctx.globalAlpha = 1;
}

function drawGalaxy(deadShare) {
  let ctx = drawingContext;
  let light = 1 - deadShare * 0.7;
  let cx = boxX(0.5);
  let cy = boxY(0.47);
  let rx = (width - 80) / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, diskTilt());
  let grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  grad.addColorStop(0, 'rgba(255,205,150,' + 0.4 * light + ')');
  grad.addColorStop(0.25, 'rgba(255,190,130,' + 0.2 * light + ')');
  grad.addColorStop(0.55, 'rgba(220,180,150,' + 0.06 * light + ')');
  grad.addColorStop(1, 'rgba(170,160,200,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();

  let t = millis() / 1000;
  for (let i = 0; i < galaxyDust.length; i++) {
    let d = galaxyDust[i];
    ctx.globalAlpha = d.alpha * light * (0.8 + 0.2 * sin(t + i));
    ctx.fillStyle = d.colour;
    ctx.fillRect(boxX(d.x), boxY(d.y), d.size, d.size);
  }
  ctx.globalAlpha = 1;

  glow(mePos.x, mePos.y, min(width, height) * 0.12, COL.core, 0.45 * light);
}

function moveFriends() {
  let R = min(width, height);
  for (let i = 0; i < state.friends.length; i++) {
    let u = users[state.friends[i]];
    let m = min(memoryCount(u.id), 20) / 20;
    let r = R * (0.22 - 0.1 * m);
    u.px = lerp(u.px, mePos.x + cos(u.angle) * r, 0.03);
    u.py = lerp(u.py, mePos.y + sin(u.angle) * r * 0.85, 0.03);
  }
}

let labels = [];
let labelUp = {};

function overlaps(a, b) {
  return abs(a.x - b.x) < (a.w + b.w) / 2 && abs(a.y - b.y) < (a.h + b.h) / 2;
}

function friendLine(u, year) {
  if (u.id === bestFriend() && statusOf(u, year) === 'alive') return 'Best friend · ' + ageIn(u, year);
  return statusText(u, year);
}

function placeLabels(year) {
  labels = [];
  labelUp = {};
  if (state.friends.length === 0) return;
  textSize(12.5);
  labels.push({ x: mePos.x, y: mePos.y, w: 34, h: 34 });
  labels.push({ x: mePos.x, y: mePos.y + 30, w: textWidth(state.nickname) + 10, h: 18 });
  for (let u of users) {
    if (u.isOmen) labels.push({ x: u.px, y: u.py + 12, w: 56, h: 22 });
  }
  for (let f of state.friends) {
    labels.push({ x: users[f].px, y: users[f].py, w: 26, h: 26 });
  }
  for (let f of state.friends) {
    let u = users[f];
    textSize(12.5);
    let w = textWidth(u.name);
    textSize(10.5);
    w = max(w, textWidth(friendLine(u, year))) + 10;
    let below = { x: u.px, y: u.py + 37, w: w, h: 32 };
    let above = { x: u.px, y: u.py - 31, w: w, h: 32 };
    let hitsBelow = labels.some(function (b) { return overlaps(below, b); });
    let hitsAbove = labels.some(function (b) { return overlaps(above, b); });
    labelUp[f] = hitsBelow && !hitsAbove;
    labels.push(labelUp[f] ? above : below);
  }
}

function clearAround(x, y) {
  let d = 99;
  for (let b of labels) {
    let dx = max(0, abs(x - b.x) - b.w / 2);
    let dy = max(0, abs(y - b.y) - b.h / 2);
    d = min(d, sqrt(dx * dx + dy * dy));
  }
  return constrain(d / 16, 0, 1);
}

function flashProgress(id, length) {
  for (let i = 0; i < deathFlashes.length; i++) {
    if (deathFlashes[i].id === id) {
      let k = (millis() - deathFlashes[i].start) / length;
      if (k < 1) return k;
    }
  }
  return null;
}

function drawStrangers(year) {
  let t = millis() / 1000;
  for (let i = 0; i < users.length; i++) {
    let u = users[i];
    if (isFriend(u.id)) continue;
    let clear = u.isOmen ? 1 : clearAround(u.px, u.py);
    if (clear <= 0) continue;
    drawingContext.globalAlpha = clear;
    let status = statusOf(u, year);

    if (status === 'alive') {
      let k = 0.7 + 0.3 * sin(t * 1.3 + u.twinkle);
      glow(u.px, u.py, 6, u.colour, 0.7 * k);
      noStroke();
      fill(255, 252, 245, 255 * (0.85 + 0.15 * k));
      circle(u.px, u.py, 2.6);
      continue;
    }

    let k = flashProgress(u.id, 1400);
    if (k !== null) {
      glow(u.px, u.py, 18 * (1 - k), COL.white, 0.8 * (1 - k));
      fill(255, 255 * (1 - k));
      circle(u.px, u.py, 4 * (1 - k) + 1);
    }

    let yearsGone = year - u.deathYear;
    if (status === 'deleted') {
      if (yearsGone < 8) dashedCircle(u.px, u.py, 4.5, 0.5 * (1 - yearsGone / 8));
      continue;
    }

    let size = u.isOmen ? 12 : 9.5;
    gravestone(u.px, u.py, size, 0.85);

    if (status === 'later') {
      fill(226, 104, 98);
      circle(u.px + 4, u.py - 5, 3.4);
    }
    if (status === 'entrust') {
      goldOutline(u.px, u.py, size);
      if (yearsGone < 3) {
        let T = trusteeOf(u);
        stroke(232, 196, 106, 90 * (1 - yearsGone / 3));
        strokeWeight(0.8);
        line(u.px, u.py, T.px, T.py);
      }
    }
    if (status === 'memorial') {
      candle(u.px + size * 0.75, u.py + size * 0.35, u.isOmen ? 0.8 : 0.6);
      if (u.isOmen) {
        fill(200, 205, 220, 180);
        textSize(10);
        textAlign(CENTER);
        text(u.name, u.px, u.py + 17);
      }
    }
  }
  drawingContext.globalAlpha = 1;
}

function drawFriendLines(year) {
  for (let i = 0; i < state.friends.length; i++) {
    let u = users[state.friends[i]];
    let status = statusOf(u, year);
    let m = min(memoryCount(u.id), 20) / 20;
    let pop = popFor(u.id);

    if (status === 'deleted') {
      drawingContext.setLineDash([4, 6]);
      stroke(200, 205, 225, 45 * linesFade);
      strokeWeight(1);
    } else {
      let a = status === 'alive' ? 70 + 170 * m : 50 + 50 * m;
      stroke(180, 200, 255, min(255, a + 150 * pop) * linesFade);
      strokeWeight(1 + 3 * m + 2 * pop);
    }
    line(mePos.x, mePos.y, u.px, u.py);
    drawingContext.setLineDash([]);

    if (status === 'entrust') {
      let T = trusteeOf(u);
      let gone = trusteeGone(u, year);
      stroke(232, 196, 106, gone ? 60 : 160);
      strokeWeight(1);
      if (gone) drawingContext.setLineDash([3, 5]);
      line(u.px, u.py, T.px, T.py);
      drawingContext.setLineDash([]);
      if (!gone) glow(T.px, T.py, 10, COL.goldLight, 0.5);
    }
  }

  if (state.mySetting === 'entrust' && state.trustee !== null && (state.ended || state.year >= state.trusteeYear)) {
    let T = users[state.trustee];
    let gone = isGone(T, year);
    stroke(232, 196, 106, gone ? 40 : 220);
    strokeWeight(1.6);
    if (gone) drawingContext.setLineDash([3, 5]);
    line(mePos.x, mePos.y, T.px, T.py);
    drawingContext.setLineDash([]);
  }
}

function drawGoingOut(u, d) {
  let c = color('hsl(' + u.hue + ',40%,88%)');
  let ease = 1 - pow(1 - d, 3);

  let star = 1 - constrain(d / 0.5, 0, 1);
  glow(u.px, u.py, 30, c, 0.5 * star);
  noStroke();
  fill(red(c), green(c), blue(c), 255 * star);
  circle(u.px, u.py, 12);

  noFill();
  stroke(red(c), green(c), blue(c), 140 * (1 - d));
  strokeWeight(1);
  circle(u.px, u.py, 24 + 110 * ease);

  noStroke();
  for (let i = 0; i < 12; i++) {
    let x = u.px + sin(i * 2.4) * (6 + (i % 4) * 5) + sin(d * 3 + i) * 4;
    let y = u.py - 4 - (10 + (i % 5) * 9) * ease;
    fill(red(c), green(c), blue(c), 220 * (1 - d) * (i % 3 === 0 ? 1 : 0.6));
    circle(x, y, 1.5 + (i % 3) * 0.6);
  }
}

function drawFriends(year) {
  let best = bestFriend();
  for (let i = 0; i < state.friends.length; i++) {
    let f = state.friends[i];
    let u = users[f];

    let k = flashProgress(f, 1800);
    if (k !== null) glow(u.px, u.py, 60 * (1 - k), COL.white, 0.7 * (1 - k));

    let stone = 1;
    if (dying && dying.ids.includes(f)) {
      let d = (millis() - dying.start) / dying.ms;
      if (d < 1) {
        drawGoingOut(u, d);
        stone = constrain((d - 0.35) / 0.65, 0, 1);
      } else dying = null;
    }

    drawingContext.globalAlpha = stone;
    let status = drawFriend(u, u.px, u.py, 1, year);
    drawingContext.globalAlpha = 1;

    noStroke();
    textAlign(CENTER);
    textSize(12.5);
    let top = labelUp[f] ? u.py - 38 : u.py + 30;
    if (status === 'deleted') fill(200, 200, 205, 110);
    else fill(236, 232, 223, 235);
    text(u.name, u.px, top);

    textSize(10.5);
    if (f === best && status === 'alive') fill(207, 174, 110);
    else fill(134, 139, 152, 220);
    text(friendLine(u, year), u.px, top + 15);

    if (state.unread[f]) {
      fill(236, 232, 223);
      circle(u.px - 11, u.py - 11, 5);
    }
  }
}

function myLook() {
  if (!state.ended || !state.showMe) return 'alive';
  if (!state.meReported) return 'later';
  return state.mySetting;
}

function drawRings() {
  for (let i = rings.length - 1; i >= 0; i--) {
    let k = (millis() - rings[i].start) / 1600;
    if (k >= 1) {
      rings.splice(i, 1);
      continue;
    }
    noFill();
    stroke(236, 232, 223, 180 * (1 - k));
    strokeWeight(1);
    circle(rings[i].x, rings[i].y, 20 + 80 * k);
  }
}

function starPos(id) {
  if (id === -1) return mePos;
  return { x: users[id].px, y: users[id].py };
}

function drawSparks() {
  for (let i = sparks.length - 1; i >= 0; i--) {
    let s = sparks[i];
    let k = (millis() - s.start) / s.duration;
    if (k >= 1) {
      sparks.splice(i, 1);
      if (s.whenDone) s.whenDone();
      continue;
    }
    let a = starPos(s.from);
    let b = starPos(s.to);
    let fade = 1;
    let far = k;
    if (s.lost) {
      far = k * 0.55;
      fade = min(1, (1 - k) / 0.5);
    }
    let x = lerp(a.x, b.x, far);
    let y = lerp(a.y, b.y, far);
    glow(x, y, 14, s.colour, 0.8 * fade);
    noStroke();
    fill(255, 255 * fade);
    circle(x, y, 6);
  }
}

function drawBubbles() {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    let b = bubbles[i];
    let k = (millis() - b.start) / b.duration;
    if (k >= 1) {
      bubbles.splice(i, 1);
      continue;
    }
    let a = 1;
    if (k < 0.1) a = k / 0.1;
    if (k > 0.85) a = (1 - k) / 0.15;

    let p = starPos(b.id);
    let h = b.small ? 20 : 28;
    push();
    translate(p.x, p.y - (b.small ? 14 : 30));
    if (k < 0.1) scale(0.8 + 2 * k);
    textSize(b.small ? 10.5 : 12);
    let w = textWidth(b.text) + (b.small ? 14 : 26);
    let bx = constrain(p.x, w / 2 + 8, width - w / 2 - 8) - p.x;
    stroke(236, 232, 223, 70 * a);
    strokeWeight(1);
    fill(52, 58, 82, 190 * a);
    rect(bx - w / 2, -h, w, h, h / 2);
    noStroke();
    fill(236, 232, 223, 120 * a);
    circle(0, 4, 3);
    fill(236, 232, 223, 255 * a);
    textAlign(CENTER, CENTER);
    text(b.text, bx, -h / 2);
    pop();
  }
}

function drawFocusView() {
  if (state.focus === null) {
    state.focusFade = 0;
    return;
  }
  state.focusFade = lerp(state.focusFade, 1, 0.12);
  noStroke();
  fill(4, 6, 14, 215 * state.focusFade);
  rect(0, 0, width, height);
  if (width <= 820) return;

  let x = width * 0.16;
  let y = height * 0.45;

  let name = state.nickname;
  let small = '';
  if (state.focus === 'me') {
    drawMe(x, y, 'alive', 28);
  } else {
    let u = users[state.focus];
    drawFriend(u, x, y, 2.4, state.year);
    name = u.name;
    small = statusText(u, state.year);
  }
  fill(238, 240, 247);
  textAlign(CENTER);
  textStyle(BOLD);
  textSize(16);
  text(name, x, y + 62);
  textStyle(NORMAL);
  textSize(12);
  fill(154, 161, 184);
  text(small, x, y + 82);
}

function strangerTalks() {
  if (state.ended || state.focus !== null || state.friends.length === 0) return;
  if (millis() < state.nextStrangerLine || millis() < nextBubbleTime) return;
  if (bubbles.length > 0 || bubbleLine.length > 0 || cards.length > 0 || deathOpen) return;
  state.nextStrangerLine = millis() + 4000 + random(3000);
  nextBubbleTime = millis() + BUBBLE_GAP;

  let alive = users.filter(function (u) {
    return !isFriend(u.id) && !isGone(u, state.year);
  });
  if (alive.length > 0) showBubble(random(alive).id, random(STRANGER_LINES), 2600, true);
}

function memoryPop(id, amount) {
  if (!isFriend(id) || amount <= 0) return;
  pops.push({ id: id, start: millis() });
}

function popFor(id) {
  let k = 0;
  for (let i = 0; i < pops.length; i++) {
    if (pops[i].id === id) k = max(k, 1 - (millis() - pops[i].start) / 1600);
  }
  return max(0, k);
}

function drawPops() {
  pops = pops.filter(function (p) { return millis() - p.start < 1600; });
  textAlign(CENTER);
  textSize(13);
  noStroke();
  for (let i = 0; i < pops.length; i++) {
    let u = users[pops[i].id];
    let k = (millis() - pops[i].start) / 1600;
    let x = (u.px + mePos.x) / 2;
    let y = (u.py + mePos.y) / 2 - 10 - 24 * k;
    fill(214, 226, 255, 255 * (1 - k));
    text('+memories', x, y);
  }
}

let bubbleLine = [];
let nextBubbleTime = 0;
let BUBBLE_GAP = 1800;

function queueBubble(id, text, duration, post) {
  bubbleLine.push([id, text, duration, millis(), post === true]);
  if (bubbleLine.length > 3) bubbleLine.shift();
}

function nextBubble() {
  bubbleLine = bubbleLine.filter(function (b) {
    return millis() - b[3] < 15000 && !(b[4] && isGone(users[b[0]], state.year));
  });
  if (state.ended || bubbleLine.length === 0 || millis() < nextBubbleTime) return;
  if (cards.length > 0 || bubbles.length > 0 || deathOpen) return;
  let b = bubbleLine.shift();
  showBubble(b[0], b[1], b[2]);
  nextBubbleTime = millis() + b[2] + BUBBLE_GAP;
}

function showBubble(id, text, duration, small) {
  bubbles = bubbles.filter(function (b) { return b.id !== id; });
  bubbles.push({ id: id, text: text, start: millis(), duration: duration, small: small === true });
}

function sendSpark(from, to, duration, whenDone, colour, lost) {
  sparks.push({ from: from, to: to, start: millis(), duration: duration, whenDone: whenDone, colour: colour || COL.spark, lost: lost });
}

function starUnderMouse() {
  let mx = (mouseX - width / 2) / cam.zoom + width / 2 + cam.x;
  let my = (mouseY - height / 2) / cam.zoom + height / 2 + cam.y;
  for (let i = 0; i < state.friends.length; i++) {
    let u = users[state.friends[i]];
    if (dist(u.px, u.py, mx, my) < 30) return u.id;
  }
  if (dist(mePos.x, mePos.y, mx, my) < 26) return 'me';
  return null;
}

function canClickStars() {
  return !state.ended && state.focus === null && state.friends.length > 0;
}

function mousePressed(e) {
  if (!e || e.target.tagName !== 'CANVAS') return;
  if (state.focus !== null) {
    closeFocus();
    return;
  }
  if (!canClickStars()) return;
  let hit = starUnderMouse();
  if (hit === 'me') openMe();
  else if (hit !== null) openFriend(hit);
}

function mouseMoved() {
  if (canClickStars() && starUnderMouse() !== null) cursor(HAND);
  else cursor(ARROW);
}

function keyPressed() {
  if (keyCode === ESCAPE && state.focus !== null) closeFocus();
}
