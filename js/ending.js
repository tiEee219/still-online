let scene = null;
let phone = null;
let FILM_SPEED = 0.8;

let INK = [236, 232, 223];
let MUTE = [134, 139, 152];
let FAINT = [91, 96, 108];
let RED = [196, 113, 111];

function fillC(c, a) {
  fill(c[0], c[1], c[2], a === undefined ? 255 : a);
}

function strokeC(c, a) {
  stroke(c[0], c[1], c[2], a === undefined ? 255 : a);
}

function witness() {
  if (state.witness !== undefined) return state.witness;
  let year = state.endBaseYear || min(me.deathYear, END_YEAR);
  let list = friendsByMemories(year);
  return list.length ? list[0] : null;
}

function filmYear() {
  return min(state.endYear, END_YEAR);
}

function subtitle(text) {
  $('cap').classList.remove('on');
  $('lifeT').classList.remove('on');
  $('sub').classList.remove('on');
  setTimeout(function () {
    $('sub').innerHTML = text;
    if (text) $('sub').classList.add('on');
  }, 350);
}

function messageScreen(html, buttonText, next, noText) {
  $('crossTxt').innerHTML = html;
  $('crossGo').textContent = buttonText;
  $('crossNo').textContent = noText || '';
  $('crossNo').hidden = !noText;
  state.afterCross = next;
  state.crossAt = state.year;
  state.crossEvent = currentEvent;
  $('cross').classList.remove('hide');
}

function startEnding() {
  if (!state.crossSeen && crossYear) {
    state.crossSeen = true;
    clearAnimations();
    let first = "You didn't live to see this.";
    let when = 'In ' + crossYear;
    if (me.deathYear === crossYear) {
      first = 'You passed away in ' + crossYear + '.';
      when = 'That same year';
    }
    if (me.deathYear > crossYear) first = 'You missed this.';
    messageScreen(first + '<br><br>' + when + ', for the first time,<br>more of those earliest users had passed away than were still alive.<br><br>Still Online was slowly becoming a digital graveyard.', 'Continue', startEnding);
    return;
  }

  if (me.survived && !state.survivalShown) {
    state.survivalShown = true;
    let left = livingCount[END_YEAR - START_YEAR];
    let still = 'no one else is still here.';
    if (left === 1) still = 'only 1 is still here.';
    if (left > 1) still = 'only ' + left + ' are still here.';
    messageScreen("2100.<br>You're " + (20 + END_YEAR - START_YEAR) + ', and still online.<br><br>Of the ' + users.length +
      ' people who joined with you,<br>' + still,
      "But one day, you'll pass away too →", startEnding);
    return;
  }

  let year = me.deathYear;
  state.lonely = false;
  if (state.friends.length > 0 && friendsByMemories(year).length === 0) {
    let lastDeath = 0;
    for (let f of state.friends) lastDeath = max(lastDeath, users[f].deathYear);
    year = lastDeath - 1;
    state.lonely = true;
  }
  state.endBaseYear = year;
  state.endYear = year;
  state.imagined = me.survived || state.lonely;
  state.ended = true;

  closeFocus();
  closeAI();
  $('aiTab').classList.remove('on');
  removeAllCards();
  $('tl').style.opacity = 0;
  $('tl').style.pointerEvents = 'none';
  $('legend').classList.remove('on');
  $('pushes').innerHTML = '';
  playEnding(state.mySetting);
}

function playEnding(kind) {
  if (kind === 'entrust' && state.trustee === null) state.trustee = witness();
  if (!state.seenEndings.includes(kind)) state.seenEndings.push(kind);
  state.showMe = false;
  state.meReported = false;
  state.witness = undefined;
  state.witness = witness();
  birthdayRun++;
  linesFade = 1;
  phone = null;
  resetCamera();
  $('endGo').classList.remove('on');
  fadeMusic(FILM_VOLUME, 3000);
  scene = { steps: buildScene(kind), i: 0, started: false };
}

function resetCamera() {
  cam.tx = 0;
  cam.ty = 0;
  cam.tzoom = 1;
  endDimT = 0;
}

function closeUpOnMe(zoom) {
  cam.tx = mePos.x - width / 2;
  cam.ty = mePos.y - height / 2;
  cam.tzoom = zoom;
  endDimT = 1;
}

function lookAtFriends() {
  let left = mePos.x;
  let right = mePos.x;
  let top = mePos.y;
  let bottom = mePos.y;
  for (let f of state.friends) {
    left = min(left, users[f].px);
    right = max(right, users[f].px);
    top = min(top, users[f].py);
    bottom = max(bottom, users[f].py);
  }
  let zoom = min(1.5, width * 0.44 / (right - left + 160), height * 0.7 / (bottom - top + 160));
  cam.tzoom = zoom;
  cam.tx = (left + right) / 2 - width / 2 + width * 0.2 / zoom;
  cam.ty = (top + bottom) / 2 - height / 2;
}

