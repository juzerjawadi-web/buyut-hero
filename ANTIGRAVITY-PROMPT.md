# Paste this into Antigravity 2.0 after opening this folder

You are working on my existing StudioConnect interior-designer platform hero. Inspect this folder first. Preserve its design, copy, uploaded frames, and canvas scroll sequence.

SETUP AND DEPENDENCIES
1. Confirm this folder is the working directory and read package.json, README.md, dist/index.html, and dist/ScrollHero.js.
2. Check node --version and npm --version. This project needs Node.js 20 or newer; prefer an available supported LTS version. If Node.js is missing, help install the official LTS version using the system's approved installation flow, then reopen the terminal.
3. Run npm install in this folder. The project intentionally has no third-party dependencies. Do not add React, GSAP, Lenis, Three.js or a bundler merely to start it.
4. Run npm run check and resolve any errors.
5. Run npm run dev and open http://localhost:3000. If the port is occupied, choose another via PORT rather than stopping unrelated processes.
6. Keep the development server running and show me the preview.

VERIFY THE HERO
- All frames are rendered onto a canvas, never displayed as image tags.
- Wait for all selected frames to finish loading and decoding before playback.
- Desktop uses all 240 frames; viewports below 768px load every second frame.
- Scroll down advances frames, scroll up reverses them.
- The canvas stays pinned in a 400vh section.
- Scroll events only schedule requestAnimationFrame. Repaint only for frame changes or resizing.
- Maintain image aspect ratio and redraw after resizing.
- Reduced-motion preference defaults to the static final frame and shows an explanation with an explicit Enable scroll animation button. Verify that opting in restores the tall scroll region and playback.
- Test at 390px and 1440px, forward/reverse scrolling, resizing, loading failures, retry, and reduced motion. Check console errors.
- If scrolling appears frozen, inspect reduced-motion state, whether preloading finished, the actual scroll container, canvas data-frame, sticky ancestors and asset paths. Do not remove accessibility support as a shortcut.

Do not redesign or deploy publicly. Report what you checked, any genuine errors, and the preview URL. Ask before adding paid services or changing frameworks.

SPEED
The <scroll-hero scroll-vh="400"> attribute controls duration. Set 600 for slower playback or 300 for faster playback. Keep the short explanatory comments in the component.
