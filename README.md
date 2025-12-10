# Gorilla Tag Math Game

A fun, educational web-based math game inspired by Gorilla Tag! Players control a gorilla character who must solve arithmetic problems to escape from a chasing gorilla. Perfect for kids in grades 2-5 who want to practice math while having fun.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![No Dependencies](https://img.shields.io/badge/Dependencies-None-brightgreen)

## Features

- **Multiple Difficulty Levels**: Easy, Medium, and Hard modes with progressively challenging problems
- **Four Operations**: Addition (+), Subtraction (-), Multiplication (x), and Division (/)
- **Visual Chase Mechanic**: Watch your gorilla escape as you answer correctly - but watch out for the chaser!
- **Canvas Game Visualization**: Animated gorilla characters on a jungle-themed track
- **Streak Bonuses**: Earn extra points for consecutive correct answers
- **Time Pressure**: Each problem has a countdown timer based on difficulty
- **High Score Tracking**: Local storage saves your top 10 performances
- **Mobile-Friendly**: Touch-optimized number pad works great on tablets and phones
- **Synthesized Sound Effects**: Web Audio API generates dynamic sound feedback
- **Responsive Design**: Works on screens from 320px to 1920px wide
- **Offline-Capable**: Works after initial page load
- **Accessibility Features**: Keyboard navigation, high contrast mode support, reduced motion support

## How to Play

1. **Enter your name** (optional - defaults to "Player")
2. **Select difficulty**:
   - **Easy**: Numbers 1-10, Addition & Subtraction, 15 seconds per problem
   - **Medium**: Numbers 1-20, Add/Subtract/Multiply, 12 seconds per problem
   - **Hard**: Numbers 1-50, All four operations, 10 seconds per problem
3. **Choose operations**: Click to enable/disable +, -, x, /
4. **Click "Start Game"**
5. **Solve problems** using the number pad or keyboard
6. **Escape the chaser** - correct answers move you forward, wrong answers let the chaser catch up!

### Win/Lose Conditions

- **Win**: Reach position 100 (the finish line) before getting tagged
- **Lose**: The chaser catches up to your position

### Controls

| Input | Action |
|-------|--------|
| **Number Pad (0-9)** | Enter digits |
| **Keyboard 0-9** | Enter digits |
| **Submit (checkmark button)** | Submit answer |
| **Enter key** | Submit answer |
| **Clear (C button)** | Clear input |
| **Backspace/Delete** | Delete last digit |
| **Escape** | Clear input / Close modals |

## Installation

### Option 1: Python HTTP Server (Recommended)

```bash
# Clone or download the project
cd Gorilla_Tag_Math_Gam_20251209_224000-l5p

# Start a simple HTTP server
python3 -m http.server 8000
```

Then open http://localhost:8000 in your browser.

### Option 2: Node.js HTTP Server

```bash
# Using npx (no installation required)
npx serve .

# Or install globally
npm install -g serve
serve .
```

### Option 3: VS Code Live Server

If you use VS Code, install the "Live Server" extension and click "Go Live" in the status bar.

### Why HTTP Server Required?

Due to ES6 module usage (`<script type="module">`), the files must be served via HTTP/HTTPS. Opening `index.html` directly will fail due to CORS restrictions on local files.

## Project Structure

```
Gorilla_Tag_Math_Gam/
├── index.html              # Main HTML entry point
├── css/
│   └── styles.css          # All styling (CSS custom properties for theming)
├── js/
│   ├── main.js             # Application bootstrap
│   ├── state.js            # Redux-like state management
│   ├── math-engine.js      # Problem generation and validation
│   ├── ui-controller.js    # DOM manipulation and event handling
│   ├── game-renderer.js    # Canvas rendering for game visualization
│   ├── audio-manager.js    # Web Audio API sound synthesis
│   └── storage-manager.js  # localStorage wrapper for persistence
├── assets/
│   ├── images/             # Game graphics (placeholder)
│   └── sounds/             # Sound files (not used - synthesized instead)
├── .context-foundry/       # Build system metadata
│   └── architecture.md     # Technical architecture documentation
└── README.md               # This file
```

## Architecture Overview

The game follows a **Model-View-Controller (MVC)** pattern adapted for games:

```
User Input -> Controller (ui-controller.js) -> Model (state.js) -> Views (DOM + Canvas)
```

### Module Responsibilities

| Module | Responsibility |
|--------|----------------|
| `main.js` | Bootstrap application, initialize all modules |
| `state.js` | Single source of truth, Redux-like state management |
| `math-engine.js` | Generate math problems, validate answers |
| `ui-controller.js` | Handle DOM updates, user input, screen transitions |
| `game-renderer.js` | Canvas 2D rendering for animated game visualization |
| `audio-manager.js` | Web Audio API synthesized sound effects |
| `storage-manager.js` | localStorage wrapper for high scores and settings |

### State Machine

```
[START] -> [PLAYING] -> [WON]
              |           |
              v           v
           [LOST] <------/
              |
              v
          [START] (restart)
```

## Scoring System

```
Points per correct answer = Base Points + Streak Bonus + Time Bonus

Base Points = 10 x difficulty_multiplier
  - Easy: 1x (10 points)
  - Medium: 2x (20 points)
  - Hard: 3x (30 points)

Streak Bonus = current_streak x 5
  - Build consecutive correct answers for bonus points!

Time Bonus = seconds_remaining x 2
  - Answer quickly for extra points!
```

### Example Score Calculation

Medium difficulty, 5-streak, 8 seconds remaining:
- Base: 10 x 2 = 20
- Streak: 5 x 5 = 25
- Time: 8 x 2 = 16
- **Total: 61 points**

## Browser Support

| Browser | Support |
|---------|---------|
| Chrome (latest) | Full |
| Firefox (latest) | Full |
| Safari (latest) | Full |
| Edge (latest) | Full |
| Mobile Safari (iOS) | Full |
| Chrome (Android) | Full |
| Internet Explorer | Not supported (ES6 modules required) |

## Technical Details

- **No Build Step**: Pure HTML/CSS/JavaScript - just serve and run
- **No Runtime Dependencies**: Zero npm packages in production
- **ES6 Modules**: Modern JavaScript module system
- **Web Audio API**: Sound effects generated programmatically (no audio files needed)
- **Canvas 2D API**: Animated game visualization with 60fps target
- **localStorage**: High scores and settings persist across sessions
- **CSS Custom Properties**: Easy theming with CSS variables
- **Responsive Design**: Works on screens 320px to 1920px wide

### Accessibility Features

- Keyboard navigation for all interactive elements
- High contrast mode support (`prefers-contrast: high`)
- Reduced motion support (`prefers-reduced-motion: reduce`)
- Semantic HTML with ARIA attributes
- Focus indicators for keyboard users
- Minimum 18px font size for readability

## Development

### Debug Mode

When running on `localhost` or `127.0.0.1`, a debug object is exposed:

```javascript
// In browser console:
window.__GORILLA_GAME__
// Access: { state, audio, renderer, storage, ui }

// Example: View current state
window.__GORILLA_GAME__.state.getState()

// Example: Trigger test sound
window.__GORILLA_GAME__.audio.play('correct')
```

### Testing

Manual testing checklist:

1. **Math Engine**
   - [ ] Problems generate correctly for all difficulties
   - [ ] Division always produces whole number answers
   - [ ] Subtraction never produces negative results

2. **Gameplay**
   - [ ] Start -> Play -> Win flow works
   - [ ] Start -> Play -> Lose flow works
   - [ ] Timer counts down correctly
   - [ ] Streak counter resets on wrong answer

3. **Persistence**
   - [ ] High scores save and load correctly
   - [ ] Settings persist across page refresh

4. **Cross-Device**
   - [ ] Touch input works on mobile
   - [ ] Keyboard input works on desktop
   - [ ] Canvas renders correctly on different screen sizes

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Test on multiple browsers and devices
5. Submit a pull request

### Code Style Guidelines

- ES6+ JavaScript (no transpilation needed)
- JSDoc comments for all public functions
- CSS custom properties for all colors and spacing
- Semantic HTML elements where appropriate
- Mobile-first responsive design

## Future Enhancements (Roadmap)

- [ ] Speed Climb game mode
- [ ] Hunt Mode (multiple targets)
- [ ] Custom gorilla skins/colors
- [ ] Achievement system
- [ ] Animated gorilla sprites (replace emoji)
- [ ] Background music
- [ ] Cloud-based leaderboard
- [ ] Parent dashboard for progress tracking
- [ ] Multi-language support

## License

Educational use encouraged. Have fun learning math!

---

Made with love for young mathematicians everywhere.
