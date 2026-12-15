let worldSeed;
let users = [];
let me = {};
let livingCount = [];
let deadCount = [];
let crossYear = null;
let backgroundStars = [];
let galaxyDust = [];
let lowDust = [];

function pickNewWorld() {
  worldSeed = 1000 + Math.floor(Math.random() * 9000);
}

function deathChance(age, year, sex) {
  let y = year - 2026;
  let a = min(age, 125);
  if (sex === 'x') {
    return (QX.m[y][a] + QX.f[y][a]) / 2 / 100000;
  }
  return QX[sex][y][a] / 100000;
}

function rollDeathYear(startAge, sex) {
  for (let y = START_YEAR + 1; y <= END_YEAR; y++) {
    let age = startAge + y - START_YEAR;
    if (random() < deathChance(age, y, sex)) return y;
  }
  return null;
}

function randomSetting() {
  let r = random();
  for (let i = 0; i < SETTING_CHANCES.length; i++) {
    if (r < SETTING_CHANCES[i][1]) return SETTING_CHANCES[i][0];
    r -= SETTING_CHANCES[i][1];
  }
  return 'later';
}

function randomAge() {
  let total = 0;
  for (let i = 0; i < AGE_GROUPS.length; i++) total += AGE_GROUPS[i][2];

  let r = random(total);
  for (let i = 0; i < AGE_GROUPS.length; i++) {
    let g = AGE_GROUPS[i];
    if (r < g[2]) return g[0] + floor(random(g[1] - g[0] + 1));
    r -= g[2];
  }
  return 40;
}

function diskTilt() {
  return max(0.42, 0.45 * (height - 190) / (width - 80));
}

function diskPoint(r) {
  let a = floor(random(2)) * PI + r * 2.4 + randomGaussian(0, 0.45);
  if (random() < 0.25) a = random(TWO_PI);
  let w = width - 80;
  let h = height - 190;
  let x = 0.5 * w + cos(a) * r * 0.5 * w;
  let y = 0.47 * h + sin(a) * r * 0.5 * w * diskTilt() + randomGaussian(0, 0.025 * w * (1 - min(r, 1) * 0.6));
  return { x: x / w, y: y / h };
}

function spreadOut(list) {
  let placed = [];
  for (let i = 0; i < list.length; i++) {
    let x, y;
    for (let tries = 0; tries < 40; tries++) {
      let p = diskPoint(min(0.15 + -log(1 - random()) * 0.4, 0.92));
      x = p.x;
      y = p.y;
      if (y < 0.02 || y > 0.98) {
        tries--;
        continue;
      }
      if (dist(x, y * 1.2, 0.5, 0.47 * 1.2) < 0.17) {
        tries--;
        continue;
      }
      let tooClose = false;
      for (let j = 0; j < placed.length; j++) {
        if (dist(x * 1.9, y, placed[j].x * 1.9, placed[j].y) <= 0.042) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) break;
    }
    placed.push({ x: x, y: y });
    list[i].nx = x;
    list[i].ny = y;
  }
}