function runScene() {
  let step = scene.steps[scene.i];
  if (!step) {
    scene = null;
    fadeMusic(0, 6000);
    $('endGo').classList.add('on');
    if (phone) drawPhone();
    return;
  }
  if (!scene.started) {
    scene.started = true;
    scene.startTime = millis();
    if (step.start) step.start();
  }
  let k = min(1, (millis() - scene.startTime) / (step.time * FILM_SPEED));
  if (step.update) step.update(k);
  if (phone) drawPhone();

  let y = phone && !phone.leaving ? phone.year : filmYear();
  if ($('yr').textContent !== String(y)) {
    $('yr').textContent = y;
    $('age').textContent = state.nickname + (y > state.endBaseYear ? ' · gone' : ' · age ' + (20 + y - START_YEAR));
    showCount(min(y, END_YEAR));
  }

  if (k >= 1) {
    scene.i++;
    scene.started = false;
  }
}

$('endGo').onclick = function () {
  $('endGo').classList.remove('on');
  subtitle('');
  hidePhone();
  endDimT = 0;
  showChooseAgain();
};

function hidePhone() {
  if (phone) phone.leaving = true;
}

function newPhone(screen) {
  phone = { screen: screen, alpha: 0, year: state.endYear, items: [], notes: [], badge: 0, typed: '', dissolve: 0 };
}

function tapAt(rx, ry) {
  phone.highlight = { rx: rx, ry: ry, start: millis() };
  setTimeout(function () {
    if (phone) phone.tap = { rx: rx, ry: ry, start: millis() };
  }, 700);
}

function drawPhone() {
  let h = min(560, height - 190);
  let w = h * 0.5;
  let x = width * 0.68 - w / 2;
  let y = (height - h) / 2 - 10;
  if (width <= 820) {
    h = min(560, height - 300);
    w = h * 0.5;
    x = (width - w) / 2;
    y = (height - 109 - h) / 2;
  }
  if (height <= 500 && width > height) {
    h = height - 32;
    w = h * 0.5;
    x = width - 236 - w;
    y = 16;
  }
  if (phone.leaving) phone.alpha -= 0.06;
  else phone.alpha = min(1, phone.alpha + 0.04);
  if (phone.alpha <= 0) {
    phone = null;
    return;
  }

  let k = min(1, h / 500);
  push();
  translate(x, y);
  scale(k);
  x = 0;
  y = 0;
  w = w / k;
  h = h / k;
  drawingContext.globalAlpha = phone.alpha;

  fill(5, 6, 10);
  strokeC(INK, 50);
  strokeWeight(1);
  rect(x, y, w, h, 36);

  let s = { x: x + 9, y: y + 9, w: w - 18, h: h - 18 };
  noStroke();
  fill(9, 11, 18);
  rect(s.x, s.y, s.w, s.h, 28);

  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.roundRect(s.x, s.y, s.w, s.h, 28);
  drawingContext.clip();

  fillC(MUTE);
  textSize(10.5);
  textAlign(LEFT, TOP);
  text(phone.year, s.x + 20, s.y + 14);
  textAlign(RIGHT, TOP);
  text('76%', s.x + s.w - 20, s.y + 14);
  fill(0);
  rect(s.x + s.w / 2 - 34, s.y + 10, 68, 18, 9);
  textAlign(LEFT, TOP);

  if (phone.screen === 'profile' || phone.screen === 'memorial') drawProfileScreen(s);
  if (phone.screen === 'photo') drawPhotoScreen(s);
  if (phone.screen === 'chat') drawChatScreen(s);
  if (phone.screen === 'pending') drawPendingScreen(s);
  if (phone.screen === 'lock') drawLockScreen(s);
  if (phone.screen === 'report') drawReportScreen(s);
  if (phone.counter) drawCounter(s);
  drawTaps(s);

  drawingContext.restore();
  pop();
}

function phoneLine(s, y) {
  strokeC(INK, 28);
  strokeWeight(1);
  line(s.x + 16, y, s.x + s.w - 16, y);
  noStroke();
}

function phoneCard(x, y, w, h) {
  fill(236, 232, 223, 8);
  strokeC(INK, 28);
  strokeWeight(1);
  rect(x, y, w, h, 10);
  noStroke();
}

function avatar(x, y, d, size, who) {
  noFill();
  stroke(who ? who.colour : state.myColour);
  strokeWeight(1.2);
  circle(x, y, d);
  noStroke();
  fillC(INK);
  textAlign(CENTER, CENTER);
  textFont(SERIF);
  textSize(size);
  text(who ? who.name[0] : state.nickname[0], x, y);
  textFont(SANS);
  textAlign(LEFT, TOP);
}

function phoneTitle(words, x, y, size) {
  fillC(INK);
  textFont(SERIF);
  textSize(size || 19);
  text(words, x, y);
  textFont(SANS);
}

function profileHeader(s, sub) {
  avatar(s.x + s.w * 0.15, s.y + s.h * 0.12, 34, 17);
  phoneTitle(state.nickname, s.x + s.w * 0.27, s.y + s.h * 0.085);
  fillC(MUTE);
  textSize(10.5);
  text(sub, s.x + s.w * 0.27, s.y + s.h * 0.134);
  phoneLine(s, s.y + s.h * 0.185);
}

