# Scorebug Commands

Everything the scorebug can do, in one place. Hold **Shift** where noted to undo, subtract or reverse.

## Keyboard

### Game clock
| Key | What it does |
|---|---|
| Space | Start / stop the game clock (stops by itself at 0:00). Under 1:00 it shows tenths (`42.7`); at 0.0 it turns red and flashes |
| T | Pop-up: type an exact time (`mm:ss`, e.g. `10:49`) |
| R | Stop the clock and reset it to 15:00 |
| Q | Next quarter. Stops the clock and resets it to 15:00 (10:00 for OT). **Shift+Q** = previous quarter |

### Score
| Key | What it does |
|---|---|
| A / S / D / F | Away score +6 / +3 / +2 / +1 (**Shift** subtracts). The score pops when points are added; **+6 also shows TOUCHDOWN** in that team's box for 4 seconds |
| J / K / L / ; | Home score +6 / +3 / +2 / +1 (same behavior) |
| P | Pop-up: type exact scores (away, then home), 0-999 |

### Timeouts
| Key | What it does |
|---|---|
| 1 | Away uses a timeout (**Shift+1** gives one back) |
| 2 | Home uses a timeout (**Shift+2** gives one back) |

### Text pop-ups (away first, then home; Cancel stops)
| Key | What it does |
|---|---|
| C | City abbreviations (uppercased, max 4 letters) |
| W | Records (max 8 characters, e.g. `10-3-1`) |

### Down & distance box
| Key | What it does |
|---|---|
| B | Show / hide the box on the **away** side |
| H | Show / hide the box on the **home** side |
| N | Next down, 1 to 4 then wraps (**Shift+N** = previous) |
| Y | Pop-up: type the yards to go (1-99, or `GOAL`) |
| Enter | Start / stop the play clock (stops at `:00`; turns red under `:10`) |
| Z | Reset the play clock to 40 (**Shift+Z** = 25) |
| X | Flag message on / off (`FLAG`, **yellow** box, stays until cleared) |
| Shift+X | Pop-up: type your own flag text (e.g. `FLAG: HOLDING`) |
| E | Red zone on / off (**red** box; also automatic when the yardage is `GOAL`) |

Turning the box on, or moving it to the other side, resets it to **1ST & 10** and clears the flag and red zone.
The flag shows on the side the box is on (or the last side used if it is off). A TOUCHDOWN banner takes priority while it shows.

### Auto HALF / FINAL
Three seconds after the game clock runs out (so the red `0.0` flash is seen) the quarter box changes by itself:
- end of the **2nd** quarter: **HALF**
- end of the **4th** quarter: **FINAL**, unless the score is tied (then it stays put; press **Q** for OT)
- end of **OT**: **FINAL**

**Q** moves on from HALF to the 3rd quarter (**Shift+Q** goes back to the 2nd at 0:00; from FINAL it undoes back to the last quarter). Turn it off with `autoHalfFinal = false`.

### Control panel
Open **panel.html** in the same browser (or OBS) as **index.html**. It has buttons, knobs, lamps and text fields for everything above (clock, quarter knob incl. HALF/FINAL, scores, timeouts, city/record, down knob, side switch, yardage, play clock, flag, red zone, messages, show/hide the bug) a **hex color** field plus color picker for each team, a **drop-in logo** box (drag an image file onto it, or click to choose; it is shrunk to 1600px and sent to the bug; a **QUICK COLOR FROM LOGO** button that applies the most common color in the dropped logo (ignoring transparent, white and near-black pixels), and "default logo" goes back to the logo file **and** the color in the variables), and a hold-to-confirm **new game** button. The LINK lamp lights when the panel can see the bug. Typing fields (no pop-ups) work in OBS.

### Whole bug
| Key | What it does |
|---|---|
| V | Slide the whole bug out of view / back in |
| Backspace | **NEW GAME**: asks to confirm, erases the saved game and resets everything to the variables at the top of `scorebug.js` |

### Saved game
Scores, records, city abbreviations, timeouts, quarter, game clock, down, yardage, play clock, box side, flag, red zone, logo positions and the bug's shown/hidden state are saved twice a second and restored on refresh. A running clock comes back **stopped**. Team colors typed in on the panel and logos dropped onto it are saved too (the center box color and the logo files named in the variables come from the variables). Because the saved game wins, editing a variable such as `awayCity` has no effect until you press **Backspace** (new game). Set `autoSave = false` to turn saving off.

### Logos
| Key | What it does |
|---|---|
| G | Pop-up showing the four logo position lines to copy into the variables |

## Mouse
| Action | What it does |
|---|---|
| Drag a logo | Move it inside its box |
| Double-click a logo | Reset that logo to its original position |

