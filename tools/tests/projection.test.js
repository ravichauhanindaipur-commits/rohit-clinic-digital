/*!
 * Analytic verification of the shared 3D scene geometry.
 *
 * Recomputes the camera pipeline from assets/js/scene-core.js and checks
 * that the helix:
 *   - fits inside the viewport at every aspect ratio
 *   - extends beyond the portrait card so the 3D layer stays visible
 *   - keeps a positive distance to the camera (a negative depth would blow
 *     the sprite radius up and cover the whole canvas)
 */
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const src = fs.readFileSync(path.join(ROOT, "assets/js/scene-core.js"), "utf8");

const sandbox = { Math, console, window: null };
sandbox.window = sandbox;
const ctx = vm.createContext(sandbox);
vm.runInContext(src, ctx, { filename: "scene-core.js" });
const core = ctx.RHCCore;

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? "  PASS  " : "  FAIL  ") + name + (extra ? " :: " + extra : ""));
  if (!cond) failures++;
}

const model = core.createModel({ lowPower: false });
const lowModel = core.createModel({ lowPower: true });

check("model has two strands", model.nodes.length % 2 === 0, "nodes=" + model.nodes.length);
check("desktop helix is dense enough to read as a ribbon", model.nodes.length >= 120, "nodes=" + model.nodes.length);
check("low-power helix is lighter", lowModel.nodes.length < model.nodes.length, lowModel.nodes.length + " < " + model.nodes.length);
check("rungs exist", model.rungs.length > 3, "rungs=" + model.rungs.length);
check("particles exist", model.particles.length > 10, "particles=" + model.particles.length);

for (const aspect of [1.0, 0.6, 0.75, 1.33, 1.9]) {
  const W = 600;
  const H = Math.round(600 / aspect);
  const camera = core.createCamera({ model });
  camera.resize(W, H);
  camera.setTransform(-0.16, 0.4, 0.05);
  let maxAbsX = 0, maxAbsY = 0, minDepth = Infinity, maxDepth = -Infinity, minRadius = Infinity, maxRadius = 0;
  for (const node of model.nodes) {
    const p = camera.project(node.x, node.y, node.z);
    maxAbsX = Math.max(maxAbsX, Math.abs(p.x - W / 2));
    maxAbsY = Math.max(maxAbsY, Math.abs(p.y - H / 2));
    minDepth = Math.min(minDepth, p.depth);
    maxDepth = Math.max(maxDepth, p.depth);
    const r = camera.radiusFor(node.size, p.depth);
    minRadius = Math.min(minRadius, r);
    maxRadius = Math.max(maxRadius, r);
    if (!Number.isFinite(r) || r <= 0) {
      check("aspect " + aspect + ": bead radius is finite and positive", false, "r=" + r);
      break;
    }
  }
  console.log("\naspect " + aspect + " (" + W + "x" + H + "): helix half-extent x=" + maxAbsX.toFixed(0) +
    "px y=" + maxAbsY.toFixed(0) + "px, depth=[" + minDepth.toFixed(2) + "," + maxDepth.toFixed(2) + "]" +
    ", radius " + minRadius.toFixed(1) + "-" + maxRadius.toFixed(1) + "px");
  check("aspect " + aspect + ": helix fits vertically", maxAbsY < H / 2, maxAbsY.toFixed(0) + " vs " + (H / 2));
  check("aspect " + aspect + ": helix fits horizontally", maxAbsX < W / 2, maxAbsX.toFixed(0) + " vs " + (W / 2));
  check("aspect " + aspect + ": all beads are in front of the camera", minDepth > 0.5, "minDepth=" + minDepth.toFixed(2));
  check("aspect " + aspect + ": bead radius stays sane", minRadius > 1 && maxRadius < 60,
    minRadius.toFixed(1) + "-" + maxRadius.toFixed(1) + "px");
}

/* The helix must reach past the portrait card, otherwise the 3D layer is
   completely hidden behind the photo.

   The numbers below are the real ones: the hero canvas is 112% of a 520px
   stage (so 582px square) and the portrait card is 62% of the stage. */
const W = 582, H = 582;
const camera = core.createCamera({ model });
camera.resize(W, H);
camera.setTransform(-0.16, 0.4, 0.05);
let edge = 0;
for (const node of model.nodes) {
  const p = camera.project(node.x, node.y, node.z);
  edge = Math.max(edge, Math.abs(p.x - W / 2));
}
/* the canvas is 112% of the stage and the portrait card is 62% of the stage */
const photoEdge = (0.62 / 1.12) * (W / 2);
console.log("\nhelix reaches " + edge.toFixed(0) + "px from the centre (portrait card edge at " +
  photoEdge.toFixed(0) + "px)");
check("helix extends beyond the portrait card", edge > photoEdge + 5);
check("the helix clears the portrait card by a visible margin", edge > photoEdge + 20,
  (edge - photoEdge).toFixed(0) + "px of clearance");

console.log(failures === 0 ? "\nALL PROJECTION TESTS PASSED" : "\n" + failures + " PROJECTION TEST FAILURE(S)");
process.exit(failures === 0 ? 0 : 1);
