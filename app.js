const TRACKS = [
  { name: "WHOA • 160 BPM • GBMIN", era: "ERA: 17", src: "audio/whoa (mind in awe).mp3", gif: "assets/17.gif" },
  { name: "CHANGES • 140 BPM • EBMIN", era: "ERA: ?", src: "audio/changes.mp3", gif: "assets/question.gif" },
  { name: "NIGHTMARE • 128 BPM • C#MIN", era: "ERA: BVF", src: "audio/Everybody Dies In Their Nightmares.mp3", gif: "assets/bvf.gif" },
  { name: "HOPE • AMBIENT", era: "ERA: ?", src: "audio/Hope Lyrics.mp3", gif: "assets/question.gif" },
  { name: "JOCELYN FLORES • 17", era: "ERA: 17", src: "audio/Jocelyn Flores.mp3", gif: "assets/17.gif" },
  { name: "LOOK AT ME • HYPE", era: "ERA: REVENGE", src: "audio/Look At Me!.mp3", gif: "assets/revenge.gif" },
  { name: "MOONLIGHT • NIGHT", era: "ERA: ?", src: "audio/Moonlight.mp3", gif: "assets/question.gif" },
  { name: "REMEDY • RAW", era: "ERA: REVENGE", src: "audio/The remedy for a broken heart (why am I so in love).mp3", gif: "assets/revenge.gif" }
];

const CYCLE_MS = 18000;
const MAX_QUEUE = 3;
const giftQueue = [];

let idx = 0, autoCycle = true, activeReward = null, rewardEndsAt = 0, flash = 0, lastCycle = Date.now();
let audioCtx = null, analyser = null, dataArray = null, sourceConnected = false;
let fallbackAttempts = 0;
let customGifUrl = null;

const player = document.getElementById("player");
const stage = document.getElementById("stage");
const canvas = document.getElementById("radarCanvas");
const rctx = canvas.getContext("2d");
const loopSelect = document.getElementById("loopSelect");
const centerGif = document.getElementById("centerGif");
const beatFill = document.getElementById("beatFill");

centerGif.onload = () => centerGif.classList.add("ready");
centerGif.onerror = () => centerGif.classList.remove("ready");

function syncGif(track) {
  if (customGifUrl) {
    centerGif.src = customGifUrl;
    return;
  }
  if (!track.gif) {
    centerGif.classList.remove("ready");
    return;
  }
  centerGif.src = encodeURI(track.gif);
}

if (loopSelect) {
  loopSelect.innerHTML = TRACKS.map(
    (t, i) => `<option value="${i}">${String(i + 1).padStart(2, "0")}: ${t.name}</option>`
  ).join("");
}

function setupAnalyser() {
  if (sourceConnected) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  audioCtx = new Ctx();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  const src = audioCtx.createMediaElementSource(player);
  src.connect(analyser);
  analyser.connect(audioCtx.destination);
  dataArray = new Uint8Array(analyser.frequencyBinCount);
  sourceConnected = true;
}

function setTrack(i, pinned = false, keepPlaying = false) {
  idx = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
  const t = TRACKS[idx];

  document.getElementById("trackMeta").textContent = t.name;
  document.getElementById("eraChip").textContent = t.era;
  document.getElementById("layerTxt").textContent = `LAYER: ${pinned ? "PINNED" : "TRACK"}`;
  if (loopSelect) loopSelect.value = String(idx);
  syncGif(t);

  const wasPlaying = keepPlaying || !player.paused;
  player.src = t.customUrl || encodeURI(t.src);
  if (wasPlaying) {
    player.play().catch((err) => console.warn("Play gagal:", t.src, err));
  }
}

player.addEventListener("error", () => {
  const t = TRACKS[idx];
  const fileName = (t.src || "").split("/").pop();
  document.getElementById("shoutoutTxt").textContent = `Skip codec: ${fileName}`;

  if (!player.paused && fallbackAttempts < TRACKS.length) {
    fallbackAttempts++;
    lastCycle = Date.now();
    setTrack(idx + 1, false, true);
  }
});

