let stations = [];
let captionTimer = null;
let tickTimer = null;
let currentEvent = null;
let quietYear = false;
let lifeTimer = null;
let sliding = false;
let dying = null;
let deathLine = [];
let deathOpen = false;
let deathRun = 0;
let deathNow = null;
let fast = false;

function makeStations() {
  document.querySelectorAll('.st').forEach(function (b) { b.remove(); });

  stations = [[2026, 'You join'], [2030, ''], [2035, ''], [2045, 'More and more people pass away'], [2055, ''],
    [2075, ''], [2085, ''], [2100, 'The end']];
  if (crossYear) {
    stations = stations.filter(function (s) { return abs(s[0] - crossYear) > 2; });
    stations.push([crossYear, 'More people gone than alive']);
  }
  stations.sort(function (a, b) { return a[0] - b[0]; });

  let html = '';
  for (let i = 0; i < stations.length; i++) {
    let y = stations[i][0];
    let cls = 'st';
    if (y === crossYear) cls += ' x';
    if (stations[i][1] === '') cls += ' hm';
    let left = (y - START_YEAR) / (END_YEAR - START_YEAR) * 100;
    html += '<button class="' + cls + '" data-y="' + y + '" style="left:' + left + '%">' + y + '</button>';
  }
  $('track').insertAdjacentHTML('beforeend', html);
}

$('track').onclick = function (e) {
  let b = e.target.closest('.st');
  if (b) setYear(Number(b.dataset.y), true);
};

function isBusy() {
  if (sliding || state.focus !== null || anyCardBlocking() || millis() < state.holdUntil) return true;
  if (isOn('aiP') || isOn('coach') || isOn('bellList') || isOn('black')) return true;
  return !isHidden('cross') || !isHidden('signup') || !isHidden('pick') || !isHidden('intro');
}

function holdFor(ms) {
  state.holdUntil = max(state.holdUntil, millis() + ms);
}

function play() {
  if (state.year === START_YEAR) showLifeTitle(START_YEAR - 1, START_YEAR);
  state.playing = true;
  $('play').textContent = '❚❚';
  clearTimeout(tickTimer);
  tickTimer = setTimeout(tick, 500);
}

function pause() {
  state.playing = false;
  $('state').textContent = 'Paused';
  $('play').textContent = '▶';
  clearTimeout(tickTimer);
}

function tick() {
  if (!state.playing || state.ended) return;
  if (isBusy()) {
    $('state').textContent = 'Paused';
    tickTimer = setTimeout(tick, 300);
    return;
  }
  $('state').textContent = 'Playing';
  setYear(state.year + 1);
  if (!state.playing) return;
  let wait = state.year < 2046 ? 1600 : 1150;
  if (quietYear) wait = 450;
  if (anySoftCard()) wait = wait * 2;
  if (fast) wait = wait / 2;
  tickTimer = setTimeout(tick, wait);
}

$('play').onclick = function () {
  if (state.playing) pause();
  else play();
};

$('speed').onclick = function () {
  fast = !fast;
  $('speed').classList.toggle('on', fast);
};

$('t').onpointerdown = function () {
  sliding = true;
};

$('t').oninput = function (e) {
  sliding = true;
  setYear(Number(e.target.value));
};

$('t').onchange = function (e) {
  sliding = false;
  let v = Number(e.target.value);
  for (let i = 0; i < stations.length; i++) {
    if (stations[i][0] !== v && abs(stations[i][0] - v) <= 2) {
      setYear(stations[i][0], true);
      break;
    }
  }
  if (!state.ended && !state.endingSoon) {
    friendDied(state.year, state.year);
    showCross();
  }
};

function letGo() {
  setTimeout(function () {
    if (!sliding) return;
    sliding = false;
    if (!state.ended && !state.endingSoon) showCross();
  }, 0);
}
window.addEventListener('pointerup', letGo);
window.addEventListener('pointercancel', letGo);
window.addEventListener('blur', letGo);

