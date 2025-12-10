# Architecture: Gorilla Tag Math Game

## Problem Statement

Build a web-based educational math game that combines the chase/escape mechanics of Gorilla Tag with arithmetic problem-solving. Players control a gorilla character who must solve math problems (addition, subtraction, multiplication, division) to escape, climb, or tag opponents. The game targets elementary school children (grades 2-5) and must work in modern browsers on both desktop and mobile without requiring any build tools or frameworks.

This is a **single-player, client-only web application** with no backend requirements.

## Constraints

- **Vanilla stack only** - HTML5, CSS3, ES6+ JavaScript (no React, Vue, etc.)
- **No build step** - Must work by opening index.html directly
- **Single-player only** - Multiplayer is out of scope for v1
- **Browser-based** - No VR, works in Chrome, Firefox, Safari, Edge
- **Kid-friendly** - Clear visuals, readable text, simple controls
- **Mobile-first responsive** - Touch and keyboard support
- **Offline-capable** - Works after initial load (localStorage for persistence)
- **Fast load times** - Under 3 seconds on 3G

## Options Considered

### Option A: DOM-Based Rendering (CSS Animations + HTML Elements)

Use standard HTML elements styled with CSS for all game visuals. Game state changes trigger CSS class additions/removals for animations. No canvas.

**Pros:**
- Simplest to implement and debug
- Naturally responsive (CSS handles scaling)
- Excellent accessibility (screen readers can parse DOM)
- Easy to style and theme with CSS custom properties
- No knowledge of Canvas API required

**Cons:**
- Limited animation complexity (no particle effects)
- Performance concerns with many animated elements
- Less "game-like" feel
- Harder to implement smooth character movement

**Complexity:** Low
**Risk:** Low

### Option B: Canvas-Based Rendering (Full Game on Canvas)

Render all game elements (gorillas, backgrounds, UI) on an HTML5 Canvas with a game loop (requestAnimationFrame).

**Pros:**
- Full control over rendering (pixel-perfect)
- Better performance for complex animations
- More "game-like" visual quality
- Easier to implement physics/movement

**Cons:**
- Significantly more complex to implement
- Accessibility challenges (canvas is opaque to screen readers)
- Manual scaling/responsiveness handling
- Requires game loop architecture knowledge
- Text rendering on canvas is tricky

**Complexity:** High
**Risk:** Medium

### Option C: Hybrid Approach (DOM UI + Canvas Game Area)

Use HTML/CSS for menus, scores, problem display, and answer input. Use Canvas only for the game visualization area (gorilla movement, backgrounds).

**Pros:**
- Best of both worlds: easy UI, flexible game graphics
- Clear separation of concerns
- UI remains accessible
- Canvas handles only what it's good at (animation)
- Progressive enhancement possible (can degrade to DOM-only)

**Cons:**
- Two rendering paradigms to maintain
- Slightly more architectural complexity
- Need to coordinate DOM and Canvas state

**Complexity:** Medium
**Risk:** Low

## Recommended Approach

**Choice:** Option C - Hybrid Approach (DOM UI + Canvas Game Area)

**Rationale:**

1. **Accessibility**: Kids using assistive technology can still interact with menus, read problems, and input answers via standard DOM elements.

2. **Development Speed**: Most of the game (menus, problem display, score tracking, input handling) can use simple HTML/CSS. Only the "fun" visual part (gorilla running, climbing, getting tagged) needs Canvas.

3. **Maintainability**: Clear separation - UI logic doesn't mix with rendering logic. Designers can style UI with CSS without touching game code.

4. **Progressive Complexity**: Can start with simple CSS animations in the game area and upgrade to Canvas later if needed. The architecture supports both.

5. **Risk Mitigation**: If Canvas proves too complex, the game is still playable with DOM-only visualization. The core math gameplay doesn't depend on fancy graphics.

