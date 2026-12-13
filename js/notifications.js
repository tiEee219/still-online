function $(id) {
  return document.getElementById(id);
}

function safe(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function scrollToEnd(el) {
  el.scrollTop = el.scrollHeight;
}

function isOn(id) {
  return $(id).classList.contains('on');
}

function isHidden(id) {
  return $(id).classList.contains('hide');
}

function buttons(list, attr, cls) {
  let html = '';
  for (let i = 0; i < list.length; i++) {
    html += '<button ' + attr + '="' + list[i] + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + list[i] + '</button>';
  }
  return html;
}

let lastPushAt = -10000;

function notify(type, message, options) {
  options = options || {};
  let year = options.year || state.year;
  let old = state.bell.some(function (b) { return b.message === message && b.year === year; });
  if (!old) state.bell.unshift({ type: type, message: message, year: year, seen: false });
  updateBell();
  if (options.quiet) return;

  if (!options.important && !canPush()) return;
  lastPushAt = millis();
  showPush(type, message, year, options);
}

function canPush() {
  return millis() - lastPushAt >= 7000 && cards.length === 0 && !isOn('coach');
}

function showPush(type, message, year, options) {
  let info = NOTE_TYPES[type];
  let icon = '<span class="ic">' + (options.icon || '·') + '</span>';
  if (options.img) icon = '<img src="' + options.img + '" alt="">';
  else if (options.who !== undefined) icon = '<span class="ic">' + users[options.who].name[0] + '</span>';

  let el = document.createElement('button');
  el.className = 'push t-' + type;
  el.style.setProperty('--c', info.colour);
  el.style.setProperty('--cb', info.colour + '73');
  el.innerHTML = icon + '<span><b>' + info.label + ' · ' + year + '</b><p>' + message + '</p></span>';
  el.onclick = function () {
    if (options.onClick) options.onClick();
    el.remove();
  };

  $('pushes').innerHTML = '';
  $('pushes').append(el);
  if (cardsNeedRoom(pushBottom(el))) {
    el.remove();
    return;
  }

  setTimeout(function () {
    el.classList.add('out');
    setTimeout(function () { el.remove(); }, 400);
  }, options.long ? 7000 : 5000);
}

function updateBell() {
  let n = state.bell.filter(function (b) { return happened(b) && !b.seen; }).length;
  $('bellN').textContent = n;
  $('bellN').style.display = n > 0 ? 'block' : 'none';
}

$('bell').onclick = function () {
  let list = $('bellList');
  list.classList.toggle('on');
  if (!isOn('bellList')) return;

  let html = '';
  let items = state.bell.filter(happened).sort(function (a, b) { return b.year - a.year; });
  for (let i = 0; i < items.length; i++) {
    let info = NOTE_TYPES[items[i].type];
    items[i].seen = true;
    html += '<div class="it"><i style="--c:' + info.colour + '"></i><div>' + items[i].message +
      '<span>' + info.label + ' · ' + items[i].year + '</span></div></div>';
  }
  list.innerHTML = html || '<p class="sys">No notifications yet</p>';
  list.scrollTop = 0;
  updateBell();
};

let cards = [];
let CARD_WAIT = 7500;

function showCard(starId, html, options) {
  options = options || {};
  let el = document.createElement('div');
  el.className = options.wide ? 'fl glass wide' : 'fl glass';
  el.innerHTML = html;
  $('floaters').append(el);

  let card = { id: starId, el: el, blocks: options.blocks === true, soft: options.soft > 0, eventName: currentEvent };
  cards.push(card);
  if (options.soft) startCountdown(card, options.soft, options.onTimeout);

  if (options.closeButton) {
    el.insertAdjacentHTML('beforeend', '<button class="x" aria-label="Close">✕</button>');
    el.querySelector('.x').onclick = function () { removeCard(card); };
  }
  if (options.ttl) setTimeout(function () { removeCard(card); }, options.ttl);
  return card;
}

function removeCard(card) {
  card.el.remove();
  cards = cards.filter(function (c) { return c !== card; });
}

function removeAllCards() {
  for (let i = 0; i < cards.length; i++) cards[i].el.remove();
  cards = [];
}

function anyCardBlocking() {
  return cards.some(function (c) { return c.blocks; });
}

function anySoftCard() {
  return cards.some(function (c) { return c.soft; });
}

function startCountdown(card, ms, onTimeout) {
  card.el.insertAdjacentHTML('beforeend', '<div class="timer"><i></i></div>');
  let bar = card.el.querySelector('.timer i');
  let left = ms;
  let hover = false;
  card.el.onmouseenter = function () { hover = true; };
  card.el.onmouseleave = function () { hover = false; };

  let clock = setInterval(function () {
    if (!cards.includes(card)) {
      clearInterval(clock);
      return;
    }
    let typing = card.el.contains(document.activeElement);
    if (hover || typing || !state.playing || isBusy()) return;
    left -= 100;
    bar.style.transform = 'scaleX(' + max(0, left / ms) + ')';
    if (left <= 0) {
      clearInterval(clock);
      removeCard(card);
      if (onTimeout) onTimeout();
    }
  }, 100);
}

function cardsNeedRoom(limit) {
  if (state.focus !== null || isOn('aiP')) return false;
  return cards.some(function (c) {
    if (c.limit >= limit) return false;
    let p = starPos(c.id);
    let s = worldToScreen(p.x, p.y);
    let w = c.el.offsetWidth;
    let tall = c.el.offsetHeight > 200;
    let free = s.x + 22 + w < width - 8 || s.x - 22 - w > 8 || s.y + 22 + c.el.offsetHeight < $('tl').offsetTop - 12;
    if (c.limit === undefined && !tall && free && c.id !== -1 && !state.friends.includes(c.id)) return false;
    return tall || s.y - c.el.offsetHeight - 16 < limit;
  });
}

function pushBottom(el) {
  return $('pushes').offsetTop + el.offsetTop + el.offsetHeight + 12;
}

function placeCards() {
  let goal = 70;
  let push = $('pushes').lastElementChild;
  if (push && !push.classList.contains('out')) {
    goal = max(70, pushBottom(push));
    if (cardsNeedRoom(goal)) {
      push.classList.add('out');
      setTimeout(function () { push.remove(); }, 400);
      goal = 70;
    }
  }
  let shown = state.focus === null && !isOn('aiP');
  for (let i = 0; i < cards.length; i++) {
    let c = cards[i];
    if (c.limit === undefined) c.limit = goal;
    let p = starPos(c.id);
    let s = worldToScreen(p.x, p.y);
    let w = c.el.offsetWidth;
    let h = c.el.offsetHeight;
    let left = round(constrain(s.x - w / 2, 8, width - w - 8));
    let roof = c.limit;
    if (s.y - h - 16 < roof && roof < 71 && clearOfTop(left, w)) roof = 14;
    let k = constrain((s.y - 16 - roof) / h, 0.75, 1);
    let top = max(s.y - h - 16, roof - h * (1 - k));
    let side = '';
    let fitsRight = s.x + 22 + w < width - 8;
    let fitsLeft = s.x - 22 - w > 8;
    let fitsBelow = s.y + 22 + h < $('tl').offsetTop - 12;
    if (k < 1 && c.id !== -1 && !state.friends.includes(c.id) && (fitsRight || fitsLeft)) {
      k = 1;
      side = fitsRight ? 'right' : 'left';
      left = side === 'right' ? s.x + 22 : s.x - 22 - w;
      top = constrain(s.y - h / 2, c.limit, $('tl').offsetTop - h - 12);
    } else if (k < 1 && c.id !== -1 && !state.friends.includes(c.id) && fitsBelow) {
      k = 1;
      side = 'below';
      top = s.y + 22;
    }
    c.el.classList.toggle('right', side === 'right');
    c.el.classList.toggle('left', side === 'left');
    c.el.classList.toggle('below', side === 'below');
    c.el.style.left = round(left) + 'px';
    c.el.style.top = round(top) + 'px';
    c.el.style.setProperty('--ax', round(constrain(s.x - left, 18, w - 18)) + 'px');
    c.el.style.setProperty('--ay', round(constrain(s.y - top, 18, h - 18)) + 'px');
    c.el.style.scale = k < 1 ? k.toFixed(3) : '';
    c.el.style.visibility = shown ? 'visible' : 'hidden';
  }
}

function clearOfTop(left, w) {
  for (let q of ['.brand', '.tr']) {
    let r = document.querySelector(q).getBoundingClientRect();
    if (left < r.right + 12 && left + w > r.left - 12) return false;
  }
  return true;
}

function blackScreen(text, ms) {
  $('blackT').textContent = text;
  $('black').classList.add('on');
  setTimeout(function () { $('black').classList.remove('on'); }, ms);
}
