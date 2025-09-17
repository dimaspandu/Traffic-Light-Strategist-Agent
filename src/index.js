import { computeGreenDuration, fuzzyDecision } from "../experiment/core/fuzzy.js";

// Get the canvas and drawing context
const canvas = document.getElementById("trafficCanvas");
const ctx = canvas.getContext("2d");

// Get input fields for each direction
const inputs = {
  north: document.getElementById("northInput"),
  east: document.getElementById("eastInput"),
  south: document.getElementById("southInput"),
  west: document.getElementById("westInput")
};

// Get DOM elements for displaying countdown and quiet status
const countdownDisplay = document.getElementById("countdownDisplay");
const quietDisplay = document.getElementById("quietDisplay");

// Define traffic directions
const directions = ["north", "east", "south", "west"];

// State variables for traffic phases
let currentPhase = ["north"];         // Current active direction(s)
let nextPhaseCandidates = ["north"];  // Next chosen direction(s)
let phaseEndTime = 0;                 // Time when current green phase will end
let lastVehicleUpdate = 0;            // Last time vehicles were reduced
let lastArrivalUpdate = 0;            // Last time vehicles arrived

// Gap detection (used to skip long green if no vehicles remain)
let emptyPhaseTimer = 0;
const EMPTY_PHASE_THRESHOLD = 2000;   // How long (ms) before declaring "quiet"

// Yellow transition state
let yellowPhase = false;              // Whether currently in yellow transition
let yellowStartTime = 0;              // Timestamp when yellow started
const YELLOW_DURATION = 2000;         // Duration of yellow phase in ms
const quietPopovers = {};             // Tracks which directions were "quiet"

// ====== Initialize random vehicles at start ======
for (const dir of directions) {
  inputs[dir].value = Math.floor(Math.random() * 15) + 5;
}

// ====== Draw Traffic Lights ======
// This function draws all four traffic lights with their colors
function drawLights(activeDirs, yellow = false) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fixed positions for lights on the canvas
  const positions = {
    north: { x: 275, y: 20 },
    east: { x: 500, y: 175 },
    south: { x: 275, y: 350 },
    west: { x: 50, y: 175 }
  };

  for (const dir of directions) {
    const pos = positions[dir];
    ctx.fillStyle = "#222";
    ctx.fillRect(pos.x, pos.y, 50, 140); // Traffic light box

    // Draw 3 lights: red, yellow, green
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(pos.x + 25, pos.y + 30 + i * 40, 15, 0, Math.PI * 2);

      if (yellow && (currentPhase.includes(dir) || nextPhaseCandidates.includes(dir))) {
        // During yellow, highlight the middle light
        ctx.fillStyle = (i === 1 ? "yellow" : "#555");
      } else if (!yellow && currentPhase.includes(dir)) {
        // Current active phase shows green
        ctx.fillStyle = (i === 2 ? "green" : "#555");
      } else {
        // All others remain red
        ctx.fillStyle = "red";
      }

      ctx.fill();
      ctx.closePath();
    }

    // Draw vehicle count below each light
    ctx.fillStyle = "#000";
    ctx.font = "16px Arial";
    ctx.fillText(inputs[dir].value, pos.x + 15, pos.y + 140);
  }

  // Reset quiet indicators after yellow ends
  if (!yellow) {
    for (const dir of directions) quietPopovers[dir] = false;
  }
}

// ====== Decide Next Phase ======
// Uses fuzzy logic to decide which direction should be green next
function computeNextPhase() {
  const queueValues = {};
  for (const dir of directions) {
    queueValues[dir] = {
      vehicle: parseInt(inputs[dir].value, 10), // Current vehicles in queue
      arrival: Math.random() * 10               // Randomized arrival rate
    };
  }
  const chosen = fuzzyDecision(queueValues);
  nextPhaseCandidates = [chosen[0]]; // Pick first choice only
}

// ====== Trigger Yellow Transition ======
// Called before switching phases, activates yellow light
function triggerYellow() {
  yellowPhase = true;
  yellowStartTime = performance.now();

  // Mark directions that are being left as "quiet"
  for (const dir of currentPhase) {
    if (!nextPhaseCandidates.includes(dir)) {
      quietPopovers[dir] = true;
    }
  }
}