**Accepted Tradeoffs:**
- Slightly more initial setup than pure DOM approach
- Need to maintain state synchronization between DOM UI and Canvas game view
- Two mental models for rendering (acceptable given clear boundaries)

## Decision Log

| Decision | Choice | Alternatives Rejected | Rationale |
|----------|--------|----------------------|-----------|
| Rendering Strategy | Hybrid DOM+Canvas | Pure DOM, Pure Canvas | Balance of accessibility, flexibility, and visual appeal |
| Game Mode for MVP | Tag Mode (escape) | Speed Climb, Hunt Mode | Most iconic to Gorilla Tag brand, clear win/lose condition |
| Math Input Method | Button grid (0-9) | Native keyboard only | Better mobile UX, consistent across devices |
| Difficulty System | 3 tiers (Easy/Medium/Hard) | Adaptive difficulty | Simpler to implement and test, kids can self-select |
| State Management | Single game state object | Redux-like patterns | Overkill for single-player game |
| Audio | Web Audio API with interaction gate | HTML5 Audio elements | Better control, handles browser autoplay policies |
| Persistence | localStorage | IndexedDB, cookies | Simple key-value sufficient, no complex queries needed |

## Technology Stack

- **Language:** JavaScript (ES6+)
- **Markup:** HTML5 (semantic elements)
- **Styling:** CSS3 with CSS Custom Properties for theming
- **Graphics:** Canvas 2D API for game area, CSS for UI
- **Audio:** Web Audio API
- **Storage:** localStorage
- **Build:** None required (static files served directly)
- **Testing:** Manual browser testing

## System Architecture

The game follows a **Model-View-Controller (MVC)** pattern adapted for games:

- **Model**: Game state object (score, health, current problem, difficulty)
- **View**: DOM elements (UI) + Canvas (game visualization)
- **Controller**: Event handlers (keyboard, touch, buttons) + game loop

Data flows unidirectionally: User Input -> Controller -> Model Update -> View Render

### State Machine

```
[START] → [MENU] → [PLAYING] → [GAME_OVER]
              ↑         |            |
              └─────────┴────────────┘
                    (replay)
```

### Component Diagram

```mermaid
graph TD
    subgraph Browser
        User[Player Input]

        subgraph View Layer
            DOM[DOM UI<br/>Menus, Problems, Score]
            Canvas[Canvas<br/>Game Visualization]
        end

        subgraph Controller Layer
            Input[Input Handler<br/>keyboard, touch, buttons]
            Loop[Game Loop<br/>requestAnimationFrame]
        end

        subgraph Model Layer
            State[Game State<br/>score, health, problem]
            Math[Math Engine<br/>problem generator]
        end

        subgraph Services
            Audio[Audio Manager]
            Storage[Storage Manager<br/>localStorage]
        end
    end

    User --> Input
    Input --> State
    State --> DOM
    State --> Canvas
    Loop --> Canvas
    Math --> State
    State --> Audio
    State --> Storage
```

## File Structure

```
Gorilla_Tag_Math_Gam_20251209_224000-l5p/
├── index.html              # Single HTML entry point
├── css/
│   └── styles.css          # All styles (sections for each component)
├── js/
│   ├── main.js             # Entry point, initializes game
│   ├── state.js            # Game state management
│   ├── math-engine.js      # Problem generation and validation
│   ├── ui-controller.js    # DOM UI updates and event handling
│   ├── game-renderer.js    # Canvas rendering for game area
│   ├── audio-manager.js    # Sound effects management
│   └── storage-manager.js  # localStorage wrapper
├── assets/
│   ├── images/
│   │   ├── gorilla-player.png
│   │   ├── gorilla-chaser.png
│   │   └── background.png
│   └── sounds/
│       ├── correct.mp3
│       ├── wrong.mp3
│       ├── tagged.mp3
│       └── escape.mp3
└── .context-foundry/       # Build system (existing)
    └── architecture.md     # This file
```

## Component Interfaces