player.addEventListener("playing", () => {
  fallbackAttempts = 0;
});

function enqueueGift(tier) {
  if (giftQueue.length >= MAX_QUEUE) return;
  const user = (document.getElementById("viewerName").value || "@viewer").trim();
  const cfg = {
    small: { label: "REVERB+", dur: 8000, reverb: "85%" },
    mid:   { label: "ERA-SHIFT", dur: 12000, reverb: "75%", trackIdx: 1 },
    big:   { label: "PIN-LOOP", dur: 20000, reverb: "90%", trackIdx: 0, pin: true }
  }[tier];
  if (!cfg) return;
  giftQueue.push({ user, ...cfg });
  renderQueue();
  if (!activeReward) nextGift();
}

function nextGift() {
  if (!giftQueue.length) {
    activeReward = null;
    stage.classList.remove("pinned");
    document.getElementById("pinBanner").classList.remove("show");
    document.getElementById("reverbTxt").textContent = "REVERB: 65%";
    document.getElementById("shoutoutTxt").textContent = "No challenges";
    lastCycle = Date.now();
    renderQueue();
    return;
  }
  activeReward = giftQueue.shift();
  rewardEndsAt = Date.now() + activeReward.dur;
  flash = 1;
  document.getElementById("reverbTxt").textContent = `REVERB: ${activeReward.reverb}`;
  document.getElementById("shoutoutTxt").textContent = `${activeReward.user} (${activeReward.label})`;
  if (typeof activeReward.trackIdx === "number") setTrack(activeReward.trackIdx, Boolean(activeReward.pin));
  stage.classList.toggle("pinned", Boolean(activeReward.pin));
  document.getElementById("pinBanner").classList.toggle("show", Boolean(activeReward.pin));
  renderQueue();
}

function renderQueue() {
  const el = document.getElementById("queueLine");
  if (!giftQueue.length) {
    el.textContent = activeReward
      ? `ACTIVE: ${activeReward.user} • ${activeReward.label}`
      : "GIFT QUEUE: kosong • Auto-revert aktif";
    return;
  }
  el.textContent = "GIFT QUEUE: " + giftQueue.map((g, i) => `[${i + 1}] ${g.user} (${g.label})`).join("  ");
}

