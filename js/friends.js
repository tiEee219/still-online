function addChat(f, from, text, year) {
  let m = { from: from, text: text, year: year || state.year };
  if (!state.chats[f]) state.chats[f] = [];
  state.chats[f].push(m);
  if (from === 'them' && state.focus !== f && happened(m)) state.unread[f] = true;
  return m;
}

function openFocus(who) {
  closeAI();
  state.focus = who;
  document.body.classList.add('fm');
  document.body.classList.toggle('me', who === 'me');
  $('focusX').classList.add('on');
  $('page').classList.add('on');
  $('tellBox').classList.remove('on');
  $('page').scrollTop = 0;
  $('postP').scrollTop = 0;
}

function openFriend(f) {
  state.unread[f] = false;
  openFocus(f);
  showFriendPage(f);
}

function openMe() {
  openFocus('me');
  showMyPage();
}

function closeFocus() {
  state.focus = null;
  setTimeout(function () {
    if (state.focus === null) document.body.classList.remove('fm', 'me');
  }, 300);
  $('focusX').classList.remove('on');
  $('page').classList.remove('on');
  $('tellBox').classList.remove('on');
}

function showFriendPage(f) {
  showChat(f);
  showPosts(f);
}

function memoryText(f) {
  return 'You share ' + howMany(memoryCount(f), 'memory', 'memories');
}

function msgHtml(u, m) {
  let note = m.year;
  if (m.from === 'me' && isGone(u, m.year)) note += ' · sent';
  return '<div class="msg' + (m.from === 'me' ? ' me' : '') + '">' + safe(m.text) + '<small>' + note + '</small></div>';
}

function showChat(f) {
  let u = users[f];
  let status = statusOf(u, state.year);
  if (status === 'deleted') {
    $('chatP').innerHTML = '<div class="sub">Messages · Account deleted</div><p class="sys">No messages here any more</p>';
    return;
  }
  let html = '<div class="sub">Messages · ' + (status === 'alive' ? 'Online' : 'Last online: ' + (u.deathYear - 1)) + '</div>';

  let msgs = '';
  let chat = (state.chats[f] || []).filter(happened).sort(byYear);
  for (let i = 0; i < chat.length; i++) msgs += msgHtml(u, chat[i]);
  html += '<div class="msgs" id="msgs">' + (msgs || '<p class="sys">No messages yet</p>') + '</div>';

  let invite = cards.find(function (c) { return c.invite === f; });
  if (invite) {
    html += '<div class="chips" id="msgChips"><button data-yes="1">OK!</button><button data-yes="0">Maybe next time</button></div>';
    $('chatP').innerHTML = html;
    scrollToEnd($('msgs'));
    $('msgChips').onclick = function (e) {
      if (!e.target.dataset.yes) return;
      removeCard(invite);
      answerInvite(f, e.target.dataset.yes === '1', false, invite.year);
      showFriendPage(f);
    };
    return;
  }

  let quick = status === 'alive' ? ['How are you?', 'Free this weekend?', 'Miss you'] : ['Miss you', 'Happy birthday', 'Are you well over there?'];
  html += '<div class="chips" id="msgChips">' + buttons(quick, 'data-q') + '</div>' +
    '<form class="send" id="msgF"><input id="msgI" placeholder="Write a message..." autocomplete="off" maxlength="60"><button>Send</button></form>';

  $('chatP').innerHTML = html;
  scrollToEnd($('msgs'));

  $('msgF').onsubmit = function (e) {
    e.preventDefault();
    sendMessage(f, $('msgI').value);
  };
  $('msgChips').onclick = function (e) {
    if (e.target.dataset.q) sendMessage(f, e.target.dataset.q);
  };
}

function showPosts(f) {
  let u = users[f];
  let status = statusOf(u, state.year);

  let html = '<div class="who"><span class="av" style="--h:' + u.hue + '">' + safe(u.name[0]) + '</span><div>' +
    '<h4>' + safe(u.name) + '</h4><div class="sub">' + personaOf(u).tag;
  if (status === 'alive') html += ' · age ' + ageIn(u, state.year);
  html += '</div></div><div class="tags">';
  if (status === 'deleted') html += '<span class="chip">Deleted</span>';
  if (status === 'memorial') html += '<span class="chip c">Memorial</span>';
  if (status === 'entrust' && trusteeGone(u, state.year)) html += '<span class="chip g">' + STATUS_LABELS.entrust + '</span>';
  else if (status === 'entrust') html += '<span class="chip g">Run by ' + safe(trusteeOf(u).name) + '</span>';
  if (status === 'later') html += '<span class="chip r">Last appeared in ' + (u.deathYear - 1) + '</span>';
  html += '<span class="memn">' + memoryText(f) + '</span></div></div>';

  let tell = status === 'later' ? tellNote(u) + '<button id="tellB">Notify the platform</button>' : '';
  let besideStar = window.innerWidth > 820 && window.innerHeight > 500;
  $('tellBox').innerHTML = besideStar ? tell : '';
  $('tellBox').classList.toggle('on', besideStar && tell !== '');
  $('tellBox').onclick = function (e) {
    if (e.target.id === 'tellB') tellPlatform(f);
  };
  if (!besideStar && tell) html += '<div class="tell">' + tell + '</div>';

  if (status === 'deleted') {
    html += '<div class="gone">This page is no longer available</div>';
    let mine = 0;
    getPosts(u).forEach(function (p) {
      mine += p.comments.filter(function (c) { return happened(c) && c.who === state.nickname; }).length;
    });
    if (mine > 0) html += '<p class="sys">The ' + howMany(mine, 'comment', 'comments') + (mine === 1 ? ' you wrote has' : ' you wrote have') + ' also disappeared.</p>';
    if (sharedPhotoWith(f)) html += '<p class="sys">Your photo together has disappeared, too.</p>';
  } else {
    html += postsHtml(u, status);
    if (status === 'entrust' && u.trustee === -1) html += '<p class="sys">You look after this account.</p>';
    else if (status === 'entrust' && trusteeGone(u, state.year)) {
      let T = trusteeOf(u);
      html += '<p class="sys">' + safe(u.name) + ' left this account to ' + safe(T.name) + ', but ' + safe(T.name) + ' died in ' + T.deathYear + '.</p>';
    } else if (status === 'entrust') html += '<p class="sys">' + safe(trusteeOf(u).name) + ' looks after this account.</p>';
  }

  let scroll = $('postP').scrollTop;
  $('postP').innerHTML = html;
  $('postP').scrollTop = scroll;

  $('postP').onclick = function (e) {
    if (e.target.dataset.c) openCommentBox(f, e.target);
    if (e.target.id === 'tellB') tellPlatform(f);
  };
}