function drawProfileScreen(s) {
  let left = s.x + s.w * 0.06;
  let cardW = s.w * 0.88;

  profileHeader(s, (phone.screen === 'memorial' ? 'Memorial' : 'Age ' + (20 + filmYear() - START_YEAR)) + ' · Joined 2026');

  if (phone.screen === 'memorial') {
    glow(s.x + s.w * 0.87, s.y + s.h * 0.115, 16, COL.candle, 0.7);
    fill(207, 174, 110);
    ellipse(s.x + s.w * 0.87, s.y + s.h * 0.117, 5, 10);
  }

  let bottom = s.y + s.h * (phone.screen === 'memorial' ? 0.78 : 0.97);
  let y = s.y + s.h * 0.21;
  for (let it of phone.items) {
    textSize(13);
    let more = !it.photo && it.from === undefined && textWidth(it.text + ' ') > s.w * 0.8 ? 16 : 0;
    let h = it.photo ? s.h * 0.36 : s.h * 0.12 + more;
    if (y + h > bottom) break;
    if (it.photo) {
      phoneCard(left, y, cardW, h);
      fillC(MUTE);
      textSize(10.5);
      text(it.caption, left + s.w * 0.04, y + s.h * 0.022);
      image(it.photo, left + s.w * 0.04, y + s.h * 0.07, s.w * 0.8, s.w * 0.8 * 0.62);
      if (phone.screen === 'profile' && phone.highlight && millis() - phone.highlight.start < 900) {
        noFill();
        strokeC(INK, 200);
        strokeWeight(1.5);
        rect(left, y, cardW, h, 10);
        noStroke();
      }
      y += s.h * 0.39;
    } else if (it.from !== undefined) {
      let k = min(1, (millis() - it.start) / 1500);
      fill(207, 174, 110, 30);
      stroke(207, 174, 110, 200 - 110 * k);
      strokeWeight(1 + (1 - k));
      rect(left, y, cardW, h, 10);
      noStroke();
      avatar(left + s.w * 0.1, y + h / 2, 26, 13, users[it.from]);
      fillC(INK);
      textSize(13);
      text(it.text, left + s.w * 0.2, y + s.h * 0.022);
      fill(207, 174, 110);
      textSize(10);
      text(it.small, left + s.w * 0.2, y + s.h * 0.078);
      y += s.h * 0.14;
    } else {
      phoneCard(left, y, cardW, h);
      fillC(INK);
      textSize(13);
      text(it.text, left + s.w * 0.04, y + s.h * 0.022, s.w * 0.8);
      fillC(FAINT);
      textSize(10);
      text(it.small, left + s.w * 0.04, y + s.h * 0.078 + more);
      y += s.h * 0.14 + more;
    }
  }

  if (phone.screen === 'memorial' && !phone.counter) {
    phoneCard(left, s.y + s.h * 0.8, cardW, s.h * 0.085);
    textSize(13);
    if (phone.typed) fillC(INK);
    else fillC(FAINT);
    text(phone.typed || 'Write something...', left + s.w * 0.04, s.y + s.h * 0.826);
  }
}

function drawPhotoScreen(s) {
  let g = phone.photo;
  let ph = s.w * 0.62;
  let top = s.y + s.h * 0.3;
  let cols = 16;
  let rows = 10;
  let tw = s.w / cols;
  let th = ph / rows;

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let delay = ((i * 7 + j * 13) % 23) / 23 * 0.7;
      let k = constrain((phone.dissolve - delay) / 0.3, 0, 1);
      if (k >= 1) continue;
      drawingContext.globalAlpha = phone.alpha * (1 - k);
      image(g, s.x + i * tw, top + j * th + k * 40, tw + 0.5, th + 0.5,
        i * g.width / cols, j * g.height / rows, g.width / cols, g.height / rows);
    }
  }
  drawingContext.globalAlpha = phone.alpha;

  fillC(MUTE);
  textSize(10.5);
  textAlign(CENTER, TOP);
  text(phone.caption, s.x + s.w / 2, top + ph + 16);
  if (phone.dissolve >= 1) {
    fillC(INK, 200);
    textFont(SERIF);
    textSize(20);
    text('Post deleted', s.x + s.w / 2, top + ph / 2 - 10);
    textFont(SANS);
  }
}

function drawChatScreen(s) {
  textAlign(CENTER, CENTER);
  phoneTitle(state.nickname, s.x + s.w / 2, s.y + 62);
  phoneLine(s, s.y + 86);

  fillC(FAINT);
  textSize(12.5);
  text('No messages here any more', s.x + s.w / 2, s.y + s.h / 2);
  noFill();
  strokeC(INK, 28);
  drawingContext.setLineDash([3, 4]);
  rect(s.x + 24, s.y + s.h / 2 - 40, s.w - 48, 80, 10);
  drawingContext.setLineDash([]);
  noStroke();
}

