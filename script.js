// Variables to control game state
let gameRunning = false;
let dropMaker;
let countdownTimer;
let collisionChecker;
let timeLeft = 30;
let score = 0;
let congratsTimeout;
let selectedDifficulty = null;
let winThreshold = 20;

const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const gameContainer = document.getElementById("game-container");
const bucket = document.getElementById("bucket");
const congratsMessage = document.getElementById("congrats-message");
const congratsClearBtn = document.getElementById("congrats-clear-btn");
let bucketDragging = false;
let dragOffsetX = 0;

// Start button
document.getElementById("start-btn").addEventListener("click", startGame);
congratsClearBtn.addEventListener("click", hideCongrats);

// Difficulty button handlers
document.querySelectorAll(".difficulty-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    // Remove selected class from all buttons
    document.querySelectorAll(".difficulty-btn").forEach((b) => {
      b.classList.remove("selected");
    });
    // Add selected class to clicked button
    e.target.classList.add("selected");
    selectedDifficulty = e.target.dataset.difficulty;
    
    // Set win threshold based on difficulty
    switch (selectedDifficulty) {
      case "easy":
        winThreshold = 25;
        break;
      case "medium":
        winThreshold = 20;
        break;
      case "hard":
        winThreshold = 15;
        break;
    }
  });
});

// Bucket drag handlers
bucket.addEventListener("pointerdown", (e) => {
  if (!gameRunning) return;
  bucketDragging = true;
  dragOffsetX = e.clientX - bucket.getBoundingClientRect().left;
  bucket.classList.add("dragging");
  bucket.setPointerCapture(e.pointerId);
});

bucket.addEventListener("pointermove", (e) => {
  if (!bucketDragging) return;
  const rect = gameContainer.getBoundingClientRect();
  const bucketRect = bucket.getBoundingClientRect();
  const bucketWidth = bucketRect.width;
  const x = e.clientX - dragOffsetX - rect.left;

  // Allow the bucket to extend half its width past either side of the container
  const minX = -bucketWidth / 2;
  const maxX = rect.width - bucketWidth / 2;
  bucket.style.left = `${Math.max(minX, Math.min(maxX, x))}px`;
  bucket.style.transform = "none";
});

bucket.addEventListener("pointerup", (e) => {
  bucketDragging = false;
  bucket.classList.remove("dragging");
  bucket.releasePointerCapture(e.pointerId);
});

bucket.addEventListener("pointerleave", () => {
  if (bucketDragging) bucketDragging = false;
});

function startGame() {
  if (gameRunning) return;
  if (!selectedDifficulty) {
    alert("Please select a difficulty level first!");
    return;
  }
  gameRunning = true;

  timeLeft = 30;
  score = 0;
  scoreEl.textContent = score;
  timeEl.textContent = timeLeft;
  clearDrops();
  hideCongrats();

  // position bucket center (so it can extend past edges)
  const bucketWidth = bucket.offsetWidth;
  bucket.style.left = `${(gameContainer.offsetWidth - bucketWidth) / 2}px`;
  bucket.style.bottom = "-40px";
  bucket.style.transform = "none";

  dropMaker = setInterval(createDrop, 800);
  countdownTimer = setInterval(() => {
    timeLeft -= 1;
    timeEl.textContent = timeLeft;
    if (timeLeft <= 0) endGame();
  }, 1000);

  collisionChecker = setInterval(checkCollisions, 30);
  document.getElementById("start-btn").textContent = "Game Running";
}

function endGame() {
  gameRunning = false;
  clearInterval(dropMaker);
  clearInterval(countdownTimer);
  clearInterval(collisionChecker);
  dropMaker = null;
  countdownTimer = null;
  collisionChecker = null;
  clearDrops();
  timeLeft = 0;
  timeEl.textContent = timeLeft;
  document.getElementById("start-btn").textContent = "Start Game";

  if (score >= winThreshold) {
    showCongrats();
  } else {
    showTryAgain();
  }
}

function showCongrats() {
  const message = `Congratulations! You scored ${score} points and won on ${selectedDifficulty.charAt(0).toUpperCase() + selectedDifficulty.slice(1)} mode!`;
  document.getElementById("congrats-text").textContent = message;
  congratsMessage.classList.remove("hidden");
  congratsMessage.classList.remove("try-again");
  clearTimeout(congratsTimeout);
  congratsTimeout = setTimeout(hideCongrats, 5000);
}

function showTryAgain() {
  const message = `You scored ${score} points. Better luck next time! You needed ${winThreshold} points to win on ${selectedDifficulty.charAt(0).toUpperCase() + selectedDifficulty.slice(1)} mode.`;
  document.getElementById("congrats-text").textContent = message;
  congratsMessage.classList.remove("hidden");
  congratsMessage.classList.add("try-again");
  clearTimeout(congratsTimeout);
  congratsTimeout = setTimeout(hideCongrats, 5000);
}

function hideCongrats() {
  congratsMessage.classList.add("hidden");
  clearTimeout(congratsTimeout);
}

function clearDrops() {
  const drops = gameContainer.querySelectorAll(".water-drop");
  drops.forEach((drop) => drop.remove());
}

function createDrop() {
  if (!gameRunning) return;

  const drop = document.createElement("div");
  drop.className = "water-drop";

  const size = 30 + Math.random() * 20;
  drop.style.width = `${size}px`;
  drop.style.height = `${size}px`;

  const xPosition = Math.random() * (gameContainer.offsetWidth - size);
  drop.style.left = `${xPosition}px`;
  drop.style.top = `0px`;

  // As time goes down, drop fall gets faster (shorter duration)
  const elapsed = 30 - timeLeft;
  let minDuration = 1.2;
  let maxDuration = 4;
  
  // Adjust base speeds based on difficulty
  if (selectedDifficulty === "easy") {
    minDuration = 1.8;
    maxDuration = 5;
  } else if (selectedDifficulty === "medium") {
    minDuration = 1.2;
    maxDuration = 4;
  } else if (selectedDifficulty === "hard") {
    minDuration = 0.8;
    maxDuration = 2.5;
  }
  
  const duration = Math.max(minDuration, maxDuration - (elapsed / 30) * 2.5);
  drop.style.animationDuration = `${duration}s`;

  // 20% chance to spawn a brown bad drop that penalizes score
  if (Math.random() < 0.2) {
    drop.classList.add("bad-drop");
    drop.dataset.isBad = "true";
  }

  gameContainer.appendChild(drop);

  drop.addEventListener("animationend", () => {
    if (gameContainer.contains(drop)) drop.remove();
  });
}

function checkCollisions() {
  if (!gameRunning) return;

  const bucketRect = bucket.getBoundingClientRect();
  const drops = Array.from(gameContainer.querySelectorAll(".water-drop"));

  drops.forEach((drop) => {
    const dropRect = drop.getBoundingClientRect();
    const overlapX = dropRect.left < bucketRect.right && dropRect.right > bucketRect.left;
    const overlapY = dropRect.bottom > bucketRect.top + bucketRect.height * 0.05;

    if (overlapX && overlapY) {
      if (drop.dataset.isBad === "true") {
        score = Math.max(0, score - 1);
      } else {
        score += 1;
      }
      scoreEl.textContent = score;
      if (drop.parentElement) drop.remove();
    }
  });
}
