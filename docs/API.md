# API Documentation

This document describes the public interfaces of each JavaScript module in the Gorilla Tag Math Game.

## Table of Contents

- [State Module](#state-module)
- [Math Engine Module](#math-engine-module)
- [UI Controller Module](#ui-controller-module)
- [Game Renderer Module](#game-renderer-module)
- [Audio Manager Module](#audio-manager-module)
- [Storage Manager Module](#storage-manager-module)

---

## State Module

**File:** `js/state.js`

Central state management using a Redux-like pattern. All game data flows through this module.

### Constants

#### `PHASES`

Game phase constants:

```javascript
{
  START: 'start',      // Menu screen
  PLAYING: 'playing',  // Active gameplay
  PAUSED: 'paused',    // Game paused
  WON: 'won',          // Player escaped
  LOST: 'lost'         // Player was tagged
}
```

#### `ACTIONS`

Action type constants for state mutations:

```javascript
{
  START_GAME: 'START_GAME',
  SUBMIT_ANSWER: 'SUBMIT_ANSWER',
  TICK_TIMER: 'TICK_TIMER',
  PAUSE_GAME: 'PAUSE_GAME',
  RESUME_GAME: 'RESUME_GAME',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
  RESET_GAME: 'RESET_GAME'
}
```

### Functions

#### `initState()`

Initialize and return a new StateManager instance.

```javascript
import { initState } from './state.js';

const state = initState();
```

**Returns:** `StateManager` instance

### StateManager Class

#### `getState()`

Get a copy of the current game state.

```javascript
const currentState = state.getState();
console.log(currentState.score);
```

**Returns:** `GameState` object (deep copy)

#### `dispatch(action)`

Dispatch an action to update state.

```javascript
state.dispatch({
  type: ACTIONS.START_GAME,
  payload: {
    playerName: 'Alice',
    difficulty: 'medium',
    operations: ['add', 'subtract']
  }
});
```

**Parameters:**
- `action.type` (string): Action type from ACTIONS constants
- `action.payload` (object): Action-specific data

#### `subscribe(listener)`

Subscribe to state changes.

```javascript
const unsubscribe = state.subscribe((newState) => {
  console.log('State changed:', newState);
});

// Later: unsubscribe to stop receiving updates
unsubscribe();
```

**Parameters:**
- `listener` (function): Callback function receiving new state

**Returns:** Function to unsubscribe

### GameState Object

```typescript
interface GameState {
  phase: 'start' | 'playing' | 'paused' | 'won' | 'lost';
  difficulty: 'easy' | 'medium' | 'hard';
  operations: string[];           // Active operator symbols ['+', '-', '*', '/']
  score: number;                  // Current score
  streak: number;                 // Current streak count
  bestStreak: number;             // Best streak this game
  problemsSolved: number;         // Total correct answers
  currentProblem: Problem | null; // Current math problem
  playerPosition: number;         // 0-100 (100 = escaped)
  chaserPosition: number;         // -30 to 100 (starts behind)
  timeRemaining: number;          // Seconds for current problem
  playerName: string;             // Player's display name
  lastAnswerCorrect: boolean | null; // Result of last submission
  settings: Settings;             // Persistent settings
}
```

---

## Math Engine Module

**File:** `js/math-engine.js`

Pure functions for generating and validating math problems.

### Functions

#### `generateProblem(difficulty, allowedOperations?)`

Generate a new math problem.

```javascript
import { generateProblem } from './math-engine.js';

const problem = generateProblem('medium', ['+', '-']);
// Returns: { id, question, answer, operands, operator, difficulty }
```

**Parameters:**
- `difficulty` (string): 'easy' | 'medium' | 'hard'
- `allowedOperations` (string[], optional): Override operations ['+', '-', '*', '/']

**Returns:** `Problem` object

**Notes:**
- Division always produces whole number answers
- Subtraction never produces negative results
- Multiplication caps operands at 12

#### `checkAnswer(problem, userAnswer)`

Validate a user's answer.

```javascript
import { checkAnswer } from './math-engine.js';

const isCorrect = checkAnswer(problem, 42);
```

**Parameters:**
- `problem` (Problem): The problem to check
- `userAnswer` (number | string): User's answer

**Returns:** `boolean`

#### `getDifficultyConfig(difficulty)`

Get configuration for a difficulty level.

```javascript
import { getDifficultyConfig } from './math-engine.js';

const config = getDifficultyConfig('hard');
// Returns: { range: [1, 50], operations: ['+', '-', '*', '/'], timeLimit: 10, multiplier: 3 }
```

**Parameters:**
- `difficulty` (string): 'easy' | 'medium' | 'hard'

**Returns:** `DifficultyConfig` object

#### `mapOperationsToSymbols(operationNames)`

Convert operation names to operator symbols.

```javascript
import { mapOperationsToSymbols } from './math-engine.js';

const symbols = mapOperationsToSymbols(['add', 'subtract']);
// Returns: ['+', '-']
```

**Parameters:**
- `operationNames` (string[]): ['add', 'subtract', 'multiply', 'divide']

**Returns:** `string[]` of operator symbols

### Problem Object

```typescript
interface Problem {
  id: string;                    // Unique identifier
  question: string;              // Display string ("7 + 5 = ?")
  answer: number;                // Correct answer
  operands: [number, number];    // The two numbers
  operator: '+' | '-' | '*' | '/';
  difficulty: 'easy' | 'medium' | 'hard';
}
```

### DifficultyConfig Object

```typescript
interface DifficultyConfig {
  range: [number, number];  // [min, max] for operands
  operations: string[];     // Allowed operators
  timeLimit: number;        // Seconds per problem
  multiplier: number;       // Score multiplier
}
```

| Difficulty | Range | Operations | Time Limit | Multiplier |
|------------|-------|------------|------------|------------|
| easy | [1, 10] | +, - | 15s | 1x |
| medium | [1, 20] | +, -, * | 12s | 2x |
| hard | [1, 50] | +, -, *, / | 10s | 3x |

---

## UI Controller Module

**File:** `js/ui-controller.js`

Handles all DOM interactions, screen transitions, and user input.

### Functions

#### `initUI(stateManager, audioManager, renderer, storageManager)`

Initialize the UI controller with dependencies.

```javascript
import { initUI } from './ui-controller.js';

const ui = initUI(state, audio, renderer, storage);
```

**Parameters:**
- `stateManager`: StateManager instance
- `audioManager`: AudioManager instance
- `renderer`: Renderer instance
- `storageManager`: StorageManager instance

**Returns:** `UIController` instance

### UIController Class

#### `showStartScreen()`

Display the menu/start screen.

```javascript
ui.showStartScreen();
```

The UI controller automatically:
- Subscribes to state changes
- Binds all event handlers
- Loads saved settings
- Updates DOM based on state

---

## Game Renderer Module

**File:** `js/game-renderer.js`

Canvas 2D rendering for the animated game visualization.

### Functions

#### `initRenderer(stateManager)`

Initialize the renderer with state access.

```javascript
import { initRenderer } from './game-renderer.js';

const renderer = initRenderer(state);
```

**Parameters:**
- `stateManager`: StateManager instance for reading state

**Returns:** `Renderer` instance

### Renderer Class

#### `init(canvasElement)`

Initialize the canvas for rendering.

```javascript
const canvas = document.getElementById('game-canvas');
renderer.init(canvas);
```

**Parameters:**
- `canvasElement`: HTMLCanvasElement to render on

#### `startRenderLoop()`

Start the animation loop (60fps target).

```javascript
renderer.startRenderLoop();
```

#### `stopRenderLoop()`

Stop the animation loop.

```javascript
renderer.stopRenderLoop();
```

#### `flashFeedback(isCorrect)`

Trigger visual feedback overlay.

```javascript
renderer.flashFeedback(true);  // Green flash for correct
renderer.flashFeedback(false); // Red flash for wrong
```

**Parameters:**
- `isCorrect` (boolean): Whether answer was correct

#### `resize()`

Handle canvas resize (call on window resize).

```javascript
window.addEventListener('resize', () => renderer.resize());
```

---

## Audio Manager Module

**File:** `js/audio-manager.js`

Web Audio API sound synthesis - no external audio files required.

### Functions

#### `initAudio()`

Initialize the audio manager.

```javascript
import { initAudio } from './audio-manager.js';

const audio = initAudio();
```

**Returns:** `AudioManager` instance

### AudioManager Class

#### `unlock()`

Unlock audio context (required after user interaction due to browser policies).

```javascript
await audio.unlock();
```

**Returns:** `Promise<void>`

**Note:** Must be called in response to user interaction (click, keypress).

#### `play(soundName)`

Play a sound effect.

```javascript
audio.play('correct');  // Success sound
audio.play('wrong');    // Error sound
audio.play('tagged');   // Game over (lose) sound
audio.play('escape');   // Game over (win) sound
audio.play('click');    // UI click sound
```

**Parameters:**
- `soundName` (string): One of 'correct', 'wrong', 'tagged', 'escape', 'click', 'tick'

#### `setVolume(level)`

Set master volume.

```javascript
audio.setVolume(0.8); // 80% volume
```

**Parameters:**
- `level` (number): Volume from 0 to 1

#### `mute()` / `unmute()`

Mute or unmute all sounds.

```javascript
audio.mute();
audio.unmute();
```

#### `toggleMute()`

Toggle mute state.

```javascript
const isMuted = audio.toggleMute();
```

**Returns:** `boolean` - New mute state

### Sound Definitions

| Sound | Type | Description |
|-------|------|-------------|
| `correct` | success | Ascending major chord arpeggio |
| `wrong` | error | Descending low tones |
| `tagged` | lose | Descending minor progression |
| `escape` | win | Ascending fanfare |
| `click` | ui | Quick click sound |
| `tick` | timer | Short tick sound |

---

## Storage Manager Module

**File:** `js/storage-manager.js`

localStorage wrapper for persisting high scores and settings.

### Functions

#### `initStorage()`

Initialize the storage manager.

```javascript
import { initStorage } from './storage-manager.js';

const storage = initStorage();
```

**Returns:** `StorageManager` instance

### StorageManager Class

#### `saveHighScore(score, name, difficulty)`

Save a high score.

```javascript
const isTopTen = storage.saveHighScore(1500, 'Alice', 'medium');
```

**Parameters:**
- `score` (number): Score achieved
- `name` (string): Player name
- `difficulty` (string): Difficulty level

**Returns:** `boolean` - True if score made top 10

#### `getHighScores()`

Get all saved high scores.

```javascript
const scores = storage.getHighScores();
// Returns array sorted by score descending (max 10)
```

**Returns:** `HighScore[]`

#### `isHighScore(score)`

Check if a score qualifies for top 10.

```javascript
if (storage.isHighScore(1500)) {
  console.log('New high score!');
}
```

**Parameters:**
- `score` (number): Score to check

**Returns:** `boolean`

#### `saveSettings(settings)`

Save game settings (merges with existing).

```javascript
storage.saveSettings({
  playerName: 'Bob',
  soundOn: false
});
```

**Parameters:**
- `settings` (Partial<Settings>): Settings to save

#### `getSettings()`

Get saved settings with defaults.

```javascript
const settings = storage.getSettings();
// Returns: { difficulty, soundOn, playerName }
```

**Returns:** `Settings` object

#### `clearAll()`

Clear all saved data.

```javascript
storage.clearAll();
```

### HighScore Object

```typescript
interface HighScore {
  name: string;       // Player name
  score: number;      // Score achieved
  difficulty: string; // Difficulty level
  date: string;       // ISO date string
}
```

### Settings Object

```typescript
interface Settings {
  difficulty: 'easy' | 'medium' | 'hard';
  soundOn: boolean;
  playerName: string;
}
```

### Storage Keys

The module uses these localStorage keys:
- `gorillaTagMath_highScores` - High scores array (max 10)
- `gorillaTagMath_settings` - User settings object

---

## Usage Example

Complete initialization flow:

```javascript
import { initState } from './state.js';
import { initUI } from './ui-controller.js';
import { initRenderer } from './game-renderer.js';
import { initAudio } from './audio-manager.js';
import { initStorage } from './storage-manager.js';

// Initialize in dependency order
const storage = initStorage();
const audio = initAudio();
const state = initState();
const renderer = initRenderer(state);
const ui = initUI(state, audio, renderer, storage);

// Setup canvas
const canvas = document.getElementById('game-canvas');
renderer.init(canvas);

// Show start screen
ui.showStartScreen();
```

---

## Error Handling

All modules follow these error handling principles:

1. **Graceful Degradation**: Audio fails silently if Web Audio API unavailable
2. **Default Values**: Storage returns defaults if localStorage unavailable
3. **Console Warnings**: Non-critical errors logged but don't crash game
4. **User-Friendly Errors**: Critical failures show user-friendly error UI