function drawPendingScreen(s) {
  textAlign(LEFT, CENTER);
  phoneTitle('Accounts I look after', s.x + 18, s.y + 62, 17);

  let bx = s.x + s.w - 32;
  let by = s.y + 62;
  if (phone.frozen) {
    noFill();
    strokeC(FAINT, 200);
    strokeWeight(1);
    circle(bx, by, 28);
    noStroke();
    fillC(FAINT);
  } else {
    fillC(RED);
    circle(bx, by, 28);
    fill(20, 22, 28);
  }
  textAlign(CENTER, CENTER);
  textSize(12);
  text(phone.badge, bx, by);
  phoneLine(s, s.y + 88);

  textAlign(LEFT, TOP);
  let y = s.y + 104;
  for (let note of phone.notes.slice(-6)) {
    phoneCard(s.x + 14, y, s.w - 28, 52);
    fillC(RED);
    circle(s.x + 28, y + 26, 5);
    fillC(INK);
    textSize(12);
    textAlign(LEFT, CENTER);
    text(note, s.x + 40, y, s.w - 66, 52);
    textAlign(LEFT, TOP);
    y += 60;
  }
}

function drawReportScreen(s) {
  profileHeader(s, 'Birthday today');

  phoneCard(s.x + 14, s.y + s.h * 0.235, s.w - 28, s.h * 0.43);
  fillC(INK);
  textSize(14);
  text('Report a death', s.x + 30, s.y + s.h * 0.27);
  fillC(MUTE);
  textSize(12);
  text('Has ' + state.nickname + " passed away? Please let us know, and we'll act according to their choice.", s.x + 30, s.y + s.h * 0.34, s.w - 60);

  phoneButton(s, 0.5, 'Report death', true);
  phoneButton(s, 0.6, 'Not now', false);
}

function phoneButton(s, ry, words, filled) {
  let w = s.w * 0.7;
  let h = 34;
  let x = s.x + (s.w - w) / 2;
  let y = s.y + s.h * ry - h / 2;
  if (filled) {
    fillC(INK);
    rect(x, y, w, h, 17);
    fill(20, 22, 28);
  } else {
    noFill();
    strokeC(INK, 28);
    strokeWeight(1);
    rect(x, y, w, h, 17);
    noStroke();
    fillC(INK);
  }
  textAlign(CENTER, CENTER);
  textSize(12.5);
  text(words, s.x + s.w / 2, y + h / 2);
  textAlign(LEFT, TOP);
}

function birthdayCard(s, y, year, room, h) {
  phoneCard(s.x + 14, y, s.w - 28, h);
  avatar(s.x + 40, y + 30, 24, 13);
  fillC(MUTE);
  textSize(10);
  text('Birthday · ' + year, s.x + 62, y + 13);
  fillC(INK);
  textSize(13);
  text(state.nickname, s.x + 62, y + 30, s.w - 96 - room);
}

function drawLockScreen(s) {
  fillC(INK);
  textAlign(CENTER, TOP);
  textFont(SERIF);
  textSize(48);
  text(phone.year, s.x + s.w / 2, s.y + 58);
  textFont(SANS);

  let tall = s.w < 250;
  let step = tall ? 100 : 74;
  let fits = max(1, floor((s.h - 140) / step));
  let shown = phone.notes.slice(-fits);
  let y = s.y + 132;

  for (let i = 0; i < shown.length; i++) {
    let n = shown[i];
    birthdayCard(s, y, n.year, tall ? 0 : 86, tall ? 90 : 64);

    let bw = 86;
    let bh = 26;
    let bx = tall ? s.x + 62 : s.x + s.w - 26 - bw;
    let by = tall ? y + 54 : y + 19;
    if (n.sent) {
      noFill();
      strokeC(FAINT, 200);
      strokeWeight(1);
      rect(bx, by, bw, bh, 12);
      noStroke();
      fillC(FAINT);
    } else {
      fill(16, 18, 26);
      strokeC(INK, 40);
      strokeWeight(1);
      rect(bx, by, bw, bh, 12);
      noStroke();
      fill(207, 174, 110);
    }
    textAlign(CENTER, CENTER);
    textSize(10.5);
    text(n.sent ? 'Sent' : 'Send a wish', bx + bw / 2, by + bh / 2);
    textAlign(LEFT, TOP);

    if (i === 0) {
      phone.firstButton = { rx: (bx + bw / 2 - s.x) / s.w, ry: (by + bh / 2 - s.y) / s.h };
      phone.firstCard = { rx: 0.35, ry: (y + 32 - s.y) / s.h };
    }
    y += step;
  }
}

function drawCounter(s) {
  fill(6, 7, 12);
  strokeC(INK, 36);
  strokeWeight(1);
  rect(s.x + 16, s.y + s.h * 0.65, s.w - 32, s.h * 0.25, 14);
  noStroke();
  fillC(MUTE);
  textAlign(CENTER, CENTER);
  textSize(11);
  text(phone.counter.label, s.x + s.w / 2, s.y + s.h * 0.7);
  fillC(INK);
  textFont(SERIF);
  textSize(54);
  text(phone.counter.value, s.x + s.w / 2, s.y + s.h * 0.8);
  textFont(SANS);
}