// ====== Switch to New Green Phase ======
// Applies fuzzy-based green duration for the chosen direction
function switchPhase() {
  currentPhase = [...nextPhaseCandidates];
  let vehicleCount = parseInt(inputs[currentPhase[0]].value, 10);

  // Duration based on fuzzy function and adjusted by queue length
  let duration = computeGreenDuration(vehicleCount);
  if (vehicleCount > 20) duration = Math.max(duration, vehicleCount * 0.9);

  phaseEndTime = performance.now() + duration * 1000;
  lastVehicleUpdate = performance.now();
  emptyPhaseTimer = 0;
}

// ====== Reduce Vehicles During Green ======
// Decreases vehicle count for current green phase at fixed intervals
function reduceVehicleCount(now) {
  const interval = 500; // Every 0.5 seconds
  if (now - lastVehicleUpdate >= interval) {
    const input = inputs[currentPhase[0]];
    let val = parseInt(input.value, 10);
    let allEmpty = val <= 0;

    // If there are vehicles, reduce one per interval
    if (val > 0) {
      input.value = val - 1;
      allEmpty = false;
    }

    // If queue is empty for too long, trigger phase change
    if (allEmpty) {
      if (emptyPhaseTimer === 0) emptyPhaseTimer = now;
      else if (now - emptyPhaseTimer >= EMPTY_PHASE_THRESHOLD) {
        computeNextPhase();
        triggerYellow();
        emptyPhaseTimer = 0;
      }
    } else {
      emptyPhaseTimer = 0;
    }

    lastVehicleUpdate = now;
  }
}

// ====== Vehicle Arrivals ======
// Randomly increases vehicle queues to simulate arrivals
function updateArrivals(now) {
  const interval = 1000; // Every 1 second
  if (now - lastArrivalUpdate >= interval) {
    for (const dir of directions) {
      if (Math.random() < 0.5) { // 50% chance of arrival
        const input = inputs[dir];
        let val = parseInt(input.value, 10);

        // If current direction is green, arrival chance is reduced
        if (currentPhase[0] === dir && Math.random() < 0.3) val += 1;
        else if (!currentPhase.includes(dir)) val += 1;

        input.value = val;
      }
    }
    lastArrivalUpdate = now;
  }
}

// ====== Update Countdown & Quiet Display ======
function updateCountdown(now) {
  const remaining = Math.max(0, Math.ceil((phaseEndTime - now) / 1000));

  // Show yellow or remaining green time
  countdownDisplay.textContent = yellowPhase
    ? `Yellow Light!`
    : `Green Light Remaining: ${remaining} s`;

  // Show which directions became "quiet"
  const quietDirs = Object.keys(quietPopovers).filter(dir => quietPopovers[dir]);
  quietDisplay.textContent = quietDirs.length > 0
    ? `Quiet: ${quietDirs.join(", ")}`
    : "Quiet: None";

  // Add CSS class for active quiet state
  if (quietDirs.length) {
    quietDisplay.setAttribute("class", "quiet-status quiet-status--active");
  } else {
    quietDisplay.setAttribute("class", "quiet-status");
  }
}

// ====== Main Simulation Loop ======
function loop() {
  const now = performance.now();

  // Handle yellow transitions
  if (yellowPhase) {
    if (now - yellowStartTime >= YELLOW_DURATION) {
      yellowPhase = false;
      switchPhase();
    }
  } 
  // If green phase expired, prepare for transition
  else if (now >= phaseEndTime) {
    computeNextPhase();
    triggerYellow();
  }

  // Update visuals and logic
  drawLights(currentPhase, yellowPhase);
  reduceVehicleCount(now);
  updateArrivals(now);
  updateCountdown(now);

  requestAnimationFrame(loop); // Keep loop running
}

// ====== Input Events ======
// When user manually changes queue, adjust phase if needed
for (const dir of directions) {
  inputs[dir].addEventListener("input", () => {
    const maxDir = directions.reduce((a, b) =>
      parseInt(inputs[a].value, 10) > parseInt(inputs[b].value, 10) ? a : b
    , directions[0]);

    // If the largest queue is not current, prepare to switch
    if (!currentPhase.includes(maxDir)) {
      computeNextPhase();
      triggerYellow();
    }
  });
}

// ====== Initialize Simulation ======
computeNextPhase();
triggerYellow();
loop();