function setYear(y, jump) {
  if (state.ended || state.endingSoon) {
    $('t').value = state.year;
    return;
  }
  y = constrain(y, START_YEAR, min(END_YEAR, me.deathYear));
  if (y === state.year && !jump) return;

  let prev = state.year;
  state.year = y;
  $('t').value = y;

  $('bellList').classList.remove('on');
  if (y < prev) goingBack();
  updateFriendList();
  if (typeof state.focus === 'number' && !isFriend(state.focus)) closeFocus();
  updateBell();
  updateAITab();

  if (y > prev) {
    for (let i = 0; i < users.length; i++) {
      let d = users[i].deathYear;
      if (d !== null && d > prev && d <= y) deathFlashes.push({ id: i, start: millis() });
    }
  }
  deathFlashes = deathFlashes.filter(function (d) { return millis() - d.start < 2000; });

  let died = y > prev && friendDied(prev, y);
  let busy = died;
  if (!died && y < me.deathYear) busy = oneTimeEvents(y);

  let talked = false;
  if (y > prev) {
    if (y - prev <= 3) {
      for (let k = prev + 1; k <= y; k++) talked = yearlyEvents(k, busy) || talked;
    } else {
      for (let k = prev + 1; k < y; k++) {
        for (let f of state.friends) bellNotes(f, k);
      }
      talked = yearlyEvents(y, busy);
    }
  }
  quietYear = !busy && !talked;
  if (y > prev || jump) showCaption(y);
  if (y > prev && y - prev <= 3) showLifeTitle(prev, y);
  updateTopBar();

  if (!sliding) showCross();

  if (y >= me.deathYear && !state.endingSoon) {
    state.endingSoon = true;
    pause();
    $('tl').style.pointerEvents = 'none';
    setTimeout(endWhenFree, 1200);
  }
}

function endWhenFree() {
  if (!isHidden('cross')) {
    setTimeout(endWhenFree, 300);
    return;
  }
  startEnding();
}

function showCross() {
  if (state.crossSeen || !crossYear || state.year < crossYear || state.year >= me.deathYear || !isHidden('cross')) return;
  state.crossSeen = true;
  messageScreen(crossYear + '<br>For the first time,<br>more of those earliest users have passed away than are still alive.<br><br>Still Online is slowly becoming a digital graveyard.', 'Continue', null);
}

function goingBack() {
  state.holdUntil = 0;
  hideTitle('cap', captionTimer);
  hideTitle('lifeT', lifeTimer);
  $('pushes').innerHTML = '';
  if (deathOpen) fadeMusic(MUSIC_VOLUME, 3000);
  clearAnimations();
  state.unread = {};
  let R = state.deadRec;
  if (R && R.added && R.year > state.year) delete state.done.rec3;
  state.lastAskYear = min(state.lastAskYear, state.year - 2);
  for (let f in state.deathSeen) {
    if (users[f].deathYear > state.year) delete state.deathSeen[f];
  }
  for (let c of cards.slice()) takeBack(c);
  if (!state.endingSoon && !$('cross').classList.contains('hide') && state.crossAt > state.year) takeBackMessage();
}

function takeBackMessage() {
  $('cross').classList.add('hide');
  $('crossNo').hidden = true;
  state.afterCross = null;
  if (state.crossEvent) delete state.done[state.crossEvent];
  else state.crossSeen = false;
  if (state.ai && state.ai.year > state.year) {
    state.ai = null;
    $('aiTab').classList.remove('on');
    state.bell = state.bell.filter(function (b) { return b.type !== 'ai'; });
    updateBell();
  }
}

function clearAnimations() {
  bubbles = [];
  bubbleLine = [];
  sparks = [];
  rings = [];
  pops = [];
  dying = null;
  deathFlashes = [];
  deathLine = [];
  deathOpen = false;
  deathNow = null;
  deathRun++;
}

function takeBack(card) {
  if (card.eventName) delete state.done[card.eventName];
  if (card.undo) card.undo();
  removeCard(card);
}

function deathSoon(y) {
  return state.friends.some(function (f) {
    let d = users[f].deathYear;
    return d !== null && d > y && d <= y + 3;
  });
}

function showCaption(y) {
  for (let i = 0; i < stations.length; i++) {
    if (stations[i][0] !== y) continue;
    $('cap').textContent = stations[i][1] ? y + ': ' + stations[i][1] : y;
    $('cap').classList.add('on');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(function () { $('cap').classList.remove('on'); }, 2600);
  }
}