function drawTaps(s) {
  let hl = phone.highlight;
  if (hl && millis() - hl.start < 700) {
    let k = (millis() - hl.start) / 700;
    noStroke();
    fillC(INK, 50 * (1 - abs(k - 0.5) * 2));
    circle(s.x + hl.rx * s.w, s.y + hl.ry * s.h, 46);
  }
  let tap = phone.tap;
  if (tap && millis() - tap.start < 700) {
    let k = (millis() - tap.start) / 700;
    let x = s.x + tap.rx * s.w;
    let y = s.y + tap.ry * s.h;
    noFill();
    strokeC(INK, 230 * (1 - k));
    strokeWeight(1.2);
    circle(x, y, 20 + 50 * k);
    noStroke();
    fillC(INK, 90 * (1 - k));
    circle(x, y, 20);
  }
}

function filmPhotoWith(f) {
  let found = null;
  for (let p of state.photos) {
    if (p.friend === f && p.year <= state.endBaseYear && (!found || p.year > found.year)) found = p;
  }
  return found;
}

function fillProfile(f) {
  let u = users[f];
  let photo = filmPhotoWith(f);
  phone.items = [];
  if (photo) {
    phone.items.push({ year: photo.year, photo: makePhoto(f, true), caption: photo.year + ' · with ' + u.name + ' ' + personaOf(u).place });
  }
  for (let post of myPostsNow()) {
    if (post.year > filmYear()) continue;
    let n = post.replies.filter(function (r) { return r.year <= filmYear(); }).length;
    phone.items.push({ year: post.year, text: post.text, small: post.year + ' · ' + howMany(n, 'reply', 'replies') });
  }
  phone.items.sort(function (a, b) { return b.year - a.year; });
  let at = phone.items.findIndex(function (it) { return it.photo; });
  if (at > 2) phone.items.splice(0, at - 2);
  if (phone.items.length === 0) phone.items.push({ text: 'You joined Still Online in 2026', small: '2026' });
}

function buildScene(kind) {
  let Y = state.endYear;
  let F = witness();

  let firstLine = 'You died in ' + Y + '.';
  if (state.imagined) firstLine = 'Now suppose you passed away in ' + Y + '.';

  let steps = [];

  if (state.lonely && !me.survived) {
    steps.push({
      time: 3600, start: function () {
        state.endYear = me.deathYear;
        subtitle('You died in ' + me.deathYear + '.');
      }
    });
    steps.push({
      time: 4600, start: function () {
        subtitle('By then, all your friends were already gone.<br>No one could see what would happen to your account.');
        cam.tzoom = 1.15;
      }
    });
    firstLine = 'Now go back to ' + Y + ', when ' + users[F].name + ' was still here.<br>Suppose you died in that year.';
  }

  steps.push(
    {
      time: 4200, start: function () {
        state.endYear = Y;
        resetCamera();
        subtitle(firstLine);
      }
    },
    {
      time: 4400, start: function () {
        let chose = 'When you joined in 2026, you selected "' + SETTING_NAMES[kind] + '".';
        if (kind !== state.firstSetting) chose = 'This time, you selected "' + SETTING_NAMES[kind] + '".';
        subtitle(chose + "<br>But the platform doesn't know that you've passed away.");
        state.showMe = true;
      }
    }
  );

  if (F === null) {
    steps.push({ time: 3500, start: function () { subtitle('All your friends are gone now.'); } });
    steps.push({
      time: 5000, start: function () {
        subtitle('No one on the platform knew you any more.<br>Your account is still here.');
        closeUpOnMe(2.6);
      }
    });
    return steps;
  }

  steps.push(reportStep(F, kind));
  let first = firstFriendYouNeverTold(Y);
  if (kind !== 'later' && first !== null) {
    steps.push({
      time: 4000, start: function () {
        subtitle('You never notified the platform about ' + fullStop(users[first].name) + '<br>But ' + users[F].name + ' notified it about you.');
      }
    });
  }
  if (kind === 'delete') return steps.concat(deleteEnding(F));
  if (kind === 'memorial') return steps.concat(memorialEnding(F));
  if (kind === 'entrust') return steps.concat(entrustEnding());
  return steps.concat(laterEnding(F));
}

function firstFriendYouNeverTold(y) {
  if (state.reports.length > 0) return null;
  let dead = state.friends.filter(function (f) { return users[f].deathYear !== null && users[f].deathYear < y; });
  if (dead.length === 0) return null;
  dead.sort(function (a, b) { return users[a].deathYear - users[b].deathYear; });
  return dead[0];
}