### main.js -> All Modules
**Method:** ES6 module imports
**Contract:**
```javascript
// main.js orchestrates initialization
import { initState } from './state.js';
import { initUI } from './ui-controller.js';
import { initRenderer } from './game-renderer.js';
import { initAudio } from './audio-manager.js';

// Initialize in order, pass dependencies
const state = initState();
const audio = initAudio();
const renderer = initRenderer(state);
const ui = initUI(state, audio, renderer);

// Start game loop
ui.showStartScreen();
```

### ui-controller.js -> state.js
**Method:** Function calls with callbacks
**Contract:**
```javascript
// UI calls state methods when user acts
Input: onAnswerSubmit(answer: number)
Output: { correct: boolean, newProblem: Problem, gameOver: boolean }
Errors: None (invalid input filtered by UI)

// State notifies UI via callbacks
Input: state.onStateChange(callback: (newState) => void)
Output: void
Errors: None
```

### math-engine.js -> state.js
**Method:** Function call (pure functions)
**Contract:**
```javascript
// Generate a problem based on difficulty and operations
generateProblem(difficulty, operations): Problem

Input: generateProblem('easy', ['+', '-'])
Output: {
  question: string,      // "7 + 5 = ?"
  answer: number,        // 12
  operands: [number, number],
  operator: string
}
Errors: None (always returns valid problem)

// Validate an answer
Input: checkAnswer(problem: Problem, userAnswer: number)
Output: boolean
Errors: None
```

### game-renderer.js -> state.js
**Method:** Read-only state access + render call
**Contract:**
```javascript
// Renderer reads state and draws frame
Input: render(state: GameState)
Output: void (draws to canvas)
Errors: None (graceful degradation if canvas unavailable)

// State properties renderer needs:
{
  playerPosition: number,    // 0-100 (escape progress)
  chaserPosition: number,    // 0-100 (how close chaser is)
  isCorrect: boolean | null, // Flash feedback
  gamePhase: 'playing' | 'won' | 'lost'
}
```

### audio-manager.js -> External
**Method:** Function calls
**Contract:**
```javascript
// Must be called after user interaction (browser policy)
Input: unlock()
Output: Promise<void>
Errors: AudioContext creation failure (graceful - game works without sound)

// Play sound effect
Input: play(soundName: 'correct' | 'wrong' | 'tagged' | 'escape')
Output: void
Errors: Sound not loaded (silent failure, logged to console)
```

### storage-manager.js -> External
**Method:** Function calls wrapping localStorage
**Contract:**
```javascript
// Save high score
Input: saveHighScore(score: number, playerName: string)
Output: void
Errors: localStorage full (catch and warn user)

// Get high scores
Input: getHighScores()
Output: Array<{ name: string, score: number, date: string }>
Errors: Corrupted data (return empty array, reset storage)

// Save game settings
Input: saveSettings(settings: { difficulty: string, soundOn: boolean })
Output: void
Errors: Same as saveHighScore
```

## Module Specifications

### Module: main.js
**Responsibility:** Bootstrap the application on page load
**Key Files:** `js/main.js`
**Dependencies:** state.js, ui-controller.js, game-renderer.js, audio-manager.js
**Public Interface:**
- None (self-executing on DOMContentLoaded)

### Module: state.js
**Responsibility:** Single source of truth for all game data
**Key Files:** `js/state.js`
**Dependencies:** None (pure state management)
**Public Interface:**
```javascript
initState() -> GameState
getState() -> GameState (read-only copy)
dispatch(action: Action) -> void
subscribe(listener: Function) -> unsubscribe: Function
```

**State Shape:**
```javascript
{
  phase: 'start' | 'playing' | 'paused' | 'won' | 'lost',
  difficulty: 'easy' | 'medium' | 'hard',
  score: number,
  streak: number,           // Consecutive correct answers
  currentProblem: Problem | null,
  playerPosition: number,   // 0 = start, 100 = escaped
  chaserPosition: number,   // Distance from player (0 = caught)
  timeRemaining: number,    // Seconds for current problem
  playerName: string,
  settings: Settings
}
```

