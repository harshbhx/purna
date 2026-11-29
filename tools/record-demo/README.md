# record-demo

Renders the Lens running in the Lens Studio Preview to video, one exact frame at a time, so the result is the same every time and does not depend on how fast the Preview happens to run.

## How it works

- The Lens takes its clock from the Preview camera's position (`clockFromCamera` on `PurnaController`): the camera sits at x = a whole number + 0.5 + seconds x 0.01, and the Lens reads the fraction. A shift of 0.01 cm per second is invisible.
- `DemoDirector` (a component in the scene, off by default) performs a whole session on that clock and prints one schedule line (`[Demo] schedule {...}`) that the recorder reads.
- For each frame the recorder sets the time and the camera pose through Lens Studio's own MCP server, captures the Preview panel, and at the end encodes an MP4 and a GIF with `ffmpeg-static` (installed here, not on the system).
- Two seats: `patient` (the patient's eyes, with the head turning as the director says) and `family` (a seat over the patient's shoulder, seeing the seated person, the table and what the patient misses as a faint ghost).

## Run it

1. Open the project in Lens Studio 5.25 and approve its MCP server once (Lens Studio writes `.mcp.json` at the repo root with the port and a token; it is gitignored, and this tool only reads it).
2. In this folder: `npm install`
3. `node rec.mjs patient --fps 10` then `node rec.mjs family --fps 10 --cam 50,38,88 --look -8,-28,-36`
   - one frame takes about 1.5 s, so a 46 s clip at 10 fps takes about 11 minutes
   - `--test 3,12,22` grabs single frames at those times instead of a whole clip
4. `node compose.mjs` puts the two views side by side (same clock) as one MP4 and GIF.

Do not use Lens Studio while it records: the recorder owns the Preview camera.

The recorder turns the demo layer on in the live project through the MCP server and leaves it on, in memory only. Close the project without saving, or switch `Demo` off, before committing the scene.

## Limits

- The hand and the seated person are stand-ins made from primitives, not tracked.
- The Preview simulates the additive display, so dark colours turn transparent; the person is drawn in light colours for that reason.
