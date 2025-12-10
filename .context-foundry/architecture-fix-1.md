# Architecture Fix 1

## Test Failures Summary

| Failure | Severity | Description |
|---------|----------|-------------|
| Missing `js/ui-controller.js` | CRITICAL | main.js imports `initUI` from this file but it doesn't exist |
| Missing `js/game-renderer.js` | CRITICAL | main.js imports `initRenderer` from this file but it doesn't exist |

**Result:** Application fails to load. Browser shows module loading error. All other tests blocked.

## Root Cause Analysis

### What Actually Failed

The test report states that 5 module files are missing, but this analysis was based on **stale test data**. Re-verification shows:

**Files That EXIST (4 of 6):**
- `js/main.js` - EXISTS (3,919 bytes)
- `js/state.js` - EXISTS (9,595 bytes)
- `js/math-engine.js` - EXISTS (5,813 bytes)
- `js/audio-manager.js` - EXISTS (6,322 bytes)
- `js/storage-manager.js` - EXISTS (5,847 bytes)

**Files That DO NOT EXIST (2 of 6):**
- `js/ui-controller.js` - **MISSING**
- `js/game-renderer.js` - **MISSING**

### Why It Failed

The build phase partially completed. The build log at `.context-foundry/build-log.md` claims all files were created (line 102: "All files from architecture spec created"), but in reality:

1. **Incomplete build execution:** 5 of 7 JavaScript files were written, but `ui-controller.js` and `game-renderer.js` were never created
2. **No actual file verification:** The build log's "Verification Checklist" was marked complete without verifying file existence on disk
3. **The two missing files are the most complex:** ui-controller.js handles all DOM interactions and game loop; game-renderer.js handles Canvas drawing

### Import Chain Analysis

```
main.js (line 8-12)
├── import { initState } from './state.js';           ✅ EXISTS
├── import { initUI } from './ui-controller.js';      ❌ MISSING
├── import { initRenderer } from './game-renderer.js'; ❌ MISSING
├── import { initAudio } from './audio-manager.js';   ✅ EXISTS
└── import { initStorage } from './storage-manager.js'; ✅ EXISTS
```

When browser loads main.js, ES module resolution fails on line 9 (first missing import), causing the entire application to fail before any code executes.

## Required Changes

### File: `js/ui-controller.js` (CREATE NEW FILE)

**Problem:** File does not exist. main.js line 9 imports `initUI` from this module.

**Required Interface (from architecture.md and main.js usage):**

```javascript
export function initUI(state, audio, renderer, storage) -> UIController
```

**The UIController object must implement (based on main.js line 66):**
- `showStartScreen()` - Called on app init

**Full Specification (from architecture.md):**

The module is responsible for:
1. DOM manipulation for all three screens (menu, game, gameover)
2. Event handling for all buttons and inputs
3. Screen switching based on game state
4. Problem display updates
5. Score/streak/timer display updates
6. Number pad input handling
7. High scores modal display

**Key DOM Elements to Control (from index.html):**

| Element | Purpose |
|---------|---------|
| `#menu-screen` | Start screen with settings |
| `#game-screen` | Active gameplay screen |
| `#gameover-screen` | Results screen |
| `#highscores-modal` | High scores overlay |
| `#player-name` | Name input field |
| `.difficulty-select button` | Difficulty selection |
| `.operations-select button` | Operation toggles |
| `#start-game-btn` | Start game button |
| `#problem-display .problem-text` | Math problem display |
| `#answer-input` | Answer display (readonly) |
| `.number-pad button` | Number pad buttons (0-9, clear, submit) |
| `#score-display`, `#streak-display`, `#timer-display` | Stats display |
| `#feedback-display` | Correct/wrong feedback |
| `#toggle-sound-btn` | Sound mute toggle |
| `#view-scores-btn`, `#close-scores-btn` | High scores buttons |
| `#play-again-btn`, `#back-to-menu-btn` | Game over buttons |
| `#final-score`, `#problems-solved`, `#best-streak` | Final stats |
| `#new-highscore` | High score celebration |

**State Subscription Pattern:**

```javascript
// Subscribe to state changes to update UI reactively
state.subscribe((newState) => {
    updateUI(newState);
});
```

**Actions to Dispatch:**

| User Action | State Action | Payload |
|-------------|--------------|---------|
| Click "Start Game" | `START_GAME` | `{ playerName, difficulty, operations }` |
| Click number (0-9) | (local only) | Append to answer input |
| Click "C" (clear) | (local only) | Clear answer input |
| Click "✓" (submit) | `SUBMIT_ANSWER` | `{ answer: parseInt(inputValue) }` |
| Click "Play Again" | `START_GAME` | Same settings as before |
| Click "Main Menu" | `RESET_GAME` | (no payload) |

**Timer Implementation:**

```javascript
// Start 1-second interval when game begins
setInterval(() => {
    if (state.getState().phase === 'playing') {
        state.dispatch({ type: 'TICK_TIMER' });
    }
}, 1000);
```

**Audio Integration:**

- Call `audio.unlock()` on first user interaction (click/touch)
- Call `audio.play('correct')` after correct answer
- Call `audio.play('wrong')` after wrong answer
- Call `audio.play('escape')` on win
- Call `audio.play('tagged')` on lose
- Call `audio.play('click')` on number pad press

**Fix:** Builder must create `js/ui-controller.js` with the full implementation following the specification above.

---

