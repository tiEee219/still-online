let state = {};

function resetState() {
  state = {
    year: START_YEAR,
    nickname: 'You',
    myColour: '#b9cde4',
    mySetting: null,
    firstSetting: null,
    secondsToDecide: 0,
    trustee: null,
    trusteeYear: null,

    allFriends: [],
    friends: [],
    memories: [],
    photos: [],
    chats: {},
    unread: {},
    myPosts: [],
    declines: [],
    lookAfter: null,
    reports: [],
    firstComment: null,
    bell: [],

    done: {},
    playing: false,
    holdUntil: 0,
    crossSeen: false,
    focus: null,
    focusFade: 0,
    nextStrangerLine: 0,
    lastReminderYear: 0,
    lastAskYear: 0,
    lastDeathYear: 0,
    deathSeen: {},
    recommendCount: 0,
    deadRec: null,
    ai: null,

    ended: false,
    endingSoon: false,
    endYear: null,
    endBaseYear: null,
    imagined: false,
    lonely: false,
    survivalShown: false,
    showMe: false,
    meReported: false,
    witness: undefined,
    seenEndings: [],
    afterCross: null,
    crossAt: null,
    crossEvent: null
  };
}
resetState();

function happened(record) {
  return record.year <= state.year;
}

function addMemory(friendId, amount, year) {
  let m = { friend: friendId, amount: amount, year: year || state.year };
  state.memories.push(m);
  if (happened(m)) memoryPop(friendId, amount);
}

function memoryCount(friendId) {
  let total = 0;
  for (let i = 0; i < state.memories.length; i++) {
    let m = state.memories[i];
    if (m.friend === friendId && happened(m)) total += m.amount;
  }
  return total;
}

function declinesFrom(friendId) {
  return state.declines.filter(function (d) { return d.friend === friendId && happened(d); }).length;
}

function myPostsNow() {
  return state.myPosts.filter(happened).reverse().sort(function (a, b) { return b.year - a.year; });
}

function photosNow() {
  return state.photos.filter(happened);
}

function sharedPhotoWith(friendId, year) {
  for (let p of state.photos) {
    if (p.friend === friendId && p.year <= (year || state.year)) return p;
  }
  return null;
}

function updateFriendList() {
  let ids = [];
  for (let i = 0; i < state.allFriends.length; i++) {
    if (state.allFriends[i].since <= state.year) ids.push(state.allFriends[i].id);
  }
  if (ids.join() !== state.friends.join()) {
    state.friends = ids;
    placeEveryone();
  }
}

function friendBefore(id, year) {
  return state.allFriends.some(function (a) { return a.id === id && a.since < year; });
}

function byYear(a, b) {
  return a.year - b.year;
}

function isFriend(id) {
  return state.friends.includes(id);
}

function bestFriend() {
  let best = null;
  let most = 5;
  for (let i = 0; i < state.friends.length; i++) {
    let f = state.friends[i];
    if (memoryCount(f) > most) {
      most = memoryCount(f);
      best = f;
    }
  }
  return best;
}

function friendsByMemories(aliveIn) {
  let list = [];
  for (let i = 0; i < state.friends.length; i++) {
    let f = state.friends[i];
    if (aliveIn !== undefined && isGone(users[f], aliveIn)) continue;
    list.push(f);
  }
  list.sort(function (a, b) {
    return memoryCount(b) - memoryCount(a);
  });
  return list;
}

function howMany(n, one, many) {
  if (n === 1) return '1 ' + one;
  return n + ' ' + many;
}
