# Ignition

**A V12 you can play.** Twelve cylinders carry a melody. When they fire fast enough, the notes turn into the sound of the engine.

[**Play the V12 ↗**](https://arccipher0.github.io/ignition/) &nbsp; · &nbsp; [Watch the 32-second film](https://arccipher0.github.io/ignition/#film) &nbsp; · &nbsp; [Inside the engine](#inside-the-engine)

[![Twelve streams of light assemble into a V12. The camera cuts through the block to follow the firing order.](docs/preview.gif)](https://arccipher0.github.io/ignition/)

## Take out one note

Press **Start**. Tap **06 · A5** and listen for the hole in the phrase. The piston keeps moving. Its flash, exhaust pulse and note disappear together. Bring it back, then drag the tempo slider while the engine runs.

| At the controls | What happens |
| --- | --- |
| Tap a pad or exposed piston while stopped | Play a single note |
| Tap during playback | Mute or restore that cylinder |
| Shift-click a pad twice | Isolate one voice, then bring back the other eleven |
| Drag the engine · press + or − | Orbit · zoom |
| X-ray · Reset | Open the casing · restore the original pattern and camera |

The keyboard follows the firing order. The top row below is the cylinder number.

```text
  01   07   05   11   03   09   06   12   02   08   04   10
  A3   E4   G4   B4   C5   E5   A5   G5   E5   C5   B4   E4
   A    S    D    F    G    H    J    K    L    Z    X    C
```

## Inside the engine

[![Cutaway view of the two cylinder banks with individually switchable note pads](docs/instrument.jpg)](https://arccipher0.github.io/ignition/)

**The crank is a clock.** At 0:10 in the film, the first piston reaches the top of its stroke. For three seconds a new cylinder fires every 250 ms. Six events make a revolution. Integrating the speed curve in [time.cjs](time.cjs) gives the crank angle between events, so the rods, light and musical attacks share a reference even during acceleration.

**The exhaust is one surface.** [manifold.js](manifold.js) measures distance to curved pipe paths and blends them at the junctions. Marching cubes turns the field into a mesh. The pulse runs along it when the corresponding cylinder sounds.

**The assembly runs backward.** [engine.js](engine.js) samples the finished shell first. Each point has a destination before it enters one of twelve streams. [scene.js](scene.js) directs the camera and [look.js](look.js) shades the metal and heat.

[![The twelve particle streams before they settle onto the engine](docs/twelve.jpg)](https://arccipher0.github.io/ignition/#film)

**Two performances share the geometry.** [interactive.js](interactive.js) synthesizes notes on demand with Web Audio. [score.cjs](score.cjs) renders the film score offline. At 0:14 the camera slows down while the sound accelerates. This is a fictional engine. The heat and exhaust illustrate the score.

<details>
<summary><strong>Run locally, test the timing or render a master</strong></summary>

Open [index.html](index.html) locally in a current desktop browser with WebGL 2 and floating-point render targets. The self-contained file includes Three.js and AAC audio for the film. The instrument starts silent until you interact.

To rebuild, use Node.js 20+, npm, Bash and FFmpeg with AAC and libx264.

```sh
npm ci
npm test
npm run build
```

[verify.cjs](verify.cjs) checks all twelve piston positions at their musical attacks. The build writes `dist/Play.html`. To update the served version, copy that file to `index.html` after testing it.

The optional [master renderer](render.cjs) targets macOS on Apple silicon, desktop Chrome in /Applications and hardware AVC encoding. After building, `npm run film` writes 4K60 and 1080p video to `dist/`, replacing existing outputs. Allow about 1 GB of working space. [main.js](main.js) samples multiple shutter positions per frame.

</details>

---

A self-directed piece by **Austin C.** made with AI assistance. Inspired by [the engine sequence in Bijan Bowen’s review](https://www.youtube.com/watch?v=JgGWuISM0w4&t=1507s). Geometry, animation, shaders and music were written for this project. [Three.js license](THREE-LICENSE.txt).
