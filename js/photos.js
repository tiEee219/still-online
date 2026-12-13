let photoCanvas = {};
let photoData = {};

function photoKey(friendId, shared) {
  if (shared) return friendId + 's';
  return friendId + '';
}

function drawSkyOn(g, top, bottom) {
  for (let i = 0; i < 150; i++) {
    g.stroke(g.lerpColor(g.color(top), g.color(bottom), i / 150));
    g.line(0, i, 240, i);
  }
  g.noStroke();
}

function makePhoto(friendId, shared) {
  let key = photoKey(friendId, shared);
  if (photoCanvas[key]) return photoCanvas[key];

  let scene = personaOf(users[friendId]).scene;
  let g = createGraphics(240, 150);
  g.pixelDensity(1);
  g.noStroke();

  if (scene === 'sea') {
    drawSkyOn(g, '#7cc4f0', '#e3f4fb');
    g.fill(255, 244, 214);
    g.circle(180, 40, 30);
    g.fill('#2f86c4');
    g.rect(0, 95, 240, 55);
    g.fill(255, 255, 255, 120);
    for (let i = 0; i < 6; i++) {
      g.rect(20 + i * 38, 108 + (i % 2) * 14, 18, 2);
    }
  }

  if (scene === 'cat') {
    g.background('#f3d9b1');
    g.fill('#e9c08a');
    g.rect(0, 110, 240, 40);
    g.fill('#a9d4ec');
    g.rect(150, 20, 60, 50, 4);
    g.fill('#d9822b');
    g.ellipse(80, 100, 70, 40);
    g.circle(52, 78, 30);
    g.triangle(40, 70, 44, 54, 52, 66);
    g.triangle(56, 66, 62, 54, 66, 70);
  }

  if (scene === 'stage') {
    g.background('#1b1433');
    g.fill(255, 236, 170, 60);
    g.triangle(120, 0, 70, 150, 170, 150);
    g.fill('#e07ab8');
    g.rect(0, 125, 240, 25);
    g.fill(30);
    g.ellipse(120, 92, 22, 22);
    g.rect(110, 102, 20, 26, 6);
  }

  if (scene === 'bakery') {
    g.background('#f4d6b8');
    g.fill('#c27b5a');
    g.rect(0, 110, 240, 40);
    for (let i = 0; i < 5; i++) {
      let x = 40 + i * 40;
      let y = 90 + (i % 2) * 10;
      g.fill('#b8763f');
      g.circle(x, y, 30);
      g.fill('#5a3a22');
      g.circle(x - 6, y - 4, 4);
      g.circle(x + 6, y + 4, 4);
    }
  }

  if (scene === 'city') {
    drawSkyOn(g, '#f7c77a', '#d3664a');
    g.fill('#3a2a3a');
    for (let i = 0; i < 7; i++) {
      let h = 50 + (i * 37) % 60;
      g.rect(i * 36, 150 - h, 30, h);
    }
    g.fill(255, 230, 160);
    for (let i = 0; i < 18; i++) {
      g.rect(6 + (i * 13) % 230, 100 + (i * 7) % 40, 4, 5);
    }
  }

  if (scene === 'garden') {
    drawSkyOn(g, '#bfe3a5', '#eef8e4');
    g.fill('#5c8f3a');
    g.rect(0, 100, 240, 50);
    g.fill('#3f6f2a');
    for (let i = 0; i < 6; i++) {
      g.rect(20 + i * 38, 60, 4, 45);
    }
    g.fill('#d1402c');
    for (let i = 0; i < 9; i++) {
      g.circle(24 + (i * 27) % 220, 70 + (i * 11) % 30, 13);
    }
  }

  if (shared) {
    let x = scene === 'stage' ? 70 : 120;
    g.fill(20, 24, 36);
    g.circle(x - 16, 108, 16);
    g.rect(x - 25, 116, 18, 30, 8, 8, 0, 0);
    g.circle(x + 16, 108, 16);
    g.rect(x + 7, 116, 18, 30, 8, 8, 0, 0);
  }

  photoData[key] = g.elt.toDataURL();
  photoCanvas[key] = g;
  return g;
}

function photoUrl(friendId, shared) {
  makePhoto(friendId, shared);
  return photoData[photoKey(friendId, shared)];
}

function photoTag(friendId, shared) {
  let name = safe(users[friendId].name);
  let alt;
  if (shared) alt = 'Photo of you and ' + name;
  else alt = name + "'s photo";
  return '<img class="pic" alt="' + alt + '" src="' + photoUrl(friendId, shared) + '">';
}

function clearPhotos() {
  for (let key in photoCanvas) {
    photoCanvas[key].remove();
  }
  photoCanvas = {};
  photoData = {};
}