function hideTitle(id, timer) {
  clearTimeout(timer);
  $(id).style.transition = 'none';
  $(id).classList.remove('on');
  $(id).offsetHeight;
  $(id).style.transition = '';
}

function showLifeTitle(prev, y) {
  for (let k = prev + 1; k <= y; k++) {
    let age = 20 + k - START_YEAR;
    if (age % 10 !== 0) continue;
    $('lifeT').innerHTML = 'Your ' + age + 's<small>' + k + '</small>';
    $('lifeT').classList.add('on');
    holdFor(2600);
    clearTimeout(lifeTimer);
    lifeTimer = setTimeout(function () { $('lifeT').classList.remove('on'); }, 2600);
  }
}

function updateTopBar() {
  let i = state.year - START_YEAR;
  $('yr').textContent = state.year;
  $('age').textContent = state.nickname + ' · age ' + (20 + i);
  showCount(state.year);
  $('world').textContent = 'World #' + worldSeed;
  drawChart();
  if (state.focus === 'me') showMyPage();
  else if (state.focus !== null) showFriendPage(state.focus);
}

function showCount(y) {
  let i = y - START_YEAR;
  $('count').textContent = 'Alive ' + livingCount[i] + ' · Gone ' + deadCount[i];
}

let CHART_GONE = '232, 196, 138';
let CHART_ALIVE = '226, 230, 242';

function drawChart() {
  let ctx = $('chart').getContext('2d');
  let w = $('chart').width;
  let h = $('chart').height;
  let last = state.year - START_YEAR;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(236, 232, 223, .12)';
  ctx.fillRect(0, h - 1, w, 1);

  let fade = ctx.createLinearGradient(0, 0, 0, h);
  fade.addColorStop(0, 'rgba(' + CHART_GONE + ', .3)');
  fade.addColorStop(1, 'rgba(' + CHART_GONE + ', 0)');
  chartLine(ctx, deadCount, last, w, h);
  ctx.lineTo(xOf(last, w), h);
  ctx.lineTo(0, h);
  ctx.fillStyle = fade;
  ctx.fill();
  ctx.lineWidth = 2;
  chartLine(ctx, deadCount, last, w, h);
  ctx.strokeStyle = 'rgba(' + CHART_GONE + ', .95)';
  ctx.stroke();

  chartLine(ctx, livingCount, last, w, h);
  ctx.strokeStyle = 'rgba(' + CHART_ALIVE + ', .75)';
  ctx.stroke();

  chartDot(ctx, xOf(last, w), yOf(deadCount[last], h), CHART_GONE);
  chartDot(ctx, xOf(last, w), yOf(livingCount[last], h), CHART_ALIVE);
}

function chartLine(ctx, list, last, w, h) {
  ctx.beginPath();
  for (let i = 0; i <= last; i++) ctx.lineTo(xOf(i, w), yOf(list[i], h));
}

function chartDot(ctx, x, y, colour) {
  ctx.fillStyle = 'rgb(' + colour + ')';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, TWO_PI);
  ctx.fill();
}

function yOf(n, h) {
  return h - 5 - n / users.length * (h - 10);
}

function xOf(i, w) {
  return i / (END_YEAR - START_YEAR) * w;
}

