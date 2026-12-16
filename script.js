"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const statusText = document.getElementById("status");
const W = canvas.width;
const H = canvas.height;
const GROUND = 36;
const PIPE_WIDTH = 78;
const PIPE_GAP = 210;
const PIPE_SPEED = 145;
const GRAVITY = 590;
const FLAP_VELOCITY = -235;
const PIPE_INTERVAL = 2.4;
let bird, pipes, spawnTimer, sceneryOffset;
let state = "ready";
let frameId = null;
let lastTime = 0;

function reset() {
  bird = { x: 240, y: H * 0.45, vy: 0, radius: 17 };
  pipes = [];
  spawnTimer = 1.8;
  sceneryOffset = 0;
}

function startGame() {
  reset();
  state = "playing";
  statusText.textContent = "FLYING";
  overlay.classList.add("hidden");
  lastTime = performance.now();
  if (frameId === null) frameId = requestAnimationFrame(loop);
}

function gameOver() {
  state = "over";
  statusText.textContent = "GAME OVER";
  overlayTitle.textContent = "FLIGHT ENDED";
  overlayText.textContent = "You touched a pipe or the edge of the sky. Ready to fly again?";
  startButton.textContent = "PLAY AGAIN →";
  overlay.classList.remove("hidden");
}

function flap() {
  if (state !== "playing") return;
  bird.vy = FLAP_VELOCITY;
}

function spawnPipe() {
  const margin = 78;
  const minCenter = margin + PIPE_GAP / 2;
  const maxCenter = H - GROUND - margin - PIPE_GAP / 2;
  const center = minCenter + Math.random() * (maxCenter - minCenter);
  pipes.push({ x: W + 15, center });
}

function circleHitsRect(cx, cy, radius, x, y, width, height) {
  const closestX = Math.max(x, Math.min(cx, x + width));
  const closestY = Math.max(y, Math.min(cy, y + height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

function update(dt) {
  sceneryOffset = (sceneryOffset + 28 * dt) % W;
  bird.vy = Math.min(360, bird.vy + GRAVITY * dt);
  bird.y += bird.vy * dt;
  if (bird.y - bird.radius <= 0 || bird.y + bird.radius >= H - GROUND) {
    gameOver();
    return;
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnPipe();
    spawnTimer += PIPE_INTERVAL;
  }
  for (let i = pipes.length - 1; i >= 0; i--) {
    const pipe = pipes[i];
    pipe.x -= PIPE_SPEED * dt;
    const topHeight = pipe.center - PIPE_GAP / 2;
    const bottomY = pipe.center + PIPE_GAP / 2;
    if (circleHitsRect(bird.x, bird.y, bird.radius, pipe.x, 0, PIPE_WIDTH, topHeight) ||
        circleHitsRect(bird.x, bird.y, bird.radius, pipe.x, bottomY, PIPE_WIDTH, H - GROUND - bottomY)) {
      gameOver();
      return;
    }
    if (pipe.x + PIPE_WIDTH < 0) pipes.splice(i, 1);
  }
}

function drawCloud(x, y, scale) {
  ctx.fillStyle = "#ffffff88";
  ctx.beginPath();
  ctx.ellipse(x, y, 52 * scale, 17 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 20 * scale, y - 12 * scale, 24 * scale, 19 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 14 * scale, y - 15 * scale, 30 * scale, 23 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPipe(x, y, height, isTop) {
  if (height <= 0) return;
  ctx.fillStyle = "#2b9f87";
  ctx.fillRect(x, y, PIPE_WIDTH, height);
  ctx.fillStyle = "#5fe0ad";
  ctx.fillRect(x + 9, y, 13, height);
  ctx.fillStyle = "#177665";
  ctx.fillRect(x + PIPE_WIDTH - 12, y, 12, height);
  const lipY = isTop ? y + height - 19 : y;
  ctx.fillStyle = "#38ba94";
  ctx.fillRect(x - 6, lipY, PIPE_WIDTH + 12, 19);
  ctx.fillStyle = "#8ff5ca";
  ctx.fillRect(x - 6, lipY, PIPE_WIDTH + 12, 4);
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(Math.max(-0.35, Math.min(0.65, bird.vy / 550)));
  ctx.fillStyle = "#ffcf62";
  ctx.beginPath(); ctx.arc(0, 0, bird.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2a54c";
  ctx.beginPath(); ctx.ellipse(-5, 5, 10, 6, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(7, -7, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#26334a";
  ctx.beginPath(); ctx.arc(9, -7, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ff865d";
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(27, 4); ctx.lineTo(14, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function draw() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#68bde5");
  sky.addColorStop(1, "#b8eef3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  drawCloud(((120 - sceneryOffset * 0.7 + W) % (W + 180)) - 90, 95, 1.1);
  drawCloud(((580 - sceneryOffset * 0.7 + W) % (W + 180)) - 90, 180, 0.8);
  drawCloud(((880 - sceneryOffset * 0.7 + W) % (W + 180)) - 90, 75, 0.65);
  for (const pipe of pipes) {
    const topHeight = pipe.center - PIPE_GAP / 2;
    const bottomY = pipe.center + PIPE_GAP / 2;
    drawPipe(pipe.x, 0, topHeight, true);
    drawPipe(pipe.x, bottomY, H - GROUND - bottomY, false);
  }
  ctx.fillStyle = "#63bf85";
  ctx.fillRect(0, H - GROUND, W, GROUND);
  ctx.fillStyle = "#3c996b";
  ctx.fillRect(0, H - GROUND, W, 6);
  for (let x = -40 + (sceneryOffset * 2) % 40; x < W; x += 40) {
    ctx.fillStyle = "#8bdf9c";
    ctx.fillRect(x, H - GROUND + 12, 20, 5);
  }
  drawBird();
}

function loop(now) {
  frameId = null;
  const dt = Math.min((now - lastTime) / 1000, 0.04);
  lastTime = now;
  if (state === "playing") update(dt);
  draw();
  if (state === "playing") frameId = requestAnimationFrame(loop);
}

window.addEventListener("keydown", event => {
  if (state === "playing" && [" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(event.key.toLowerCase())) event.preventDefault();
  if (event.code === "Space" && !event.repeat) flap();
});
canvas.addEventListener("pointerdown", flap);
startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
reset();
draw();