function postsHtml(u, status) {
  let last = isGone(u, state.year) ? u.deathYear - 1 : state.year;
  let list = getPosts(u).filter(function (p) { return p.year <= last; });
  list.sort(function (a, b) { return b.year - a.year; });

  let html = '';
  for (let i = 0; i < list.length; i++) {
    let p = list[i];
    let label = p.last && isGone(u, state.year) ? p.year + ' · Last post' : p.year;
    html += '<div class="post"><div class="d">' + label + '</div><p>' + safe(p.text) + '</p>';
    if (p.photo) html += photoTag(u.id, p.photo === 'shared');
    p.comments.filter(happened).sort(byYear).forEach(function (c) {
      html += '<div class="cm"><b>' + safe(c.who) + '</b>' + safe(c.text) + ' <span>· ' + c.year + '</span></div>';
    });
    if (status === 'memorial' && p === getPosts(u)[0] && state.year > u.deathYear) {
      html += '<div class="cm"><b>Zoe</b>Miss you <span>· ' + (u.deathYear + 1) + '</span></div>';
    }
    html += '<button class="cbtn" data-c="' + p.id + '">Comment</button><div class="cbox"></div></div>';
  }
  return html;
}

function openCommentBox(f, button) {
  let postId = button.dataset.c;
  let box = button.nextElementSibling;
  let post = getPosts(users[f]).find(function (p) { return p.id === postId; });
  let ideas = post.last ? LAST_POST_IDEAS : COMMENT_IDEAS;
  box.innerHTML = '<div class="chips">' + buttons(ideas, 'data-q') + '</div>' +
    '<form class="send"><input placeholder="Write a comment..." maxlength="60"><button>Send</button></form>';

  let input = box.querySelector('input');
  box.querySelector('form').onsubmit = function (e) {
    e.preventDefault();
    addComment(f, postId, input.value);
  };
  box.querySelector('.chips').onclick = function (e) {
    if (e.target.dataset.q) addComment(f, postId, e.target.dataset.q);
  };
  input.focus();
}

function sendMessage(f, text) {
  text = text.trim();
  if (!text) return;
  let u = users[f];
  showNewMessage(f, addChat(f, 'me', text));
  addMemory(f, 1);
  $('msgI').value = '';
  $('postP').querySelector('.memn').textContent = memoryText(f);

  if (!isGone(u, state.year)) {
    let year = state.year;
    let reply = replyTo(u, text);
    setTimeout(function () {
      showNewMessage(f, addChat(f, 'them', reply, year));
    }, 1400);
  }
}

function showNewMessage(f, m) {
  if (state.focus !== f || !$('msgs') || !happened(m)) return;
  let empty = $('msgs').querySelector('.sys');
  if (empty) empty.remove();
  $('msgs').insertAdjacentHTML('beforeend', msgHtml(users[f], m));
  scrollToEnd($('msgs'));
}

function addComment(f, postId, text) {
  text = text.trim();
  if (!text) return;
  let u = users[f];
  let post = getPosts(u).find(function (p) { return p.id === postId; });

  post.comments.push({ who: state.nickname, text: text, year: state.year });
  addMemory(f, 2);
  if (!state.firstComment) state.firstComment = { friend: f, text: text, year: state.year };
  showPosts(f);

  if (!isGone(u, state.year)) {
    let year = state.year;
    let reply = replyTo(u, text, post);
    setTimeout(function () {
      post.comments.push({ who: u.name, text: reply, year: year });
      addMemory(f, 1, year);
      let typing = $('postP').querySelector('.cbox input');
      if (state.focus === f && !(typing && typing.value)) showPosts(f);
    }, 1500);
  }
}

function showMyPage() {
  let html = '<h4>' + safe(state.nickname) + '</h4><div class="sub">Age ' + (20 + state.year - START_YEAR) + ' · Joined 2026</div><div class="mine">';

  let posts = myPostsNow();
  let photos = photosNow();
  let list = posts.concat(photos.slice().reverse());
  list.sort(function (a, b) { return b.year - a.year; });

  list.forEach(function (item) {
    html += '<div class="post"><div class="d">' + item.year + '</div>';
    if (item.friend !== undefined) {
      let friend = users[item.friend];
      html += '<p>' + friend.name + ' posted a photo with you ' + personaOf(friend).place + '</p>' + photoTag(friend.id, true);
    } else {
      html += '<p>' + safe(item.text) + '</p>';
      item.replies.filter(happened).forEach(function (r) {
        html += '<div class="cm"><b>' + safe(r.who) + '</b>' + safe(r.text) + '</div>';
      });
    }
    html += '</div>';
  });

  html += '</div>';
  if (posts.length === 0 && photos.length === 0) html += "<p class=\"sys\">You haven't posted yet.</p>";
  $('postP').innerHTML = html;
}