function friendDied(prev, y) {
  let list = state.friends.filter(function (id) {
    let d = users[id].deathYear;
    return d !== null && d > prev && d <= y;
  });
  let missed = state.friends.filter(function (id) {
    let d = users[id].deathYear;
    return d !== null && d <= prev && !state.deathSeen[id] && id !== deathNow && !deathLine.includes(id);
  });
  if (list.length === 0 && missed.length === 0) return false;
  state.lastAskYear = y;
  $('legend').classList.add('on');
  for (let c of cards.slice()) {
    if (!c.death) takeBack(c);
  }
  $('pushes').innerHTML = '';
  bubbles = [];
  for (let f of list.concat(missed)) {
    if (!state.done['last' + f]) {
      state.done['last' + f] = true;
      lastPost(f, true);
    }
  }

  let ms = 600;
  if (list.length > 0) {
    list.sort(function (a, b) { return users[a].deathYear - users[b].deathYear; });
    ms = users[list[0]].deathYear - state.lastDeathYear < 5 ? 1400 : 3000;
    state.lastDeathYear = users[list[list.length - 1]].deathYear;
    dying = { ids: list, start: millis(), ms: ms };
    holdFor(ms + 500);
    fadeMusic(0.18, 3500);
  }

  missed.sort(function (a, b) { return users[a].deathYear - users[b].deathYear; });
  for (let f of missed.concat(list)) {
    if (!deathLine.includes(f)) deathLine.push(f);
  }
  if (!deathOpen) {
    deathOpen = true;
    let run = deathRun;
    setTimeout(function () {
      if (run === deathRun) nextDeathCard();
    }, ms);
  }
  return true;
}

function nextDeathCard() {
  let f = deathLine.shift();
  if (f === undefined || state.ended || state.endingSoon || state.year < users[f].deathYear) {
    deathOpen = false;
    deathNow = null;
    return;
  }
  deathNow = f;
  showDeathCard(f);
}

function showDeathCard(f) {
  let u = users[f];
  let last = getPosts(u).find(function (p) { return p.last; });
  let html = last ? '<p class="q">' + (u.sex === 'f' ? 'Her' : 'His') + ' last post: "' + safe(last.text) + '"</p>' : '';

  let report = state.reports.find(function (r) { return r.friend === f && r.year <= state.year; });
  if (report) {
    html += '<p>You notified the platform in ' + report.year + '.</p><div class="row"><button data-a="ok">OK</button></div>';
  } else {
    html += '<p>' + tellNote(u) + ' You can also do this later on ' + herHis(u) + ' page.</p>' + yesNo('Notify now', 'Not now');
  }

  let card = showCard(f,
    '<b>' + safe(u.name) + ' has passed away</b>' +
    '<small>' + u.deathYear + ' · age ' + ageIn(u, u.deathYear) + '</small>' + html,
    { blocks: true, wide: true });
  card.death = true;
  whenAnswered(card, function (yes) {
    removeCard(card);
    state.deathSeen[f] = true;
    deathNow = null;
    if (yes) tellPlatform(f);
    if (deathLine.length > 0) {
      nextDeathCard();
      return;
    }
    deathOpen = false;
    fadeMusic(MUSIC_VOLUME, 3000);
    if (!state.done.deathTip && statusOf(users[f], state.year) !== 'deleted') {
      state.done.deathTip = true;
      showDeathTip(f);
    }
  });
}

function yesNo(yes, no) {
  return '<div class="row"><button data-a="yes">' + yes + '</button><button class="gh" data-a="no">' + no + '</button></div>';
}

function whenAnswered(card, fn) {
  card.el.onclick = function (e) {
    let b = e.target.closest('[data-a]');
    if (b) fn(b.dataset.a === 'yes');
  };
}

function tellNote(u) {
  if (u.setting === 'later') {
    return sheHe(u) + " hasn't made a choice. If you notify the platform, it will turn " + herHis(u) + ' account into a memorial account.';
  }
  let note = "The platform doesn't know yet. " + sheHe(u) + ' selected "' + SETTING_NAMES[u.setting] +
    '", but this setting will only take effect when someone notifies the platform.';
  if (u.setting === 'delete') {
    note += ' If you notify the platform, ' + herHis(u) + " page and everything you've posted on it will disappear.";
    if (sharedPhotoWith(u.id)) note += ' So will your photo together.';
  }
  return note;
}

function tellPlatform(f) {
  if (toldPlatform(f, state.year)) return;
  state.reports = state.reports.filter(function (r) { return r.friend !== f; });
  state.reports.push({ friend: f, year: state.year });
  deathFlashes.push({ id: f, start: millis() });
  let card = cards.find(function (c) { return c.death && c.id === f; });
  if (card) {
    removeCard(card);
    showDeathCard(f);
  }
  updateTopBar();
}

