# 🚀 Space Shooter

A premium, high-polish retro-futuristic arcade shooter built entirely in HTML5 Canvas and vanilla CSS, featuring browser-synthesized audio and real-time hand-gesture controls.

---

## ✨ Features

- **Procedural Audio Synthesizer 🎵**: Real-time sound effects and dynamic music generation using the Web Audio API. Choose between three distinct music styles:
  - **Retro/Chiptune**: Standard arcade 128 BPM retro synth rhythm.
  - **Intense**: 145 BPM, sawtooth minor arpeggios, and heavy pumping eighth-note basslines.
  - **Calm**: Dreamy chord progressions using low-pass triangle pads at 90 BPM.
- **Visual Effects 📳**:
  - **Screen Shake**: High-intensity shake on player damage, rumbling boss arrival sequences, and decaying explosions.
  - **Sleek Bullet Trails**: Neon movement trails following active projectiles.
  - **Engine Exhaust Particles**: Physics-defying exhaust flares trailing active ships.
  - **Cinematic Warp-Speed Transitions**: Vertical motion-blurred star streaks during warp sequences between levels.
- **Advanced Boss AI & Patterns 👿**: Multi-phase boss arrivals with spreads and radial spray patterns triggered when boss HP drops below 50%.
- **Computer Vision Hand Steering ✋**: Real-time, camera-based control option using MediaPipe Hands.

---

## 🎮 Controls

### ⌨️ Keyboard & Mouse (Default)
- **Movement**: `Arrow Keys` or `W, A, S, D`
- **Shoot**: `Spacebar` or `Left Click` (if Auto-Fire is disabled in Settings)
- **Pause/Settings**: `Escape` or `P`

### 📱 Mobile Controls
- **Movement**: Virtual Joystick on the bottom left
- **Shoot**: Tap the `🔥` button (or enable Auto-Fire)

### ✋ Hand Gesture Control
- Enable camera-based tracking in the settings menu.
- Steer your ship by moving your index finger tip in front of your webcam.
- An on-screen indicator (arrow/hand) displays the direction of movement.

---

## 🛠️ Technology Stack

- **Graphics**: HTML5 Canvas API
- **Audio**: Web Audio API (procedural synthesis, no static audio assets)
- **Computer Vision**: MediaPipe Hands CDN (`camera_utils.js`, `hands.js`)
- **Styling**: Vanilla CSS3 (responsive viewports, HSL glowing palettes)