function reportStep(F, kind) {
  let u = users[F];
  let stage = 0;
  return {
    time: 6600,
    start: function () {
      subtitle(u.name + ' received your birthday reminder.');
      lookAtFriends();
      newPhone('lock');
      phone.notes = [{ year: state.endYear }];
    },
    update: function (k) {
      if (stage === 0 && k > 0.1 && phone.firstCard) {
        stage = 1;
        tapAt(phone.firstCard.rx, phone.firstCard.ry);
      }
      if (stage === 1 && k > 0.3) {
        stage = 2;
        phone.screen = 'report';
        subtitle(u.name + ' opens your page.<br>' + u.name + ' can choose whether to tell the platform.');
      }
      if (stage !== 2 || k < 0.62) return;
      stage = 3;
      if (kind === 'later') {
        tapAt(0.5, 0.6);
        subtitle(u.name + ' stops. Then taps "Not now".');
      } else {
        tapAt(0.5, 0.5);
        subtitle(u.name + ' taps "Report death".');
        setTimeout(function () { state.meReported = true; }, 700);
      }
    }
  };
}

function lookAtFriendStep(F, words) {
  return {
    time: 3200, start: function () {
      subtitle(words);
      newPhone('profile');
      fillProfile(F);
    }
  };
}

function friendDiesStep(u, time) {
  return {
    time: time, start: function () {
      subtitle('In ' + u.deathYear + ', ' + u.name + ' died too.');
      state.endYear = max(state.endYear, min(u.deathYear, END_YEAR));
      hidePhone();
    }
  };
}

function deleteEnding(F) {
  let u = users[F];
  let photo = filmPhotoWith(F);
  return [
    lookAtFriendStep(F, 'The platform starts deleting your account.'),
    {
      time: 2600, start: function () {
        if (photo) {
          subtitle(u.name + ' wants to see the photo you took together ' + personaOf(u).place + ' again.');
          let n = phone.items.findIndex(function (it) { return it.photo; });
          tapAt(0.5, 0.38 + 0.14 * max(0, n));
        } else {
          subtitle(u.name + ' wants to see your post again.');
          tapAt(0.5, 0.26);
        }
      }
    },
    {
      time: 2400, start: function () {
        phone.screen = 'photo';
        if (photo) {
          phone.photo = makePhoto(F, true);
          phone.caption = photo.year + ' · you and ' + u.name + ' ' + personaOf(u).place;
        } else {
          phone.photo = postCard(phone.items[0]);
          phone.caption = 'Your post';
        }
      }
    },
    {
      time: 5200,
      start: function () { subtitle('...'); },
      update: function (k) { phone.dissolve = k * 1.05; }
    },
    { time: 3600, start: function () { subtitle('Post deleted.'); } },
    {
      time: 4200, start: function () {
        subtitle(u.name + ' looks back through your messages.');
        phone.screen = 'chat';
      }
    },
    {
      time: 5200,
      start: function () { subtitle('Everything you left here is gone.'); },
      update: function (k) { linesFade = 1 - k; }
    },
    {
      time: 4500, start: function () {
        hidePhone();
        closeUpOnMe(3);
      }
    }
  ];
}

function postCard(item) {
  let g = createGraphics(240, 150);
  g.pixelDensity(2);
  g.noStroke();
  g.fill(16, 20, 31);
  g.rect(0, 0, 240, 150, 10);
  g.fill(INK[0], INK[1], INK[2]);
  g.textFont(SERIF);
  g.textSize(17);
  g.textAlign(LEFT, TOP);
  g.text(item.text, 18, 22, 204, 90);
  g.fill(MUTE[0], MUTE[1], MUTE[2]);
  g.textFont(SANS);
  g.textSize(10);
  g.text(item.small, 18, 124);
  return g;
}

function memorialEnding(F) {
  let u = users[F];
  let Y = state.endYear;
  let steps = [
    lookAtFriendStep(F, 'Your page becomes a memorial.'),
    {
      time: 1800, start: function () {
        phone.screen = 'memorial';
        subtitle(u.name + ' visits your memorial page.');
        tapAt(0.5, 0.845);
      }
    },
    {
      time: 2600, update: function (k) { phone.typed = 'Miss you'.slice(0, ceil(k * 8)); }
    },
    {
      time: 2400, start: function () {
        phone.items.unshift({ from: F, text: 'Miss you', small: u.name + ' wrote on your page · ' + Y, start: millis() });
        phone.typed = '';
        subtitle(u.name + ' leaves a message.');
      }
    },
    {
      time: 9600,
      start: function () { subtitle('Then ' + u.name + ' visits less and less.'); },
      update: function (k) {
        let years = u.deathYear ? constrain(u.deathYear - 1 - Y, 1, 20) : 14;
        let i = min(years, floor(k * (years + 1)));
        phone.year = Y + i;
        phone.counter = { label: 'Visits to your page · ' + (Y + i), value: max(0, round(12 * pow(1 - i / years, 1.7))) };
      }
    }
  ];

  if (u.deathYear) steps.push(friendDiesStep(u, 4200));
  else steps.push({ time: 3800, start: function () { subtitle('Then no one came at all.'); hidePhone(); } });

  steps.push({
    time: 6000, start: function () {
      subtitle('Only the candle is left.');
      closeUpOnMe(3);
    }
  });
  return steps;
}