function showDeathTip(f) {
  let u = users[f];
  coachAt(worldToScreen(u.px, u.py), u.name + "'s page is still there. What does it look like now?",
    'Click to visit. Later, you can visit and remember other friends who pass away in the same way.', function () {
    $('coach').classList.remove('on');
    openFriend(f);
  });
}

function yearlyEvents(y, busy) {
  let talk = [];
  let popped = false;
  let years = y - START_YEAR;
  let decade = 'joined' + floor(years / 10);
  if (y >= 2066 && !busy && canPush() && !state.done[decade]) {
    state.done[decade] = true;
    let n = state.friends.filter(function (f) { return statusOf(users[f], y) !== 'deleted'; }).length;
    notify('status', 'You joined Still Online ' + years + ' years ago. You have ' + n + (n === 1 ? ' friend' : ' friends') + ' here.', { year: y, onClick: openMe });
    popped = true;
  }

  for (let i = 0; i < state.friends.length; i++) {
    let f = state.friends[i];
    if (!friendBefore(f, y)) continue;
    let u = users[f];
    let status = statusOf(u, y);
    if (status === 'alive' && postsIn(u, y) && !deathOpen) talk.push([f, postFor(u, y), 3600, true]);
    bellNotes(f, y);
    if (status === 'later' && y > u.deathYear && remindMe(f, y, busy)) popped = true;

    let gone = y - u.deathYear;
    if (status === 'memorial' && gone % 6 === 2) talk.push([f, '1 new comment: "Miss you"', 3000]);
    let slot = 'lookBack' + f + '-' + floor(gone / 5);
    if (status === 'memorial' && gone >= 10 && !busy && canPush() && !state.done[slot]) {
      state.done[slot] = true;
      lookBack(f, y);
      popped = true;
    }
    if (status === 'entrust' && u.trustee !== -1 && gone % 4 === 1 && canStillAnswer(u.trustee, y)) {
      talk.push([u.trustee, '1 new request', 3200]);
    }
  }

  for (let b of talk) queueBubble(b[0], b[1], b[2], b[3]);
  return popped || talk.length > 0;
}

function bellNotes(f, y) {
  let u = users[f];
  if (statusOf(u, y) !== 'alive' || !friendBefore(f, y)) return;
  if (postsIn(u, y)) notify('post', u.name + ': ' + postFor(u, y), { year: y, quiet: true });
  if ((y + f) % 7 === 0) notify('bday', "It's " + u.name + "'s birthday.", { year: y, quiet: true });
}

function lookBack(f, y) {
  let u = users[f];
  let open = function () { openFriend(f); };
  let photo = sharedPhotoWith(f, y);
  if (photo) {
    notify('mem', 'On this day ' + (y - photo.year) + ' years ago: You and ' + u.name + ' ' + personaOf(u).place, { year: y, img: photoUrl(f, true), onClick: open });
    return;
  }
  let post = getPosts(u)[0];
  for (let p of getPosts(u)) {
    if (p.year < u.deathYear && p.year > post.year) post = p;
  }
  notify('mem', 'On this day ' + (y - post.year) + ' years ago: ' + u.name + ' posted "' + safe(post.text) + '"', { year: y, who: f, onClick: open });
}

function canStillAnswer(id, y) {
  let s = statusOf(users[id], y);
  return s !== 'memorial' && s !== 'deleted';
}

function remindMe(f, y, busy) {
  let u = users[f];
  if ((y - u.deathYear) % 2 !== 0) return false;

  let quiet = busy || state.lastReminderYear === y;
  state.lastReminderYear = y;
  let open = function () { openFriend(f); };
  let photo = sharedPhotoWith(f, y);
  let kind = (y + f) % 3;

  if (kind === 0) {
    notify('bday', 'Today is ' + u.name + "'s birthday. Send your best wishes!", { year: y, who: f, onClick: open, quiet: quiet });
    if (!state.done['bday' + f] && !quiet) {
      state.done['bday' + f] = true;
      holdFor(4000);
    }
  } else if (kind === 1 && photo) {
    notify('mem', 'On this day in years past: You and ' + u.name + ' ' + personaOf(u).place, { year: y, img: photoUrl(f, true), onClick: open, quiet: quiet });
  } else if (kind === 1 && state.firstComment && state.firstComment.friend === f && state.firstComment.year <= y) {
    notify('mem', 'On this day in years past: You wrote "' + safe(state.firstComment.text) + '" under ' + u.name + "'s post", { year: y, who: f, onClick: open, quiet: quiet });
  } else {
    notify('msg', "You haven't talked to " + u.name + ' for a while. Say hi?', { year: y, who: f, onClick: open, quiet: quiet });
  }
  return !quiet;
}

