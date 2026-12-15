const PLAYLIST_URL = "./playlist.json";

const stage = document.getElementById("stage");

let slides = [];
let idx = -1;
let intervalSeconds = 15;
let timer = null;

// Re-read the playlist at the start of every loop, so slides added or
// removed on GitHub show up without restarting the TV. If the fetch fails,
// keep playing the list we already have.
async function loadPlaylist() {
  try {
    const res = await fetch(PLAYLIST_URL + "?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("playlist.json " + res.status);
    const data = await res.json();
    if (Array.isArray(data.slides) && data.slides.length) slides = data.slides;
    intervalSeconds = Number(data.intervalSeconds || 15);
  } catch (e) {
    console.warn("Keeping current playlist:", e);
  }
}

// Load the image before swapping it in. One retry with a fresh URL; if it
// still fails, keep the previous slide on screen and move on.
function loadImage(src, bust) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = bust ? src + "?r=" + Date.now() : src;
  });
}

async function show(src) {
  let img;
  try {
    img = await loadImage(src, false);
  } catch (e) {
    try {
      img = await loadImage(src, true);
    } catch (e2) {
      console.warn("Image failed to load, skipped:", src);
      return false;
    }
  }
  stage.innerHTML = "";
  stage.appendChild(img);
  return true;
}

async function next() {
  clearTimeout(timer);
  if (idx + 1 >= slides.length) {
    await loadPlaylist();
    idx = -1;
  }
  let shown = false;
  for (let tries = 0; tries < slides.length && !shown; tries++) {
    idx = (idx + 1) % slides.length;
    shown = await show(slides[idx]);
  }
  timer = setTimeout(next, intervalSeconds * 1000);
}

next();
