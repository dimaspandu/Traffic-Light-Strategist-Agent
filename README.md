# Intelligent Traffic Simulation with Fuzzy Logic

This project is part of my research on **The Art of Systematic Traffic Light System Design**.  
It serves as both a simulation prototype and a supporting material for my research paper.  
Draft paper: [papers/draft.pdf](papers/Draft-The_Art_of_Systematic_Traffic_Light_System_Design.pdf)

The project is a browser-based prototype demonstrating fuzzy logic inference for adaptive traffic light control at a road intersection.  
The simulation runs entirely in the browser using HTML, CSS, and JavaScript (ES Modules), with no heavy external libraries.

## Purpose

The goal of this project is to showcase:

* Fuzzy logic implementation from scratch.
* Decision making for adaptive traffic light duration based on real-time vehicle congestion.
* Support for academic research in traffic management systems.

## Features

* Vehicle simulation at a simple 4-way intersection.
* Traffic lights controlled by fuzzy logic based on vehicle counts.
* Dynamic adjustment of green light duration depending on traffic congestion.
* Control panel for live input of vehicle numbers at each direction (north, east, south, west).
* Countdown display for current green light duration.
* Vehicle reduction simulation when green light is active.

## Fuzzy Logic System

Traffic congestion levels are expressed in linguistic terms:

* Very Low
* Low
* Medium
* High
* Very High

### 1. Input Variable: Vehicle Count

* Crisp value: number of vehicles waiting at the intersection.
* Fuzzy sets: `very_low`, `low`, `medium`, `high`, `very_high`.
* Membership functions: trapezoid and triangular functions.

Example membership functions for vehicle count:

* Very Low: trapezoid(-10, 0, 5, 10)
* Low: triangular(8, 15, 25)
* Medium: triangular(20, 40, 60)
* High: triangular(50, 70, 85)
* Very High: trapezoid(80, 90, 100, 120)

### 2. Output Variable: Green Light Duration

* Crisp value: duration of green light in seconds.

* Fuzzy sets: `very_short`, `short`, `medium`, `long`, `very_long`.

* Membership functions:

* Very Short: trapezoid(0, 0, 4, 6)
* Short: triangular(5, 10, 15)
* Medium: triangular(12, 18, 24)
* Long: triangular(20, 25, 30)
* Very Long: trapezoid(28, 30, 35, 40)

### 3. Fuzzy Rules

| Congestion Level | Green Light Duration |
| ---------------- | -------------------- |
| Very Low         | Very Short           |
| Low              | Short                |
| Medium           | Medium               |
| High             | Long                 |
| Very High        | Very Long            |

### 4. Defuzzification

We use the **centroid method** to convert fuzzy output to a crisp green duration:

```
output = ∑(μ(x) * x) / ∑(μ(x))
```

This produces a dynamic green light duration based on current vehicle count.

## Architecture

```
/src
 ├─ fuzzy.js            # Fuzzy logic implementation (membership functions, rules, defuzzification)
 ├─ main.js             # Simulation loop, canvas rendering, countdown, vehicle update
 ├─ index.html          # User interface & input controls
 └─ style.css           # Basic styling
/papers
 └─ draft.pdf           # Draft paper (research context)
```

## Screenshot

![Fuzzy Traffic Intersection Simulation](screenshot.png)
![Average Delay](experiment/results/avg-delay.png)
![Average Queue](experiment/results/avg-queue.png)
![Vehicle Passed](experiment/results/vehicle-passed.png)

## Getting Started

```bash
# clone this repository
git clone https://github.com/dimaspandu/fuzzy-traffic-intelligence.git
cd fuzzy-traffic-intelligence

# open index.html in your browser or
# open index.html using Live Server (VS Code recommended)
```

Or run a local server for full ES Module support:

```bash
npx serve .
```

Then open [http://localhost:3000/](http://localhost:3000/) in your browser.

## Example Fuzzy Output

| Vehicles Waiting | Congestion Level | Green Duration (sec) |
| ---------------- | ---------------- | -------------------- |
| 3                | Very Low         | ~5                  |
| 12               | Low              | ~10                 |
| 35               | Medium           | ~18                 |
| 60               | High             | ~25                 |
| 95               | Very High        | ~32                 |

> Note: The duration is dynamically adjusted. If the number of vehicles exceeds 20, the green duration increases proportionally (minimum 0.9 × vehicle count).

## Running Experiments

To execute the full set of experiments, run:

```bash
node experiment
```

The summarized results will be saved to:

```
experiment/results/summary.json
```

## Notes

* Fuzzy logic is implemented manually, without any external libraries.
* Vehicle counts can be manually updated via input fields to test adaptive green light behavior.
* The simulation is a prototype for demonstrating frontend, real-time decision-making algorithms, and serves as a basis for research publication.