### File: `js/game-renderer.js` (CREATE NEW FILE)

**Problem:** File does not exist. main.js line 10 imports `initRenderer` from this module.

**Required Interface (from architecture.md and main.js usage):**

```javascript
export function initRenderer(state) -> Renderer
```

**The Renderer object must implement (based on main.js lines 57, 35):**
- `init(canvas)` - Initialize with canvas element

**Full Specification (from architecture.md):**

The module is responsible for:
1. Canvas 2D context management
2. Drawing player gorilla at position based on `state.playerPosition` (0-100)
3. Drawing chaser gorilla at position based on `state.chaserPosition`
4. Visual feedback for correct/wrong answers (flash effects)
5. Animation using requestAnimationFrame loop
6. Drawing progress bar/track showing escape progress

**Required Methods:**

```javascript
initRenderer(state) -> Renderer
Renderer.init(canvas) -> void
Renderer.startRenderLoop() -> void
Renderer.stopRenderLoop() -> void
Renderer.flashFeedback(isCorrect: boolean) -> void
```

**Canvas Setup (from main.js lines 39-57):**

main.js dynamically creates a canvas element if one doesn't exist:
- ID: `game-canvas`
- Dimensions: 400x200 pixels
- Inserted before `.gorilla-status` element
- Wrapped in `<div class="game-canvas-wrapper">`

**Game Visualization Requirements:**

1. **Track/Progress Bar:** Horizontal track showing escape progress
2. **Player Gorilla:** Green gorilla emoji or simple shape at `playerPosition` (0=left, 100=right)
3. **Chaser Gorilla:** Red gorilla emoji or simple shape at `chaserPosition`
4. **Win Position Indicator:** Finish line at position 100
5. **Background:** Jungle-themed or simple gradient

**State Properties to Read:**

```javascript
{
    playerPosition: number,   // 0-100 (escape progress)
    chaserPosition: number,   // Starts at -30, can go to 100+
    phase: 'start' | 'playing' | 'paused' | 'won' | 'lost',
    lastAnswerCorrect: boolean | null
}
```

**Render Loop Pattern:**

```javascript
function render() {
    if (!isRunning) return;

    const currentState = state.getState();

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background/track
    drawTrack();

    // Draw gorillas at their positions
    drawGorilla('player', currentState.playerPosition);
    drawGorilla('chaser', currentState.chaserPosition);

    // Draw any active feedback effects
    if (feedbackActive) {
        drawFeedbackEffect();
    }

    requestAnimationFrame(render);
}
```

**Coordinate Mapping:**

- Game positions (0-100) must map to canvas pixels (0-400)
- Formula: `canvasX = (position / 100) * (canvas.width - gorillaWidth)`
- Handle negative chaser positions (draw off-screen left or clamped)

**Fix:** Builder must create `js/game-renderer.js` with the full implementation following the specification above.

---

## Implementation Order

1. **First:** Create `js/game-renderer.js`
   - Simpler module with fewer dependencies
   - Only depends on reading state
   - Can be tested in isolation

2. **Second:** Create `js/ui-controller.js`
   - More complex module with many DOM interactions
   - Depends on state, audio, renderer, and storage
   - Requires game-renderer to exist for init

## Verification

After Builder implements the fixes, verify:

### 1. File Existence Check
```bash
ls -la js/
# Should show all 7 files:
# - main.js, state.js, math-engine.js
# - audio-manager.js, storage-manager.js
# - ui-controller.js (NEW)
# - game-renderer.js (NEW)
```

### 2. Module Load Test
```bash
# Start server
python3 -m http.server 8000 &

# Test each module loads without 404
curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/js/ui-controller.js
# Expected: 200

curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/js/game-renderer.js
# Expected: 200
```

### 3. Browser Console Check
Open http://localhost:8000 in browser and verify:
- No module loading errors in console
- Console shows all initialization messages:
  - "Storage manager initialized"
  - "Audio manager initialized"
  - "State manager initialized"
  - "Game renderer initialized"
  - "Canvas initialized"
  - "UI controller initialized"
  - "Game ready! Have fun!"

### 4. Functional Smoke Test
1. Enter a player name
2. Select difficulty
3. Click "Start Game"
4. Verify problem appears
5. Enter answer using number pad
6. Verify feedback and score update

## Notes for Builder

### Code Style (match existing files)
- Use JSDoc comments for all exported functions
- Use ES6 class pattern (see `state.js` for example)
- Use ES6 module syntax (`export function ...`)
- Include `@module` JSDoc tag at top
- Include type definitions at bottom using `@typedef`

### Error Handling Pattern (from existing code)
```javascript
try {
    // risky operation
} catch (e) {
    console.warn('Descriptive message:', e.message);
    // graceful degradation, don't crash
}
```

### Existing Module Imports to Match

`state.js` exports:
- `initState()` -> StateManager
- `PHASES` -> { START, PLAYING, PAUSED, WON, LOST }
- `ACTIONS` -> { START_GAME, SUBMIT_ANSWER, TICK_TIMER, PAUSE_GAME, RESUME_GAME, UPDATE_SETTINGS, RESET_GAME }

`audio-manager.js` exports:
- `initAudio()` -> AudioManager with methods: unlock(), play(soundName), mute(), unmute(), toggleMute()

`storage-manager.js` exports:
- `initStorage()` -> StorageManager with methods: saveHighScore(), getHighScores(), isHighScore(), saveSettings(), getSettings(), clearAll()