### Module: math-engine.js
**Responsibility:** Generate and validate math problems
**Key Files:** `js/math-engine.js`
**Dependencies:** None (pure functions)
**Public Interface:**
```javascript
generateProblem(difficulty, operations) -> Problem
checkAnswer(problem, answer) -> boolean
getDifficultyConfig(difficulty) -> { range: [min, max], operations: string[], timeLimit: number }
```

**Difficulty Configurations:**
| Difficulty | Number Range | Operations | Time per Problem |
|------------|--------------|------------|------------------|
| Easy | 1-10 | +, - | 15 seconds |
| Medium | 1-20 | +, -, × | 12 seconds |
| Hard | 1-50 | +, -, ×, ÷ | 10 seconds |

**Implementation Notes:**
- Division always produces whole number answers
- Subtraction never produces negative answers

### Module: ui-controller.js
**Responsibility:** Handle DOM updates and user input
**Key Files:** `js/ui-controller.js`
**Dependencies:** state.js, audio-manager.js, game-renderer.js
**Public Interface:**
```javascript
initUI(state, audio, renderer) -> UIController
showStartScreen() -> void
showGameScreen() -> void
showResultScreen(finalScore, isWin) -> void
updateProblemDisplay(problem) -> void
updateScore(score, streak) -> void
```

### Module: game-renderer.js
**Responsibility:** Draw game visualization on canvas
**Key Files:** `js/game-renderer.js`
**Dependencies:** state.js (read-only)
**Public Interface:**
```javascript
initRenderer(state) -> Renderer
startRenderLoop() -> void
stopRenderLoop() -> void
flashFeedback(isCorrect) -> void
```

### Module: audio-manager.js
**Responsibility:** Load and play sound effects
**Key Files:** `js/audio-manager.js`
**Dependencies:** None
**Public Interface:**
```javascript
initAudio() -> AudioManager
unlock() -> Promise<void>
play(soundName) -> void
setVolume(level: 0-1) -> void
mute() -> void
unmute() -> void
```

### Module: storage-manager.js
**Responsibility:** Persist data to localStorage
**Key Files:** `js/storage-manager.js`
**Dependencies:** None
**Public Interface:**
```javascript
saveHighScore(score, name) -> void
getHighScores() -> HighScore[]
saveSettings(settings) -> void
getSettings() -> Settings
clearAll() -> void
```

## Data Models

### Problem
```javascript
{
  id: string,              // UUID for tracking
  question: string,        // "12 + 5 = ?"
  answer: number,          // 17
  operands: [number, number],
  operator: '+' | '-' | '*' | '/',
  difficulty: 'easy' | 'medium' | 'hard'
}
```

### GameState
```javascript
{
  phase: 'start' | 'playing' | 'paused' | 'won' | 'lost',
  difficulty: 'easy' | 'medium' | 'hard',
  score: number,
  streak: number,           // Consecutive correct answers
  currentProblem: Problem | null,
  playerPosition: number,   // 0 = start, 100 = escaped
  chaserPosition: number,   // Distance from player (0 = caught)
  timeRemaining: number,    // Seconds for current problem
  playerName: string,
  settings: Settings
}
```

### HighScore
```javascript
{
  name: string,
  score: number,
  difficulty: string,
  date: string            // ISO date string
}
```

### Settings
```javascript
{
  difficulty: 'easy' | 'medium' | 'hard',
  soundOn: boolean,
  playerName: string
}
```

## Game Mechanics Detail