function makeWorld() {
  randomSeed(worldSeed);
  users = [];
  livingCount = [];
  deadCount = [];
  crossYear = null;
  backgroundStars = [];
  galaxyDust = [];
  lowDust = [];

  for (let i = 0; i < PERSONAS.length; i++) {
    let p = PERSONAS[i];
    users.push({ id: i, persona: p, name: p.name, age: p.age, hue: p.hue, setting: p.setting, sex: p.sex });
  }

  let count = { f: 0, m: 0 };
  for (let i = 0; i < NUM_STRANGERS; i++) {
    let sex = random() < 0.5 ? 'm' : 'f';
    let names = sex === 'f' ? FEMALE_NAMES : MALE_NAMES;
    let n = count[sex];
    count[sex]++;
    let initial = String.fromCharCode(65 + (floor(n / names.length) + worldSeed) % 26);
    let age = randomAge();
    let hue = random() < 0.6 ? 35 + floor(random(12)) : 205 + floor(random(25));
    users.push({
      id: users.length,
      persona: null,
      name: names[n % names.length] + ' ' + initial + '.',
      age: age,
      hue: hue,
      setting: randomSetting(),
      sex: sex
    });
  }

  spreadOut(users);

  for (let i = 0; i < users.length; i++) {
    let u = users[i];
    u.deathYear = rollDeathYear(u.age, u.sex);
    u.twinkle = random(TWO_PI);
    u.colour = color('hsl(' + u.hue + ',45%,86%)');
    u.posts = null;
    if (u.setting === 'entrust') {
      u.trustee = PERSONAS.length + floor(random(NUM_STRANGERS));
      if (u.trustee === u.id) u.trustee = PERSONAS.length + (u.id - PERSONAS.length + 1) % NUM_STRANGERS;
    }
  }

  me = { deathYear: rollDeathYear(20, 'x'), survived: false };
  if (me.deathYear === null) {
    me.deathYear = END_YEAR;
    me.survived = true;
  }

  let sam = null;
  let best = 9;
  for (let i = PERSONAS.length; i < users.length; i++) {
    let d = dist(users[i].nx, users[i].ny, 0.5, 0.47);
    if (d < best) {
      best = d;
      sam = users[i];
    }
  }
  sam.name = 'Sam K.';
  sam.sex = 'm';
  sam.deathYear = 2030;
  sam.setting = 'memorial';
  sam.isOmen = true;

  for (let y = START_YEAR; y <= END_YEAR; y++) {
    let dead = 0;
    for (let i = 0; i < users.length; i++) {
      if (isGone(users[i], y)) dead++;
    }
    deadCount.push(dead);
    livingCount.push(users.length - dead);
    if (crossYear === null && dead > users.length - dead) crossYear = y;
  }

  for (let i = 0; i < 200; i++) {
    backgroundStars.push({ x: random(), y: random(), size: random(0.2, 1.1), alpha: random(0.1, 0.5) });
  }
  for (let i = 0; i < 8000; i++) {
    let r = min(-log(1 - random()) * 0.5, 1.15);
    let p = diskPoint(r);
    let colour = '#f2efe8';
    if (r < random(0.7)) colour = '#ffd29a';
    else if (random() < 0.3) colour = '#c4d0ff';
    galaxyDust.push({ x: p.x, y: p.y, size: random(0.4, 1.5), alpha: random(0.3, 1), colour: colour });
  }
  for (let i = 0; i < 1400; i++) {
    let up = pow(random(), 1.6) * 0.6;
    let fade = pow(1 - up / 0.6, 1.2);
    let colour = random() < 0.8 - up ? '#ffd29a' : '#f2efe8';
    lowDust.push({ x: random(), y: 1 - up, size: random(0.4, 1.4), alpha: random(0.3, 0.9) * fade, colour: colour });
  }
}

function isGone(u, year) {
  return u.deathYear !== null && u.deathYear <= year;
}

function statusOf(u, year) {
  if (!isGone(u, year)) return 'alive';
  if (isFriend(u.id) && u.deathYear < me.deathYear) {
    if (!toldPlatform(u.id, year)) return 'later';
    if (u.setting === 'later') return 'memorial';
  }
  let L = state.lookAfter;
  if (L && L.friend === u.id && L.letGo <= year) return 'deleted';
  if (u.setting === 'delete') return 'deleted';
  return u.setting;
}

function toldPlatform(f, year) {
  return state.reports.some(function (r) { return r.friend === f && r.year <= year; });
}

function sheHe(u) {
  return u.sex === 'f' ? 'She' : 'He';
}

function herHis(u) {
  return u.sex === 'f' ? 'her' : 'his';
}

function trusteeOf(u) {
  if (u.trustee === -1) return { name: 'you', px: mePos.x, py: mePos.y };
  return users[u.trustee];
}

function trusteeGone(u, year) {
  return u.trustee !== -1 && isGone(users[u.trustee], year);
}

function personaOf(u) {
  return u.persona || STRANGER;
}

function ageIn(u, year) {
  return u.age + year - START_YEAR;
}

function statusText(u, year) {
  let s = statusOf(u, year);
  if (s === 'alive') return 'Age ' + ageIn(u, year);
  return STATUS_LABELS[s];
}

function postFor(u, year) {
  let age = ageIn(u, year);
  let group = 3;
  if (age < 40) group = 0;
  else if (age < 55) group = 1;
  else if (age < 70) group = 2;

  let list = personaOf(u).posts[group];
  let n = floor((year - START_YEAR) / 4);
  return list[n % list.length];
}

function getPosts(u) {
  if (u.posts) return u.posts;
  u.posts = [{ id: u.id + '-0', year: START_YEAR, text: personaOf(u).firstPost, photo: 'solo', comments: [] }];
  for (let y = START_YEAR + 1; y <= END_YEAR; y++) {
    if (postsIn(u, y)) u.posts.push({ id: u.id + '-' + y, year: y, text: postFor(u, y), comments: [] });
  }
  return u.posts;
}

function postsIn(u, y) {
  return (y + u.id) % 4 === 0 && postFor(u, y) !== postFor(u, y - 12) && u.deathYear !== y + 1;
}
