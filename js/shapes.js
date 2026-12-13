let COL = {};
function makeColours() {
  COL.white = color(255, 255, 255);
  COL.candle = color(236, 174, 81);
  COL.red = color(216, 104, 100);
  COL.gold = color(235, 191, 71);
  COL.goldLight = color(240, 207, 117);
  COL.spark = color(234, 227, 215);
  COL.birthday = color(223, 194, 144);
  COL.core = color(255, 206, 140);
}

function glow(x, y, radius, c, alpha) {
  let r = red(c);
  let g = green(c);
  let b = blue(c);
  let ctx = drawingContext;
  let grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')');
  grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TWO_PI);
  ctx.fill();
}

function gravestone(x, y, size, alpha) {
  stroke(168, 173, 190, 170 * alpha);
  strokeWeight(max(0.8, size / 16));
  fill(132, 138, 156, 255 * alpha);
  rect(x - size * 0.4, y - size / 2, size * 0.8, size, size * 0.4, size * 0.4, 1, 1);

  stroke(60, 64, 80, 220 * alpha);
  line(x - size * 0.65, y + size / 2, x + size * 0.65, y + size / 2);

  if (size > 12) {
    stroke(150, 156, 176, 160 * alpha);
    strokeWeight(1);
    line(x - size * 0.15, y - size * 0.12, x + size * 0.15, y - size * 0.12);
    line(x, y - size * 0.28, x, y + size * 0.05);
  }
  noStroke();
}

function candle(x, y, k) {
  glow(x, y - 5 * k, 14 * k, COL.candle, 0.55);
  noStroke();
  fill(236, 226, 205);
  rect(x - 1.6 * k, y - 2 * k, 3.2 * k, 6 * k, 0.8 * k);
  fill(255, 214, 140);
  ellipse(x, y - 5 * k, 3.2 * k, 6 * k);
}

function redDot(x, y, k) {
  glow(x, y, 8 * k, COL.red, 0.4);
  noStroke();
  fill(226, 104, 98);
  circle(x, y, 6 * k);
}

function goldOutline(x, y, size) {
  let gap = max(1.6, size * 0.16);
  let w = size * 0.8 + gap * 2;
  let h = size + gap * 1.5;
  noFill();
  stroke(214, 182, 112, 230);
  strokeWeight(max(0.9, size / 14));
  rect(x - w / 2, y - size / 2 - gap, w, h, w / 2, w / 2, 1, 1);
  noStroke();
}

function dashedCircle(x, y, r, alpha, weight) {
  noFill();
  stroke(190, 196, 215, 255 * alpha);
  strokeWeight(weight || 1);
  drawingContext.setLineDash([3, 3]);
  circle(x, y, r * 2);
  drawingContext.setLineDash([]);
}

function drawFriend(u, x, y, s, year) {
  let status = statusOf(u, year);
  let pulse = 0.8 + 0.2 * sin(millis() / 625 + u.twinkle);

  if (status === 'alive') {
    glow(x, y, 30 * pulse * s, color('hsl(' + u.hue + ',35%,72%)'), 0.5);
    noStroke();
    fill(color('hsl(' + u.hue + ',40%,88%)'));
    circle(x, y, 12 * s);
  } else if (status === 'deleted') {
    dashedCircle(x, y, 11 * s, 0.55);
  } else {
    gravestone(x, y, 17 * s, 0.9);
    if (status === 'later') {
      redDot(x + 8 * s, y - 11 * s, s);
    }
    if (status === 'memorial') {
      candle(x + 12 * s, y + 6 * s, s);
    }
    if (status === 'entrust') {
      glow(x, y, 18 * s, COL.gold, 0.3);
      goldOutline(x, y, 17 * s);
    }
  }
  return status;
}

function drawMe(x, y, look, size) {
  if (look === 'alive') {
    let pulse = 0.85 + 0.15 * sin(millis() / 1000 * 1.2);
    let c = color(state.myColour);
    glow(x, y, 46 * pulse * size / 16, c, 0.55);
    noStroke();
    fill(lerpColor(color(255), c, 0.35));
    circle(x, y, size);
  } else if (look === 'delete') {
    dashedCircle(x, y, 13, 1, 2);
  } else {
    gravestone(x, y, 21, 0.95);
    if (look === 'memorial') candle(x + 15, y + 7, 1.2);
    if (look === 'later') redDot(x + 10, y - 13, 1.1);
  }
}