function oneTimeEvents(y) {
  let shown = false;
  function once(name, fn) {
    if (state.done[name] || shown) return;
    state.done[name] = true;
    shown = true;
    currentEvent = name;
    fn();
    currentEvent = null;
  }

  function ask(name, fn) {
    if (y - state.lastAskYear < 2 && y >= state.lastAskYear) return;
    if (anySoftCard() || anyCardBlocking() || deathOpen) return;
    if (deathSoon(y)) return;
    once(name, function () {
      state.lastAskYear = y;
      fn();
    });
  }

  state.friends.forEach(function (f) {
    if (users[f].deathYear === y + 1) once('last' + f, function () { lastPost(f); });
  });

  if (state.mySetting === 'entrust' && state.trustee === null && y >= 2031 && friendsByMemories(y).length > 0) ask('trust', askForTrustee);

  if (y >= 2040 && y <= 2056) ask('lookAfter', askToLookAfter);
  let L = state.lookAfter;
  let told = L && state.reports.find(function (r) { return r.friend === L.friend && r.year <= y; });
  if (told && !(L.letGo <= y)) {
    for (let n = 0; n < LOOK_AFTER_REQUESTS.length && requestYear(told.year, n) <= y; n++) {
      let start = requestYear(told.year, n);
      if (y <= start + 3) ask('request' + n, function () { lookAfterRequest(L.friend, n); });
    }
  }

  MY_POST_TIMES.forEach(function (t, i) {
    if (y >= t[0] && y <= t[0] + 5) ask('myPost' + i, function () { askForPost(t[1]); });
  });

  if (y >= 2032 && y <= 2042) ask('rec1', function () { recommend(false); });

  state.friends.forEach(function (f, k) {
    let invites = personaOf(users[f]).invites;
    if (declinesFrom(f) >= 2) return;
    for (let r = 0; r < invites.length; r++) {
      let start = 2028 + r * 14 + k * 3;
      if (y >= start && y <= start + 6 && !isGone(users[f], y)) {
        ask('invite' + f + '-' + r, function () { sendInvite(f, invites[r]); });
      }
    }
  });

  if (y >= 2030 && y <= 2036) {
    once('omen', function () {
      notify('status', 'Sam K. has passed away. You may have known him. His account has been turned into a memorial account.', { icon: '✦', long: true, important: true });
      $('legend').classList.add('on');
      holdFor(3500);
    });
  }

  if (y >= 2074 && y <= 2092 && !(state.deadRec && state.deadRec.year > y)) ask('rec3', function () { recommend(true); });

  if (y >= 2040 && !state.done.ai && cards.length === 0) {
    let f = state.friends.find(function (id) {
      let u = users[id];
      return isGone(u, y) && toldPlatform(id, y) && statusOf(u, y) !== 'deleted' && y - u.deathYear >= 3;
    });
    let notTold = state.friends.find(function (id) {
      let u = users[id];
      return statusOf(u, y) === 'later' && u.setting !== 'delete' && y - u.deathYear >= 3 && !state.done['aiAsk' + id];
    });
    if (f !== undefined) ask('ai', function () { launchAI(f, y); });
    else if (notTold !== undefined) ask('aiAsk' + notTold, function () { askAboutAI(notTold, y); });
  }
  return shown;
}

function lastPost(f, quiet) {
  let u = users[f];
  let text = LAST_POSTS[f % LAST_POSTS.length];
  getPosts(u).push({ id: f + '-last', year: u.deathYear - 1, text: text, comments: [], last: true });
  if (quiet) return;
  showBubble(f, text, 4200);
  notify('post', u.name + ': ' + text, { who: f, important: true, onClick: function () { openFriend(f); } });
}

