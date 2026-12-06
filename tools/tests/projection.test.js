/* Analytic verification of the 3D scene's projection pipeline.
 * Reproduces the matrix maths from assets/js/scene3d.js and checks that the
 * helix lands inside the viewport on every aspect ratio. */
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(
  path.join(__dirname, "..", "..", "assets", "js", "scene3d.js"),
  "utf8"
);

// pull the whole math block out of the closure and run it in one shared scope
const vm = require("vm");
const start = src.indexOf("function mat4()");
const endMarker = "function mat3FromMat4";
const endIdx = src.indexOf("function hexToRgb");
const mathBlock = src.slice(start, endIdx);
const ctx = vm.createContext({ Math, console });
vm.runInContext(mathBlock, ctx);
const { mat4, multiply, perspective, lookAt, compose } = ctx;

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? "  PASS  " : "  FAIL  ") + name + (extra ? " :: " + extra : ""));
  if (!cond) failures++;
}

// read the scene constants straight out of the source
const constOf = (re) => {
  const m = src.match(re);
  return m ? parseFloat(m[1]) : null;
};
const RADIUS = constOf(/const RADIUS_C = ([\d.]+);/);
const HEIGHT = constOf(/const HEIGHT_C = ([\d.]+);/);
const EYE_Z = 5.0;
const FOV = 42;

console.log("scene constants: RADIUS=" + RADIUS + " HEIGHT=" + HEIGHT + " eyeZ=" + EYE_Z);

function project(p, aspect, tilt, spin, floatY) {
  const proj = mat4(), view = mat4(), model = mat4(), mvp = mat4();
  const fov = (FOV * Math.PI) / 180;
  const halfV = Math.tan(fov / 2);
  const need = Math.max(HEIGHT / 2 + 0.35, (RADIUS + 0.3) / aspect);
  const eyeZ = Math.max(5.0, need / halfV);
  perspective(proj, fov, aspect, 0.1, 100);
  lookAt(view, [0, 0.1, eyeZ], [0, 0, 0], [0, 1, 0]);
  compose(model, [0, floatY, 0], tilt, spin, 1);
  multiply(mvp, proj, view);
  multiply(mvp, mvp, model);
  const x = mvp[0] * p[0] + mvp[4] * p[1] + mvp[8] * p[2] + mvp[12];
  const y = mvp[1] * p[0] + mvp[5] * p[1] + mvp[9] * p[2] + mvp[13];
  const z = mvp[2] * p[0] + mvp[6] * p[1] + mvp[10] * p[2] + mvp[14];
  const w = mvp[3] * p[0] + mvp[7] * p[1] + mvp[11] * p[2] + mvp[15];
  return [x / w, y / w, z / w];
}

for (const aspect of [1.0, 0.6, 0.75, 1.33, 1.9]) {
  const tilt = -0.16, spin = 0.4, floatY = 0.05;
  const samples = [];
  const NODES = 38;
  for (let i = 0; i < NODES; i++) {
    const t = i / (NODES - 1);
    const a = t * (NODES - 1) * 0.46;
    samples.push([Math.cos(a) * RADIUS, -HEIGHT / 2 + t * HEIGHT, Math.sin(a) * RADIUS]);
  }
  let maxAbsX = 0, maxAbsY = 0, minZ = 1, maxZ = -1;
  for (const p of samples) {
    const n = project(p, aspect, tilt, spin, floatY);
    maxAbsX = Math.max(maxAbsX, Math.abs(n[0]));
    maxAbsY = Math.max(maxAbsY, Math.abs(n[1]));
    minZ = Math.min(minZ, n[2]);
    maxZ = Math.max(maxZ, n[2]);
  }
  console.log("\naspect " + aspect + ": max|nx|=" + maxAbsX.toFixed(3) +
              " max|ny|=" + maxAbsY.toFixed(3) + " z=[" + minZ.toFixed(3) + "," + maxZ.toFixed(3) + "]");
  check("aspect " + aspect + ": helix fits vertically", maxAbsY < 0.98, "max|ny|=" + maxAbsY.toFixed(3));
  check("aspect " + aspect + ": helix fits horizontally", maxAbsX < 0.98, "max|nx|=" + maxAbsX.toFixed(3));
  check("aspect " + aspect + ": inside depth range", minZ > -1 && maxZ < 1);
}

// the photo card occupies the middle 74% -> the helix must extend past it
const halfWidthFraction = (() => {
  const aspect = 1.0;
  const p = [RADIUS, 0, 0];
  const n = project(p, aspect, -0.16, 0.4, 0);
  return Math.abs(n[0]);
})();
console.log("\nhelix edge sits at " + (halfWidthFraction * 100).toFixed(0) +
            "% of the half-width (photo card edge = 37%)");
check("helix extends beyond the photo card", halfWidthFraction > 0.45);

console.log(failures === 0 ? "\nALL PROJECTION TESTS PASSED" : "\n" + failures + " PROJECTION TEST FAILURE(S)");
process.exit(failures === 0 ? 0 : 1);
