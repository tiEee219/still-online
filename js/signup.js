let askedAt = 0;
let chosen = [];

$('enter').onclick = function () {
  $('intro').classList.add('hide');
  $('signup').classList.remove('hide');
  startMusic();
  signupStep1();
};

function signupStep1() {
  let swatches = '';
  for (let i = 0; i < AVATAR_COLOURS.length; i++) {
    let c = AVATAR_COLOURS[i];
    swatches += '<button aria-pressed="' + (i === 0) + '" data-c="' + c[1] + '" style="background:' + c[1] + '" title="' + c[0] + '"></button>';
  }
  $('signupCard').innerHTML =
    '<div class="steps">Sign up · 1 / 2</div>' +
    '<p class="lede">Choose a colour and a name</p>' +
    '<div class="swatches" id="sw">' + swatches + '</div>' +
    '<input class="field" id="nk" placeholder="Enter nickname" maxlength="12" autocomplete="off">' +
    '<button class="go" id="s1" disabled>Next</button>';

  $('sw').onclick = function (e) {
    if (!e.target.dataset.c) return;
    state.myColour = e.target.dataset.c;
    for (let b of $('sw').children) b.setAttribute('aria-pressed', b === e.target);
  };
  $('nk').oninput = function () {
    $('s1').disabled = $('nk').value.trim() === '';
  };
  $('s1').onclick = function () {
    state.nickname = $('nk').value.trim();
    signupStep2();
  };
}

function signupStep2() {
  let html = '';
  for (let s of ['delete', 'memorial', 'entrust', 'later']) {
    html += '<button data-s="' + s + '">' + SETTING_NAMES[s] + '</button>';
  }
  $('signupCard').innerHTML =
    '<div class="steps">Sign up · 2 / 2</div>' +
    '<p class="lede">Account settings</p>' +
    '<p class="muted">If you die one day, what should happen to your account?</p>' +
    '<div class="opts" id="setO">' + html + '</div>';
  askedAt = millis();

  $('setO').onclick = function (e) {
    if (!e.target.dataset.s) return;
    state.mySetting = e.target.dataset.s;
    state.firstSetting = state.mySetting;
    state.secondsToDecide = max(1, round((millis() - askedAt) / 1000));
    $('signup').classList.add('hide');
    showPickScreen();
  };
}

function showPickScreen() {
  chosen = [];
  let html = '';
  for (let i = 0; i < PERSONAS.length; i++) {
    let p = PERSONAS[i];
    html += '<button aria-pressed="false" data-i="' + i + '" style="--h:' + p.hue + '">' +
      '<span class="cover" style="background-image:url(' + photoUrl(i, false) + ')"></span>' +
      '<span class="pt"><span class="av">' + p.name[0] + '</span>' +
      '<span><b>' + p.name + '</b><small>' + p.age + ' · ' + p.tag + '</small></span></span>' +
      '<q>' + p.firstPost + '</q><span class="ck">Added</span></button>';
  }
  $('people').innerHTML = html;
  $('pick').classList.remove('hide');
  updatePickCount();
}

function updatePickCount() {
  $('pickN').textContent = 'Choose 3 friends (' + chosen.length + ' chosen)';
  $('pickGo').disabled = chosen.length !== 3;
}

$('people').onclick = function (e) {
  let b = e.target.closest('button');
  if (!b) return;
  let i = Number(b.dataset.i);
  if (chosen.includes(i)) chosen = chosen.filter(function (x) { return x !== i; });
  else if (chosen.length < 3) chosen.push(i);

  for (let card of $('people').children) {
    card.setAttribute('aria-pressed', chosen.includes(Number(card.dataset.i)));
  }
  updatePickCount();
};

$('pickGo').onclick = function () {
  $('pick').classList.add('hide');
  for (let i = 0; i < chosen.length; i++) {
    state.allFriends.push({ id: chosen[i], since: START_YEAR });
    addMemory(chosen[i], 1);
  }
  state.friends = chosen.slice();
  placeEveryone();
  makeStations();
  updateTopBar();
  setTimeout(function () { showTip(0); }, 600);
};

function showTip(step) {
  if (step === 3) {
    $('coach').classList.remove('on');
    play();
    firstFriendPost();
    return;
  }

  let next = function () { showTip(step + 1); };
  if (step === 0) {
    coachAt(worldToScreen(mePos.x, mePos.y), "This is you. Here, you can interact with your friends and spend some time with them. The experience will end when you're gone.", 'Click anywhere to continue', next);
  } else if (step === 1) {
    let u = users[state.friends[0]];
    coachAt(worldToScreen(u.px, u.py), 'This is your friend. Click the star icon to view their posts or start a chat.', 'Click anywhere to continue', next);
  } else {
    let r = $('play').getBoundingClientRect();
    coachAt({ x: r.x + r.width / 2, y: r.y + r.height / 2 }, 'Time moves forward on its own. Click here to pause. You can drag the timeline back and forth.',
      "You don't need to click everything. Click anywhere to start.", next);
  }
}

function coachAt(p, text, small, onClick) {
  $('coach').classList.add('on');
  $('ring').style.left = p.x + 'px';
  $('ring').style.top = p.y + 'px';
  $('tipT').textContent = text;
  $('tipS').textContent = small;
  let h = $('tip').offsetHeight;
  let left = constrain(p.x - 130, 16, width - 276);
  let top = p.y > height * 0.6 ? p.y - h - 40 : p.y + 60;
  if (top < 16 || top + h > height - 16) {
    top = constrain(p.y - h / 2, 16, height - h - 16);
    left = p.x + 60;
    if (left + 260 > width - 16) left = p.x - 320;
  }
  $('tip').style.left = left + 'px';
  $('tip').style.top = top + 'px';
  $('coach').onclick = onClick;
}

function firstFriendPost() {
  let f = state.friends.find(function (id) { return users[id].setting === 'later'; });
  if (f === undefined) f = state.friends[0];
  let u = users[f];
  getPosts(u)[0].comments.push({ who: 'Sam K.', text: 'Love this!', year: START_YEAR });
  setTimeout(function () {
    let now = state.year === START_YEAR;
    if (now) showBubble(f, personaOf(u).firstPost, 5000);
    notify('post', u.name + ' posted something new. Go and leave a comment!', {
      year: START_YEAR, who: f, long: true, important: true, quiet: !now, onClick: function () { openFriend(f); }
    });
  }, 800);
}

$('crossGo').onclick = function () {
  let next = state.afterCross;
  state.afterCross = null;
  $('crossNo').hidden = true;
  $('crossGo').textContent = 'Continue';
  $('cross').classList.add('hide');
  if (next) next();
};

$('crossNo').onclick = function () {
  state.afterCross = null;
  $('crossGo').onclick();
};