### Tag Mode (MVP)
1. **Start**: Player gorilla at position 0, chaser at position -30
2. **Problem appears**: Timer starts (based on difficulty)
3. **Correct answer**: Player moves forward +10, gains points (base + streak bonus)
4. **Wrong answer**: Chaser moves forward +15, streak resets
5. **Time expires**: Treated as wrong answer
6. **Win condition**: Player reaches position 100 (escaped!)
7. **Lose condition**: Chaser position >= player position (tagged!)

### Scoring System
```
Base points = 10 × difficulty_multiplier
Streak bonus = streak_count × 5
Time bonus = seconds_remaining × 2

difficulty_multiplier:
  easy = 1
  medium = 2
  hard = 3
```

## Implementation Steps

### Phase 1: Core Structure (MVP)
1. Create `index.html` with all screen containers (menu, game, gameover)
2. Create `css/styles.css` with basic layout and gorilla theme colors
3. Create `js/main.js` to bootstrap app
4. Create `js/state.js` with state management
5. Create `js/math-engine.js` with problem generation (all difficulties)
6. Create `js/ui-controller.js` with screen switching and problem display
7. Create `js/storage-manager.js` with high score functions

### Phase 2: Game Visualization
8. Create `js/game-renderer.js` with Canvas setup
9. Draw player and chaser gorillas (start with shapes, upgrade later)
10. Implement position-based movement animation
11. Add visual feedback for correct/wrong answers

### Phase 3: Gameplay Polish
12. Add timer countdown logic
13. Implement streak bonuses
14. Add number pad input (mobile-friendly)
15. Wire up win/lose conditions

### Phase 4: Audio & Theme
16. Create `js/audio-manager.js` with basic sound effects
17. Add gorilla character styling (CSS or sprites)
18. Polish jungle theme (background, colors, fonts)

### Phase 5: Final Polish
19. Responsive testing on mobile
20. Keyboard support for desktop
21. Edge case testing (rapid clicking, browser resize)
22. Performance optimization if needed

## Testing Strategy

### Unit Tests (Manual Verification)
- Math engine generates valid problems for all difficulties
- Math engine never generates division with remainders
- Math engine never generates negative subtraction results
- State transitions correctly on all actions
- Score calculation is accurate

### Integration Tests (Manual Verification)
- Full game flow: start -> play -> win/lose -> restart
- High scores persist across page refresh
- Sound plays after user interaction
- Timer counts down correctly

### Device Testing Matrix
| Device | Browser | Priority |
|--------|---------|----------|
| Desktop | Chrome | High |
| Desktop | Firefox | High |
| Desktop | Safari | Medium |
| iPhone | Safari | High |
| Android | Chrome | High |
| iPad | Safari | Medium |

### Accessibility Checks
- All interactive elements keyboard accessible
- Color contrast meets WCAG AA (4.5:1 for text)
- Problem text readable at default size (min 18px)
- Focus indicators visible

## Success Criteria

1. **Functional**
   - [ ] Player can start game, answer problems, and see score
   - [ ] Correct answers move player forward
   - [ ] Wrong answers bring chaser closer
   - [ ] Game ends with win (escaped) or lose (tagged)
   - [ ] High scores save and display

2. **Performance**
   - [ ] Page loads in under 3 seconds on 3G
   - [ ] No visible lag during gameplay
   - [ ] Smooth canvas animation (60fps target)

3. **Usability**
   - [ ] Playable on mobile (touch input works)
   - [ ] Playable on desktop (keyboard works)
   - [ ] Clear feedback for correct/wrong answers
   - [ ] Difficulty is appropriate for grade 2-5

4. **Code Quality**
   - [ ] All modules have single responsibility
   - [ ] No global variables (except initial bootstrap)
   - [ ] Consistent naming conventions followed
   - [ ] Code commented for non-obvious logic

## Future Enhancements (Out of Scope for v1)

- Speed Climb game mode
- Hunt Mode (multiple targets)
- Custom gorilla skins/colors
- Achievement system
- Animated gorilla sprites
- Background music
- Leaderboard (cloud-based)
- Parent dashboard for progress tracking