## Browser console
Open the dev tools console (Cmd+Option+J in Chrome) and type these. They reset on refresh.

| Command | What it does |
|---|---|
| `bug.update({...})` | Change anything: `quarter`, `clock`, `down`, `distance`, `playClock`, `popup`, `away` / `home` (`abbr`, `score`, `record`, `timeouts`, `logo`, `color`), `center` (`color`) |
| `bug.setTime('10:49')` or `bug.setTime(649)` | Set the game clock |
| `bug.startClock()` / `bug.stopClock()` / `bug.toggleClock()` | Game clock control |
| `bug.resetTime()` | Stop and reset to 15:00 |
| `bug.changeQuarter(1)` / `bug.changeQuarter(-1)` | Next / previous quarter |
| `bug.addScore('away', 6)` | Add points (use a negative number to subtract) |
| `bug.addTimeouts('home', -1)` | Add or remove timeouts (stays between 0 and 3) |
| `bug.setLogo('away', 'jac.png')` | Set a logo image |
| `bug.togglePopup('away')` / `bug.togglePopup('home')` | Show / hide the down & distance box (resets to 1ST & 10) |
| `bug.setPopup('off')` | Set the box directly: `'away'`, `'home'` or `'off'` |
| `bug.changeDown(1)` / `bug.changeDown(-1)` | Next / previous down |
| `bug.setDistance(10)` or `bug.setDistance('GOAL')` | Set the yardage |
| `bug.startPlayClock()` / `bug.stopPlayClock()` / `bug.togglePlayClock()` | Play clock control |
| `bug.resetPlayClock(40)` | Reset the play clock (any number of seconds) |
| `bug.showBanner('away', 'TOUCHDOWN')` | Show any text in a team's box for 4 seconds (`bug.showBanner('home', 'FLAG', 6000)` for a custom time in ms) |
| `bug.setFlag('FLAG: HOLDING')` / `bug.clearFlag()` / `bug.toggleFlag()` | Flag message (yellow box) |
| `bug.setRedZone(true)` / `bug.toggleRedZone()` | Red zone (red box) |
| `bug.newGame()` | Erase the saved game and reload |
| `bug.setQuarter(2)` / `bug.setQuarter('HALF')` | Set the quarter (numbers reset the clock) |
| `bug.setField('away','abbr'\|'record'\|'score', value)`, `bug.setTimeouts('home', 2)`, `bug.setDown(3)` | Used by the control panel |
| `bug.setTeamColor('away', '#002244')`, `bug.setTeamLogo('home', url)` | Team color / logo (`''` = back to the variable's logo file) |
| `bug.showBug()` / `bug.hideBug()` / `bug.toggleBug()` | Slide the whole bug in / out |

## Variables at the top of `scorebug.js`
Edit, save and refresh. They are read once when the page loads.

| Variable | Meaning | Current |
|---|---|---|
| `awayCity`, `homeCity` | Team abbreviations | `'JAC'`, `'LAC'` |
| `awayScore`, `homeScore` | Starting scores | `0`, `0` |
| `awayRecord`, `homeRecord` | Records | `'0-0'`, `'0-0'` |
| `time` | Starting game clock (`'mm:ss'` or seconds) | `'15:00'` |
| `quarter` | 1-4, 5 = OT, or text like `'HALF'` | `1` |
| `awayTimeouts`, `homeTimeouts` | 0-3 | `3`, `3` |
| `awayColor`, `homeColor`, `centerColor` | Box colors (hex) | `#002244`, `#0080C6`, `#232332` |
| `awayLogo`, `homeLogo` | Logo image files | `'away-logo.png'`, `'home-logo.png'` |
| `awayLogoX/Y`, `homeLogoX/Y` | Logo position nudges (press **G** to copy) | `0` |
| `down`, `distance` | Starting down and yards to go | `1`, `10` |
| `playClock` | Play clock start (seconds) | `40` |
| `popup` | Down & distance box: `'away'`, `'home'` or `'off'` | `'off'` |
| `autoHalfFinal` | `true` = show HALF / FINAL automatically at the end of Q2 / Q4 / OT | `true` |
| `autoSave` | `true` = remember the game across refreshes (see Saved game) | `true` |
| `startVisible` | `false` = the bug starts slid out of view (press **V** to bring it in) | `true` |

## Other settings
- **Debug outline:** change `<body class="preview">` to `<body class="preview debug">` in `index.html` to outline the logo boxes.
- **Transparent background (OBS):** remove `preview` from the body class.
- **Stroke width:** `--stroke` at the top of `scorebug.css`.
- **Pop-ups don't work in OBS browser sources.** Use the console commands there instead.
