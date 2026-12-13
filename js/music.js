let MUSIC_VOLUME = 0.35;
let FILM_VOLUME = 0.22;
let bgm = $('bgm');
let fadeTimer = null;

let MUSIC_END = 300;
bgm.ontimeupdate = function () {
  if (bgm.currentTime > MUSIC_END) bgm.currentTime = 0;
};

function fadeMusic(to, ms) {
  clearInterval(fadeTimer);
  let from = bgm.volume;
  let begin = Date.now();
  fadeTimer = setInterval(function () {
    let k = min(1, (Date.now() - begin) / ms);
    bgm.volume = from + (to - from) * k;
    if (k >= 1) clearInterval(fadeTimer);
  }, 50);
}

function startMusic() {
  if (bgm.paused) {
    bgm.volume = 0;
    bgm.play();
  }
  fadeMusic(MUSIC_VOLUME, 4000);
}

$('sound').onclick = function () {
  bgm.muted = !bgm.muted;
  $('sound').classList.toggle('off', bgm.muted);
};
