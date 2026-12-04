(() => {
  "use strict";

  const WIDTH = 960;
  const HEIGHT = 540;
  const WINNING_SCORE = 7;
  const PADDLE_WIDTH = 13;
  const PADDLE_HEIGHT = 96;
  const BALL_RADIUS = 9;
  const PLAYER_SPEED = 520;
  const INITIAL_BALL_SPEED = 430;
  const MAX_BALL_SPEED = 760;
  const SERVE_DELAY = 0.9;

  const canvas = document.querySelector("#game-canvas");
  const context = canvas.getContext("2d");
  const playerScoreElement = document.querySelector("#player-score");
  const cpuScoreElement = document.querySelector("#cpu-score");
  const statusElement = document.querySelector("#game-status");
  const startButton = document.querySelector("#start-button");
  const pauseButton = document.querySelector("#pause-button");
  const resetButton = document.querySelector("#reset-button");
  const overlay = document.querySelector("#game-overlay");
  const overlayTitle = document.querySelector("#overlay-title");
  const overlayMessage = document.querySelector("#overlay-message");
  const overlayButton = document.querySelector("#overlay-button");

  if (!canvas || !context) {
    throw new Error("The game canvas could not be initialized.");
  }

  const game = {
    state: "ready",
    playerScore: 0,
    cpuScore: 0,
    playerY: (HEIGHT - PADDLE_HEIGHT) / 2,
    cpuY: (HEIGHT - PADDLE_HEIGHT) / 2,
    ballX: WIDTH / 2,
    ballY: HEIGHT / 2,
    ballVX: 0,
    ballVY: 0,
    serveTimer: 0,
    nextServeDirection: 1,
    pointerY: null,
    keys: new Set(),
    lastFrame: 0,
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function resizeCanvas() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * pixelRatio;
    canvas.height = HEIGHT * pixelRatio;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw();
  }

  function setOverlay(title, message, buttonLabel, visible = true) {
    overlayTitle.textContent = title;
    overlayMessage.textContent = message;
    overlayButton.textContent = buttonLabel;
    overlay.hidden = !visible;
  }

  function updateScoreboard() {
    playerScoreElement.textContent = String(game.playerScore).padStart(2, "0");
    cpuScoreElement.textContent = String(game.cpuScore).padStart(2, "0");
    const statusLabels = {
      ready: "FIRST TO 7",
      playing: "LIVE MATCH",
      paused: "PAUSED",
      over: "MATCH OVER",
    };
    statusElement.textContent = statusLabels[game.state];
    pauseButton.disabled = game.state === "ready" || game.state === "over";
    pauseButton.textContent = game.state === "paused" ? "Resume" : "Pause";
    startButton.textContent = game.state === "playing" ? "Match live" : "New match";
    startButton.disabled = game.state === "playing";
  }

  function prepareServe(direction) {
    game.ballX = WIDTH / 2;
    game.ballY = HEIGHT / 2;
    game.ballVX = 0;
    game.ballVY = 0;
    game.serveTimer = SERVE_DELAY;
    game.nextServeDirection = direction;
  }

  function launchServe() {
    const angle = (Math.random() * 0.7 - 0.35);
    game.ballVX = Math.cos(angle) * INITIAL_BALL_SPEED * game.nextServeDirection;
    game.ballVY = Math.sin(angle) * INITIAL_BALL_SPEED;
  }

  function startMatch() {
    game.playerScore = 0;
    game.cpuScore = 0;
    game.playerY = (HEIGHT - PADDLE_HEIGHT) / 2;
    game.cpuY = (HEIGHT - PADDLE_HEIGHT) / 2;
    game.state = "playing";
    prepareServe(Math.random() < 0.5 ? -1 : 1);
    setOverlay("", "", "", false);
    updateScoreboard();
    draw();
  }

  function togglePause() {
    if (game.state === "playing") {
      game.state = "paused";
      setOverlay("Take a breather", "Your rally is paused. Jump back in when you're ready.", "Resume match");
    } else if (game.state === "paused") {
      game.state = "playing";
      setOverlay("", "", "", false);
    } else {
      return;
    }

    updateScoreboard();
    draw();
  }

  function awardPoint(scorer) {
    if (scorer === "player") {
      game.playerScore += 1;
    } else {
      game.cpuScore += 1;
    }

    if (game.playerScore >= WINNING_SCORE || game.cpuScore >= WINNING_SCORE) {
      game.state = "over";
      const playerWon = game.playerScore > game.cpuScore;
      setOverlay(
        playerWon ? "You win!" : "CPU takes it",
        playerWon ? "A brilliant rally. Fancy another match?" : "Good game. The rematch is yours.",
        "Play again",
      );
    } else {
      prepareServe(scorer === "player" ? -1 : 1);
    }

    updateScoreboard();
  }

  function movePlayer(deltaSeconds) {
    const direction = Number(game.keys.has("ArrowDown") || game.keys.has("s"))
      - Number(game.keys.has("ArrowUp") || game.keys.has("w"));

    if (game.pointerY !== null) {
      game.playerY = game.pointerY - PADDLE_HEIGHT / 2;
    } else {
      game.playerY += direction * PLAYER_SPEED * deltaSeconds;
    }

    game.playerY = clamp(game.playerY, 18, HEIGHT - PADDLE_HEIGHT - 18);
  }

  function moveCpu(deltaSeconds) {
    // Let the CPU react with a small delay so its movement stays beatable.
    const target = game.ballVX > 0 ? game.ballY - PADDLE_HEIGHT / 2 : HEIGHT / 2 - PADDLE_HEIGHT / 2;
    const difficulty = 0.78;
    const maxStep = 390 * difficulty * deltaSeconds;
    game.cpuY += clamp(target - game.cpuY, -maxStep, maxStep);
    game.cpuY = clamp(game.cpuY, 18, HEIGHT - PADDLE_HEIGHT - 18);
  }

  function bounceFromPaddle(paddleY, direction) {
    const paddleCenter = paddleY + PADDLE_HEIGHT / 2;
    const hitPosition = clamp((game.ballY - paddleCenter) / (PADDLE_HEIGHT / 2), -1, 1);
    const speed = Math.min(Math.hypot(game.ballVX, game.ballVY) * 1.075, MAX_BALL_SPEED);
    const angle = hitPosition * (Math.PI / 3);

    game.ballVX = Math.cos(angle) * speed * direction;
    game.ballVY = Math.sin(angle) * speed;
  }

  function updateBall(deltaSeconds) {
    if (game.serveTimer > 0) {
      game.serveTimer -= deltaSeconds;
      if (game.serveTimer <= 0) launchServe();
      return;
    }

    game.ballX += game.ballVX * deltaSeconds;
    game.ballY += game.ballVY * deltaSeconds;

    if (game.ballY - BALL_RADIUS <= 14 || game.ballY + BALL_RADIUS >= HEIGHT - 14) {
      game.ballY = clamp(game.ballY, 14 + BALL_RADIUS, HEIGHT - 14 - BALL_RADIUS);
      game.ballVY *= -1;
    }

    const playerX = 46;
    const cpuX = WIDTH - 46 - PADDLE_WIDTH;
    const overlapsPaddle = (paddleY) =>
      game.ballY + BALL_RADIUS >= paddleY && game.ballY - BALL_RADIUS <= paddleY + PADDLE_HEIGHT;

    if (
      game.ballVX < 0 &&
      game.ballX - BALL_RADIUS <= playerX + PADDLE_WIDTH &&
      game.ballX + BALL_RADIUS >= playerX &&
      overlapsPaddle(game.playerY)
    ) {
      game.ballX = playerX + PADDLE_WIDTH + BALL_RADIUS;
      bounceFromPaddle(game.playerY, 1);
    } else if (
      game.ballVX > 0 &&
      game.ballX + BALL_RADIUS >= cpuX &&
      game.ballX - BALL_RADIUS <= cpuX + PADDLE_WIDTH &&
      overlapsPaddle(game.cpuY)
    ) {
      game.ballX = cpuX - BALL_RADIUS;
      bounceFromPaddle(game.cpuY, -1);
    }

    if (game.ballX < -BALL_RADIUS) awardPoint("cpu");
    if (game.ballX > WIDTH + BALL_RADIUS) awardPoint("player");
  }

  function roundedRect(x, y, width, height, radius) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
  }

  function draw() {
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = "#0b1518";
    context.fillRect(0, 0, WIDTH, HEIGHT);

    const glow = context.createRadialGradient(WIDTH / 2, HEIGHT / 2, 20, WIDTH / 2, HEIGHT / 2, 470);
    glow.addColorStop(0, "rgba(35, 91, 77, 0.18)");
    glow.addColorStop(1, "rgba(11, 21, 24, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, WIDTH, HEIGHT);

    context.strokeStyle = "rgba(214, 235, 225, 0.15)";
    context.lineWidth = 2;
    context.setLineDash([8, 12]);
    context.beginPath();
    context.moveTo(WIDTH / 2, 20);
    context.lineTo(WIDTH / 2, HEIGHT - 20);
    context.stroke();
    context.setLineDash([]);

    context.strokeStyle = "rgba(214, 235, 225, 0.1)";
    context.beginPath();
    context.arc(WIDTH / 2, HEIGHT / 2, 84, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = "#d9f36a";
    roundedRect(46, game.playerY, PADDLE_WIDTH, PADDLE_HEIGHT, 7);
    context.fillStyle = "#6bd9c1";
    roundedRect(WIDTH - 46 - PADDLE_WIDTH, game.cpuY, PADDLE_WIDTH, PADDLE_HEIGHT, 7);

    context.shadowColor = "rgba(217, 243, 106, 0.8)";
    context.shadowBlur = 18;
    context.fillStyle = "#f4f7e9";
    context.beginPath();
    context.arc(game.ballX, game.ballY, BALL_RADIUS, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;

    if (game.state === "playing" && game.serveTimer > 0) {
      context.fillStyle = "rgba(242, 245, 230, 0.65)";
      context.font = "600 12px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText("GET READY", WIDTH / 2, HEIGHT / 2 + 122);
    }
  }

  function frame(timestamp) {
    const deltaSeconds = game.lastFrame ? Math.min((timestamp - game.lastFrame) / 1000, 0.04) : 0;
    game.lastFrame = timestamp;

    if (game.state === "playing") {
      movePlayer(deltaSeconds);
      moveCpu(deltaSeconds);
      updateBall(deltaSeconds);
      draw();
    }

    requestAnimationFrame(frame);
  }

  function handleKeyDown(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowUp", "ArrowDown", " "].includes(key)) event.preventDefault();

    if (["ArrowUp", "ArrowDown", "w", "s"].includes(key)) {
      game.pointerY = null;
      game.keys.add(key);
    }
    if ((key === " " || key === "Enter") && game.state !== "playing") {
      if (game.state === "ready" || game.state === "over") startMatch();
      else togglePause();
    } else if (key === "p" || key === "Escape") {
      togglePause();
    }
  }

  function handleKeyUp(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    game.keys.delete(key);
  }

  canvas.addEventListener("pointermove", (event) => {
    const bounds = canvas.getBoundingClientRect();
    game.pointerY = ((event.clientY - bounds.top) / bounds.height) * HEIGHT;
  });
  canvas.addEventListener("pointerleave", () => {
    game.pointerY = null;
  });
  document.addEventListener("keydown", handleKeyDown);
  document.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", () => {
    game.keys.clear();
    game.pointerY = null;
    if (game.state === "playing") togglePause();
  });
  window.addEventListener("resize", resizeCanvas);
  startButton.addEventListener("click", startMatch);
  resetButton.addEventListener("click", startMatch);
  pauseButton.addEventListener("click", togglePause);
  overlayButton.addEventListener("click", () => {
    if (game.state === "paused") togglePause();
    else startMatch();
  });

  resizeCanvas();
  updateScoreboard();
  setOverlay("Ready to rally?", "First player to 7 points wins the match.", "Let's play");
  requestAnimationFrame(frame);
})();
