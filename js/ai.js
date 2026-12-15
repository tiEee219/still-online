function launchAI(f, year) {
  startAI(f, year);
  let u = users[f];
  messageScreen(year + '<br>New on Still Online: AI.<br><br>' + safe(u.name) + ' passed away in ' + u.deathYear + '.<br>Now you can talk to "them" again.',
    'Try it', openAI);
}

function askAboutAI(f, year) {
  let u = users[f];
  let him = u.sex === 'f' ? 'her' : 'him';
  messageScreen(year + '<br>New on Still Online: AI.<br><br>' + safe(u.name) + " hasn't been online for " + howMany(year - u.deathYear + 1, 'year', 'years') + '.<br>' +
    'Has ' + sheHe(u).toLowerCase() + ' passed away?<br>Notify us to try out the AI feature, and you can talk to ' + him + ' again.',
    'Notify us and start chatting', function () {
      tellPlatform(f);
      state.done.ai = true;
      startAI(f, year);
      openAI();
    }, 'No');
}

function startAI(f, year) {
  state.ai = { friend: f, log: [], turns: 0, locked: false, typing: false, year: year };
  $('aiTab').innerHTML = '<i></i>' + safe(users[f].name) + ' · AI';
  $('aiTab').classList.add('on');
  notify('ai', 'Do you miss ' + users[f].name + '? Have a chat with ' + users[f].name + "'s AI, just as you used to.", { quiet: true });
}

function updateAITab() {
  if (!state.ai) return;
  if (state.year < state.ai.year) {
    $('aiP').classList.remove('on');
    $('aiTab').classList.remove('on');
  } else if (!isOn('aiP')) {
    $('aiTab').classList.add('on');
  }
}

function openAI() {
  if (!state.ai || state.ended) return;
  closeFocus();
  $('pushes').innerHTML = '';
  $('aiP').classList.add('on');
  $('aiTab').classList.remove('on');
  showAI();
}

function closeAI() {
  if (!isOn('aiP')) return;
  $('aiP').classList.remove('on');
  if (state.ai && !state.ended) $('aiTab').classList.add('on');
}
$('aiTab').onclick = openAI;

function showAI() {
  let ai = state.ai;
  let u = users[ai.friend];
  let name = safe(u.name);

  let msgs = '';
  for (let i = 0; i < ai.log.length; i++) {
    msgs += '<div class="msg' + (ai.log[i].mine ? ' me' : '') + '">' + safe(ai.log[i].text) + '</div>';
  }
  if (!msgs) msgs = '<p class="sys">' + name + ' passed away in ' + u.deathYear + '.<br>Now you can talk to "them" again.</p>';

  $('aiP').innerHTML = '<button class="px" id="aiX" aria-label="Close">✕</button>' +
    '<h4>' + name + ' (AI)</h4><div class="sub">Made from 2,847 of their old messages</div>' +
    '<span class="chip">AI · Beta · 3 free messages</span>' +
    '<div class="msgs" id="aiM">' + msgs + '</div><div id="aiBottom"></div>';
  $('aiX').onclick = closeAI;
  showAIBottom();
  scrollToEnd($('aiM'));
}

function showAIBottom() {
  let ai = state.ai;
  let name = safe(users[ai.friend].name);
  let html;

  if (ai.locked) {
    html = '<div class="post"><p><b>Free trial over</b></p><p class="sys">£4.99 a month to keep talking to ' + name + '</p></div>';
  } else if (ai.turns >= 3 && !ai.typing) {
    html = '<div class="post"><p><b>£4.99 a month to keep talking to ' + name + '</b></p>' +
      '<div class="chips" id="aiPay">' + buttons(['Pay', 'No thanks'], 'data-q') + '</div></div>';
  } else {
    html = '<div class="chips" id="aiC">' + buttons(['I miss you', 'How are you?', 'Do you remember that day?'], 'data-q') + '</div>' +
      '<form class="send" id="aiF"><input id="aiI" placeholder="Say something..." maxlength="60" autocomplete="off"><button>Send</button></form>';
  }
  $('aiBottom').innerHTML = html;

  if ($('aiC')) {
    $('aiC').onclick = function (e) {
      if (e.target.dataset.q) aiSay(e.target.dataset.q);
    };
    $('aiF').onsubmit = function (e) {
      e.preventDefault();
      aiSay($('aiI').value);
    };
  }
  if ($('aiPay')) {
    $('aiPay').onclick = function (e) {
      if (!e.target.dataset.q) return;
      ai.locked = true;
      closeAI();
      blackScreen('Would you be willing to pay to talk to someone you miss?', 2600);
    };
  }
}

function addAIMessage(text, mine) {
  let box = $('aiM');
  let empty = box.querySelector('.sys');
  if (empty) empty.remove();
  let el = document.createElement('div');
  el.className = mine ? 'msg me' : 'msg';
  el.textContent = text;
  box.appendChild(el);
  scrollToEnd(box);
  return el;
}

function fullStop(s) {
  return '.!?'.includes(s[s.length - 1]) ? s : s + '.';
}

function aiSay(text) {
  let ai = state.ai;
  text = text.trim();
  if (!text || ai.typing || ai.turns >= 3) return;
  let u = users[ai.friend];

  ai.log.push({ mine: true, text: text });
  ai.turns++;
  ai.typing = true;
  addAIMessage(text, true);
  $('aiI').value = '';

  let line = fullStop(replyTo(u, text));
  if (ai.turns === 2) line += ' By the way: ' + fullStop(personaOf(u).firstPost);
  if (ai.turns === 3) line += ' Go premium to hear my voice.';

  setTimeout(function () {
    let bubble = addAIMessage('', false);
    let i = 0;
    let timer = setInterval(function () {
      i++;
      if (!bubble.isConnected) $('aiM').appendChild(bubble);
      bubble.textContent = line.slice(0, i);
      scrollToEnd($('aiM'));
      if (i >= line.length) {
        clearInterval(timer);
        ai.log.push({ mine: false, text: line });
        ai.typing = false;
        if (ai.turns >= 3) {
          showAIBottom();
          scrollToEnd($('aiM'));
        }
      }
    }, 45);
  }, 700);
}
