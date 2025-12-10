# Scout Report: Gorilla Tag Math Game - Web Edition

## Overview

A web-based educational math game inspired by the popular VR game Gorilla Tag. Players take on the role of gorillas/monkeys who must solve math problems to move, escape, or tag other players. The game combines the fun, primal aesthetic of Gorilla Tag with educational math challenges.

## Requirements

### Core Requirements
- Web-based game playable in modern browsers (no VR required)
- Gorilla/monkey-themed visual aesthetic
- Math problem gameplay mechanics (addition, subtraction, multiplication, division)
- Progressive difficulty levels
- Score tracking and feedback

### Inferred Requirements
- Responsive design for desktop and mobile
- Engaging visual feedback for correct/incorrect answers
- Timer-based challenges to add urgency
- Multiple game modes to maintain engagement
- Sound effects and simple animations
- Local high score persistence

### Implicit Requirements
- Fast load times (no heavy frameworks)
- Accessible controls (keyboard and touch)
- Clear, readable math problems
- Kid-friendly design (target audience: elementary to middle school)

## Architecture

### Recommended Structure
```
/
├── index.html          # Main entry point
├── css/
│   └── styles.css      # Game styling, gorilla theme
├── js/
│   ├── game.js         # Core game logic
│   ├── math.js         # Math problem generator
│   ├── ui.js           # UI interactions
│   └── audio.js        # Sound management
├── assets/
│   ├── images/         # Gorilla sprites, backgrounds
│   └── sounds/         # Game sound effects
└── .context-foundry/   # Build system files
```

### Game Flow
1. **Start Screen** → Player enters name, selects difficulty/mode
2. **Game Screen** → Math problems appear, player answers to progress
3. **Result Screen** → Score summary, option to replay

## Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Graphics**: CSS animations + Canvas API for game elements
- **Audio**: Web Audio API
- **Storage**: localStorage for scores/progress
- **Build**: None required (vanilla stack)
- **Testing**: Manual browser testing

### Why Vanilla Stack?
- Instant load, no build step
- Beginner-friendly codebase
- Works offline after initial load
- Maximum browser compatibility

## Conventions

### Naming
- Files: `kebab-case.js`
- CSS classes: `kebab-case`
- JS functions: `camelCase`
- JS constants: `SCREAMING_SNAKE_CASE`

### Code Style
- ES6+ features (const/let, arrow functions, template literals)
- Modular JS files with clear single responsibilities
- CSS custom properties for theming
- Semantic HTML5 elements

### File Structure Rules
- One component per JS file
- CSS organized by component sections
- All assets referenced via relative paths

## Entry Points

| File | Purpose |
|------|---------|
| `index.html` | Main HTML structure, loads all scripts |
| `js/game.js` | Game initialization and main loop |
| `js/math.js` | Problem generation engine |

## Game Modes (Recommended)

### 1. Tag Mode (Single Player)
- Answer math problems correctly to "escape" the infected gorilla
- Wrong answers let the gorilla get closer
- Survive as long as possible

### 2. Speed Climb
- Answer problems to climb higher
- Faster answers = faster climbing
- Reach the top before time runs out

### 3. Hunt Mode
- Multiple choice problems
- Each correct answer "tags" a target
- Tag all targets to win

## Gotchas

- **Mobile keyboard**: Math input on mobile can be clunky - consider button-based number input
- **Audio autoplay**: Browsers block autoplay - need user interaction first
- **Touch vs Click**: Must handle both `touchstart` and `click` events
- **Font loading**: Custom fonts can cause layout shift - use font-display: swap

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Scope creep on game modes | Medium | Start with one mode, add others incrementally |
| Math difficulty balancing | Medium | Use configurable difficulty tiers with clear progression |
| Asset creation (graphics) | High | Use simple CSS shapes/emoji initially, refine later |
| Mobile performance | Low | Vanilla stack keeps it lightweight |
| Accessibility | Medium | Ensure keyboard navigation, color contrast |

## Ambiguities to Resolve

1. **Multiplayer**: Should this support real-time multiplayer or single-player only?
   - Recommendation: Start single-player, multiplayer is significant scope increase

2. **Math scope**: What age range / math topics?
   - Recommendation: Elementary (grades 2-5), basic operations

3. **Gorilla visuals**: Realistic or cartoon style?
   - Recommendation: Cartoon/simple - easier to implement, more kid-friendly

## Confidence Levels

| Aspect | Confidence | Notes |
|--------|------------|-------|
| Core gameplay concept | High | Clear mashup of tag game + math |
| Tech stack choice | High | Vanilla web is appropriate |
| Visual style | Medium | Needs clarification on art direction |
| Target audience | Medium | Assumed kids, not confirmed |
| Multiplayer requirement | Low | Not specified, assumed single-player |

---

*Scout phase complete. Ready for Architect phase.*