function entrustEnding() {
  let T = users[state.trustee];

  if (isGone(T, filmYear())) {
    let pile = ['Someone wants to delete a photo', 'New message on your account', 'Someone wants to read your messages',
      'Someone wants to unfriend you', 'Please check this account'];
    return [
      {
        time: 4000, start: function () {
          subtitle('You gave your account to ' + fullStop(T.name) + '<br>But ' + T.name + ' died in ' + T.deathYear + '.');
          lookAtFriends();
        }
      },
      {
        time: 5200,
        start: function () {
          newPhone('pending');
          subtitle('No one can look after your account.');
        },
        update: function (k) {
          phone.badge = floor(k * 27);
          if (phone.notes.length < k * 5) phone.notes.push(pile[phone.notes.length]);
        }
      },
      noOneOpensStep(5000)
    ];
  }

  let requests = ['Someone wants to delete a photo. OK?', 'Someone wants to read your messages', 'New message',
    'Someone wants to delete a comment', 'Please check this account is safe'];
  let steps = [
    {
      time: 3400, start: function () {
        let words = 'Now ' + T.name + ' looks after your account.';
        let L = state.lookAfter;
        if (L && L.friend !== state.trustee && toldPlatform(L.friend, filmYear())) words += '<br>Like you did for ' + fullStop(users[L.friend].name);
        subtitle(words);
        lookAtFriends();
        newPhone('pending');
        phone.badge = 3;
        phone.notes = ['3 new messages'];
      }
    },
    {
      time: 6500,
      start: function () { subtitle(T.name + ' starts managing your account. One request after another.'); },
      update: function (k) {
        phone.badge = 3 + floor(k * 24);
        if (phone.notes.length < 1 + k * 5) phone.notes.push(requests[(phone.notes.length - 1) % 5]);
      }
    },
    {
      time: 2600, start: function () {
        tapAt(0.5, 0.5);
        subtitle(T.name + ' taps one, then puts the phone down.');
      }
    }
  ];

  if (T.deathYear) {
    steps.push({
      time: 4800, start: function () {
        subtitle('In ' + T.deathYear + ', ' + T.name + ' died too.');
        state.endYear = max(state.endYear, min(T.deathYear, END_YEAR));
        phone.year = T.deathYear;
      }
    });
    steps.push(noOneOpensStep(5200));
  } else {
    steps.push({ time: 4200, start: function () { subtitle(T.name + ' is ' + ageIn(T, filmYear()) + ' now, and still managing it for you.'); } });
    steps.push({ time: 5200, start: function () { subtitle('Year after year.'); } });
  }
  return steps;
}

function noOneOpensStep(time) {
  return {
    time: time, start: function () {
      subtitle('Those notifications are still there. No one opens them.');
      phone.frozen = true;
    }
  };
}

function laterEnding(F) {
  let u = users[F];
  let Y = state.endYear;
  let steps = [
    {
      time: 3200, start: function () {
        subtitle(u.name + ' goes back to the birthday reminder.');
        newPhone('lock');
        phone.notes = [{ year: Y, sent: false }];
      }
    },
    {
      time: 2800, start: function () {
        if (phone.firstButton) tapAt(phone.firstButton.rx, phone.firstButton.ry);
        else tapAt(0.74, 0.4);
      }
    },
    {
      time: 3600, start: function () {
        phone.notes[0].sent = true;
        sendSpark(F, -1, 1400, null, COL.birthday);
        subtitle(u.name + ' taps "Send a wish". ' + "It's sent.");
      }
    },
    {
      time: 6500,
      start: function () { subtitle('The next year. And the next.'); },
      update: function (k) {
        while (phone.notes.length < floor(k * 4) + 1) {
          phone.year = Y + phone.notes.length;
          phone.notes.push({ year: phone.year, sent: false });
          sendSpark(-1, F, 1100, null, COL.birthday);
        }
      }
    }
  ];

  if (u.deathYear) {
    steps.push(friendDiesStep(u, 4200));
    steps.push({
      time: 9000, start: function () {
        let status = statusOf(u, filmYear());
        if (status === 'later') {
          subtitle('Both of you have passed away.<br>The birthday reminders still go back and forth.');
        } else if (status === 'deleted') {
          subtitle('Both of you have passed away. ' + u.name + "'s account is deleted.<br>Your account still sends birthday reminders, but they never reach anyone.");
        } else {
          subtitle('Both of you have passed away.<br>Your account still sends birthday reminders, but no one responds.');
        }
        cam.tzoom = 1.6;
        cam.tx = (u.px + mePos.x) / 2 - width / 2;
        cam.ty = (u.py + mePos.y) / 2 - height / 2;
        endDimT = 0.6;
        birthdayRun++;
        birthdayLoop(F, birthdayRun);
      }
    });
  } else {
    steps.push({
      time: 5000, start: function () {
        subtitle('Year after year.');
        birthdayRun++;
        reminderLoop(F, birthdayRun);
      }
    });
  }
  return steps;
}

let birthdayRun = 0;

function reminderLoop(F, run) {
  if (run !== birthdayRun) return;
  sendSpark(-1, F, 1100, null, COL.birthday);
  setTimeout(function () { reminderLoop(F, run); }, 1600);
}