let angle = 0;
function draw() {
  const now = Date.now();
  if (activeReward) {
    const rem = Math.max(0, Math.ceil((rewardEndsAt - now) / 1000));
    document.getElementById("loopInfo").textContent = `Loop ${String(idx + 1).padStart(2, "0")}/${String(TRACKS.length).padStart(2, "0")} • Reward ${rem}s`;
    if (activeReward.pin) document.getElementById("pinBanner").textContent = `PINNED: ${TRACKS[idx].name.split("•")[0].trim()} (${rem}s left)`;
    if (now >= rewardEndsAt) nextGift();
  } else if (autoCycle) {
    const rem = Math.max(0, Math.ceil((CYCLE_MS - (now - lastCycle)) / 1000));
    document.getElementById("loopInfo").textContent = `Loop ${String(idx + 1).padStart(2, "0")}/${String(TRACKS.length).padStart(2, "0")} • Next ${rem}s`;
    if (now - lastCycle >= CYCLE_MS) { lastCycle = now; setTrack(idx + 1); }
  } else {
    document.getElementById("loopInfo").textContent = `Track ${String(idx + 1).padStart(2, "0")}/${String(TRACKS.length).padStart(2, "0")} • Manual`;
  }

  if (analyser && dataArray) analyser.getByteFrequencyData(dataArray);
  const bassEnergy = dataArray ? dataArray[2] / 255 : 0.1;

  if (beatFill) {
    const pct = Math.min(100, Math.max(12, Math.round(14 + bassEnergy * 86)));
    beatFill.style.width = `${pct}%`;
  }

  if (centerGif.classList.contains("ready")) {
    const scale = 1 + bassEnergy * 0.1;
    centerGif.style.transform = `scale(${scale.toFixed(3)})`;
  }

  const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2;
  rctx.clearRect(0, 0, w, h);

  rctx.strokeStyle = "rgba(255,255,255,0.12)";
  rctx.lineWidth = 2;
  [110, 195, 255].forEach((r) => {
    rctx.beginPath();
    rctx.arc(cx, cy, r, 0, Math.PI * 2);
    rctx.stroke();
  });

  if (flash > 0.02) {
    rctx.strokeStyle = `rgba(56,242,210,${flash * 0.8})`;
    rctx.lineWidth = 8;
    rctx.beginPath();
    rctx.arc(cx, cy, 276 - flash * 20, 0, Math.PI * 2);
    rctx.stroke();
    flash *= 0.94;
  }

  const bars = 72;
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * Math.PI * 2;
    const bin = dataArray ? dataArray[i % dataArray.length] / 255 : 0.15;
    const amp = 14 + bin * 88;
    rctx.strokeStyle = activeReward?.pin ? "rgba(255,59,92,0.75)" : "rgba(56,242,210,0.7)";
    rctx.lineWidth = 4;
    rctx.beginPath();
    rctx.moveTo(cx + Math.cos(a) * 155, cy + Math.sin(a) * 155);
    rctx.lineTo(cx + Math.cos(a) * (155 + amp), cy + Math.sin(a) * (155 + amp));
    rctx.stroke();
  }

  angle += 0.015;
  rctx.strokeStyle = "#fff";
  rctx.lineWidth = 3;
  rctx.beginPath();
  rctx.moveTo(cx, cy);
  rctx.lineTo(cx + Math.cos(angle) * 255, cy + Math.sin(angle) * 255);
  rctx.stroke();

  requestAnimationFrame(draw);
}

document.getElementById("audioBtn").addEventListener("click", async () => {
  setupAnalyser();
  if (audioCtx.state === "suspended") await audioCtx.resume();
  fallbackAttempts = 0;
  if (player.paused) {
    await player.play().catch((err) => console.warn("Play gagal:", err));
    document.getElementById("audioBtn").textContent = "Pause Musik";
  } else {
    player.pause();
    document.getElementById("audioBtn").textContent = "Play Musik";
  }
});

document.getElementById("fileInput").addEventListener("change", (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  TRACKS[idx].customUrl = URL.createObjectURL(f);
  player.src = TRACKS[idx].customUrl;
  player.play().catch(() => {});
});

document.getElementById("gifInput").addEventListener("change", (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  customGifUrl = URL.createObjectURL(f);
  centerGif.src = customGifUrl;
});

document.getElementById("autoCycleBtn").addEventListener("click", (e) => {
  autoCycle = !autoCycle;
  lastCycle = Date.now();
  e.target.textContent = `Auto-Cycle: ${autoCycle ? "ON" : "OFF"}`;
  document.getElementById("modeTxt").textContent = autoCycle ? "AUTO-CYCLE" : "MANUAL";
});

document.getElementById("hideControlsBtn").addEventListener("click", () => document.body.classList.toggle("hide-controls"));
document.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "h" && document.activeElement.tagName !== "INPUT") {
    document.body.classList.toggle("hide-controls");
  }
});
if (loopSelect) {
  loopSelect.addEventListener("change", (e) => {
    fallbackAttempts = 0;
    lastCycle = Date.now();
    setTrack(Number(e.target.value));
  });
}
document.getElementById("giftSmall").addEventListener("click", () => enqueueGift("small"));
document.getElementById("giftMid").addEventListener("click", () => enqueueGift("mid"));
document.getElementById("giftBig").addEventListener("click", () => enqueueGift("big"));

if (typeof io === "function") {
  const socket = io();
  socket.on("tiktok-gift", (data) => {
    if (!data || !data.tier) return;
    const nameInput = document.getElementById("viewerName");
    if (nameInput && data.user) nameInput.value = data.user;
    enqueueGift(data.tier);
  });
}

setTrack(0);
draw();