function askToLookAfter() {
  let f = friendsByMemories(state.year).find(function (id) { return users[id].setting !== 'entrust'; });
  if (f === undefined) return;
  let u = users[f];
  let card = showCard(f,
    '<b>' + safe(u.name) + ' asks you</b><p>"If I pass away one day, would you be willing to look after my account?"</p>' +
    yesNo('Yes, I will', "I can't"),
    { blocks: true });

  whenAnswered(card, function (yes) {
    removeCard(card);
    if (yes) {
      state.lookAfter = { friend: f };
      u.setting = 'entrust';
      u.trustee = -1;
      addMemory(f, 3);
      showBubble(f, 'Thank you. That means a lot.', 3000);
    } else {
      showBubble(f, "That's OK, I understand.", 3000);
    }
  });
}

function requestYear(toldYear, n) {
  return toldYear + 1 + n * 5;
}

function lookAfterRequest(f, n) {
  let u = users[f];
  let job = LOOK_AFTER_REQUESTS[n];
  let withName = function (text) { return text.split('{name}').join(safe(u.name)).split('{his}').join(herHis(u)); };
  let card = showCard(f,
    '<b>' + safe(u.name) + "'s account</b><small>You look after it</small><p>" + withName(job.text) + '</p>' +
    yesNo(job.buttons[0], job.buttons[1]),
    { soft: CARD_WAIT });

  whenAnswered(card, function (yes) {
    removeCard(card);
    if (n === 0 && yes) {
      let post = getPosts(u).find(function (p) { return p.last; }) || getPosts(u)[0];
      post.comments.push({ who: u.name + "'s family", text: 'Thank you for the photos', year: state.year });
    }
    if (n === 2 && !yes) {
      state.lookAfter.letGo = state.year;
      deathFlashes.push({ id: f, start: millis() });
      updateTopBar();
    }
    showCard(f, '<b>' + safe(u.name) + "'s account</b><p>" + withName(yes ? job.yes : job.no) + '</p>', { blocks: true, ttl: 3000 });
  });
}

function sendInvite(f, text) {
  let u = users[f];
  let msg = addChat(f, 'them', text);

  let card = showCard(f,
    '<b>' + safe(u.name) + ' invited you</b><p>' + safe(text) + '</p>' + yesNo('OK!', 'Maybe next time'),
    { soft: CARD_WAIT, onTimeout: function () { answerInvite(f, false, true, msg.year); } });
  card.invite = f;
  card.year = msg.year;

  card.undo = function () {
    state.chats[f].splice(state.chats[f].indexOf(msg), 1);
  };
  whenAnswered(card, function (yes) {
    removeCard(card);
    answerInvite(f, yes, false, msg.year);
  });
}

function answerInvite(f, yes, noAnswer, year) {
  let u = users[f];
  if (!yes) {
    state.declines.push({ friend: f, year: year });
    let reply = noAnswer ? "You're probably busy now, so maybe next time!" : 'All right, next time!';
    if (declinesFrom(f) >= 2) reply = "You're always so busy. All right.";
    if (!noAnswer) addChat(f, 'me', 'Maybe next time', year);
    addChat(f, 'them', reply, year);
    showBubble(f, reply, 2600);
    return;
  }

  let caption = 'With ' + state.nickname + ' ' + personaOf(u).place + '.';
  addChat(f, 'me', 'OK!', year);
  addMemory(f, 6, year);
  state.photos.push({ friend: f, year: year });
  getPosts(u).push({
    id: f + '-p' + year, year: year, text: caption, photo: 'shared',
    comments: [{ who: state.nickname, text: 'So much fun!', year: year }]
  });

  notify('post', u.name + ' posted a photo with you in it.', { year: year, quiet: true });
  sendSpark(-1, f, 800, function () {
    rings.push({ x: u.px, y: u.py, start: millis() }, { x: mePos.x, y: mePos.y, start: millis() });
    showBubble(f, "Let's go!", 2200);
    setTimeout(function () {
      if (state.year >= year) showBubble(f, caption, 4000);
    }, 1600);
  });
}