function birthdayLoop(F, run) {
  if (run !== birthdayRun) return;
  let status = statusOf(users[F], filmYear());
  sendSpark(-1, F, 1100, function () {
    if (status !== 'deleted') showBubble(F, 'Today is ' + state.nickname + "'s birthday", 1100, true);
  }, COL.birthday, status === 'deleted');
  if (status === 'later') {
    setTimeout(function () {
      sendSpark(F, -1, 1100, function () { showBubble(-1, 'Today is ' + users[F].name + "'s birthday", 1100, true); }, COL.birthday);
    }, 1250);
  }
  setTimeout(function () { birthdayLoop(F, run); }, 2500);
}

function showChooseAgain() {
  let all = ['delete', 'memorial', 'entrust', 'later'];
  let seenAll = all.every(function (s) { return state.seenEndings.includes(s); });
  let w = witness();
  let secs = howMany(state.secondsToDecide, 'second', 'seconds');

  let html = '<p class="lede">You chose "' + SETTING_NAMES[state.firstSetting] + '".<br>' +
    (w !== null ? 'This is what ' + safe(users[w].name) + ' sees.' : 'No one who knew you is left.') + '</p>' +
    '<p class="muted">You took ' + secs + ' to decide. You were 20.</p>' +
    '<p>' + (seenAll ? 'None of them is perfect. Which one would you choose now?' :'What if you chose something else?') + '</p>' +
    '<div class="opts" id="reO">';
  for (let s of all) {
    let seen = state.seenEndings.includes(s);
    html += '<button data-s="' + s + '"' + (seen ? ' class="seen"' : '') + '><span>' + SETTING_NAMES[s] + '</span><span>' + (seen ? '✓ Seen' : '') + '</span></button>';
  }
  html += '</div><button class="go' + (seenAll ? '' : ' ghost') + '" id="finish">Finish</button>';

  $('rechooseBody').innerHTML = html;
  $('rechoose').classList.remove('hide');

  $('finish').onclick = function () {
    $('rechoose').classList.add('hide');
    birthdayRun++;
    phone = null;
    linesFade = 1;
    subtitle('');
    resetCamera();
    messageScreen('Your real accounts are still online.<br><br>Have you thought about what will happen to them?', 'Continue', function () {
      $('about').classList.remove('hide');
    });
  };
  $('reO').onclick = function (e) {
    let b = e.target.closest('[data-s]');
    if (!b) return;
    let choice = b.dataset.s;
    if (choice === 'delete' && w !== null && filmPhotoWith(w)) confirmDelete(w);
    else if (choice === 'entrust') chooseFriendAgain();
    else replayEnding(choice);
  };
}

function confirmDelete(w) {
  let u = users[w];
  let photo = filmPhotoWith(w);
  $('rechooseBody').innerHTML =
    '<p class="lede">Are you sure?</p>' +
    '<div class="mini">' + photoTag(w, true) + '<span class="muted">' + photo.year + ' · you and ' + safe(u.name) + ' ' + personaOf(u).place + '</span></div>' +
    '<p>' + safe(u.name) + " won't see it any more.</p>" +
    '<button class="go" id="yes">Delete</button><button class="go ghost" id="no">Go back</button>';
  $('yes').onclick = function () { replayEnding('delete'); };
  $('no').onclick = showChooseAgain;
}

function chooseFriendAgain() {
  let html = '<p class="lede">Who gets it?</p><div class="opts" id="trO">';
  for (let f of state.friends) {
    let dead = isGone(users[f], state.endBaseYear);
    html += '<button data-i="' + f + '">' + safe(users[f].name) + (dead ? ' (died)' : '') + '</button>';
  }
  $('rechooseBody').innerHTML = html + '</div>';
  $('trO').onclick = function (e) {
    if (e.target.dataset.i === undefined) return;
    state.trustee = Number(e.target.dataset.i);
    replayEnding('entrust');
  };
}

function replayEnding(choice) {
  state.mySetting = choice;
  state.endYear = state.endBaseYear;
  $('rechoose').classList.add('hide');
  playEnding(choice);
}

$('restart').onclick = function () {
  $('about').classList.add('hide');
  $('bellList').classList.remove('on');
  $('aiTab').classList.remove('on');
  $('legend').classList.remove('on');
  pause();
  fast = false;
  $('speed').classList.remove('on');
  scene = null;
  phone = null;
  removeAllCards();
  clearAnimations();
  birthdayRun++;
  linesFade = 1;
  resetCamera();
  clearPhotos();

  pickNewWorld();
  resetState();
  makeWorld();
  placeEveryone();

  $('t').value = START_YEAR;
  $('tl').style.opacity = 1;
  $('tl').style.pointerEvents = 'auto';
  $('pushes').innerHTML = '';
  $('state').textContent = '';
  document.querySelectorAll('.st').forEach(function (b) { b.remove(); });
  updateBell();
  updateTopBar();
  $('intro').classList.remove('hide');
};