function askForTrustee() {
  let html = '';
  let list = friendsByMemories(state.year);
  for (let i = 0; i < list.length; i++) {
    let f = list[i];
    html += '<button class="gh" data-f="' + f + '">' + safe(users[f].name) + '<span>' + howMany(memoryCount(f), 'memory', 'memories') + '</span></button>';
  }
  let card = showCard(-1, "<b>Who should look after your account?</b><small>If you pass away, they'll look after your account.</small>" +
    '<div class="row col">' + html + '</div>', { blocks: true });

  card.el.onclick = function (e) {
    let b = e.target.closest('[data-f]');
    if (!b) return;
    let t = Number(b.dataset.f);
    state.trustee = t;
    state.trusteeYear = state.year;
    removeCard(card);
    sendSpark(-1, t, 900, function () {
      rings.push({ x: users[t].px, y: users[t].py, start: millis() });
      showBubble(t, "I'll look after it for you", 2800);
    });
  };
}

function askForPost(ideas) {
  let card = showCard(-1, '<b>Write a post</b><small>Tell your friends what\'s new.</small><div class="row">' + buttons(ideas, 'data-t', 'gh') + '</div>' +
    '<input placeholder="Or write your own..." maxlength="40"><div class="row"><button data-go>Post</button></div>',
    { soft: CARD_WAIT, closeButton: true });
  let input = card.el.querySelector('input');

  card.el.onclick = function (e) {
    let idea = e.target.closest('[data-t]');
    if (idea) input.value = idea.dataset.t;
    if (e.target.closest('[data-go]') && input.value.trim()) {
      removeCard(card);
      postMine(input.value.trim());
    }
  };
}

function postMine(text) {
  let post = { text: text, year: state.year, replies: [] };
  state.myPosts.push(post);
  showBubble(-1, text, 3600);

  let alive = friendsByMemories(state.year);
  alive.forEach(function (f, i) {
    setTimeout(function () {
      let reply = replyToMyPost(text, i);
      post.replies.push({ who: users[f].name, text: reply, year: post.year });
      addMemory(f, 2, post.year);
      if (!happened(post) || isGone(users[f], state.year)) return;
      sendSpark(f, -1, 900, function () {
        if (happened(post) && !isGone(users[f], state.year)) showBubble(f, reply, 2600);
        if (state.focus === 'me') showMyPage();
      });
    }, 800 + i * 900);
  });
}

function recommend(dead) {
  let R = state.deadRec;
  let u = dead && R ? users[R.id] : users.find(function (x) {
    if (x.persona || x.isOmen || isFriend(x.id)) return false;
    if (dead) return x.setting === 'later' && x.deathYear !== null && state.year - x.deathYear >= 8;
    return !isGone(x, state.year) && x.id % 17 === (state.recommendCount * 5 + 3) % 17;
  });
  if (!u) return;
  state.recommendCount++;

  if (dead && R && R.added) {
    let note = showCard(u.id, '', {});
    passedAwayNote(note, u);
    return;
  }
  if (dead && !R) state.deadRec = { id: u.id, year: state.year };

  let mutual = 2 + u.id % 4;
  let card = showCard(u.id, '<b>People you may know</b><p>' + safe(u.name) + '</p>' +
    '<small>' + mutual + ' friends in common</small><div class="row"><button data-add>Add friend</button></div>',
    dead ? { closeButton: true, blocks: true } : { closeButton: true, soft: CARD_WAIT });

  card.el.querySelector('[data-add]').onclick = function () {
    if (isGone(u, state.year)) {
      if (dead) state.deadRec.added = true;
      passedAwayNote(card, u);
      return;
    }
    removeCard(card);
    state.allFriends.push({ id: u.id, since: state.year });
    updateFriendList();
    addMemory(u.id, 1);
    sendSpark(-1, u.id, 900, function () { showBubble(u.id, 'Hi!', 2600); });
  };
}

function passedAwayNote(card, u) {
  card.el.innerHTML = '<small>People you may know</small><b>' + safe(u.name) + '</b><p>Passed away in ' + u.deathYear + '.</p>' +
    '<small>The platform still recommends them to you.</small>';
  card.blocks = false;
  setTimeout(function () { removeCard(card); }, 4200);
  holdFor(4200);
}
