/* Mock-WebGL harness: exercises assets/js/scene3d.js end to end and fails
 * loudly on any runtime error, missing GL call or non-finite matrix value. */
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const src = fs.readFileSync(path.join(ROOT, "assets/js/scene3d.js"), "utf8");

const calls = { count: 0, draws: 0, uniformMatrices: 0, nonFinite: 0 };
const CONSTS = [
  "VERTEX_SHADER", "FRAGMENT_SHADER", "COMPILE_STATUS", "LINK_STATUS", "ARRAY_BUFFER",
  "STATIC_DRAW", "DYNAMIC_DRAW", "FLOAT", "TRIANGLES", "LINES", "POINTS",
  "COLOR_BUFFER_BIT", "DEPTH_BUFFER_BIT", "DEPTH_TEST", "LEQUAL", "BLEND",
  "SRC_ALPHA", "ONE_MINUS_SRC_ALPHA", "TEXTURE_2D", "RGBA", "UNSIGNED_BYTE",
];

function makeGL() {
  const gl = {
    canvas: null,
    getExtension: () => null,
    createShader: () => ({ shader: true }),
    shaderSource() {},
    compileShader() {},
    getShaderParameter: () => true,
    deleteShader() {},
    createProgram: () => ({ program: true }),
    attachShader() {},
    linkProgram() {},
    getProgramParameter: () => true,
    useProgram() {},
    getAttribLocation: () => 0,
    getUniformLocation: () => ({ loc: true }),
    createBuffer: () => ({ buf: true }),
    bindBuffer() {},
    bufferData(target, data) {
      if (data && data.length) {
        for (let i = 0; i < data.length; i++) {
          if (!Number.isFinite(data[i])) { calls.nonFinite++; }
        }
      }
    },
    enableVertexAttribArray() {},
    vertexAttribPointer() {},
    enable() {},
    disable() {},
    depthFunc() {},
    blendFunc() {},
    clearColor() {},
    clear() {},
    viewport() {},
    uniform1f() {},
    uniform1i() {},
    uniform3f() {},
    uniformMatrix3fv(loc, trans, arr) {
      calls.uniformMatrices++;
      for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) calls.nonFinite++;
    },
    uniformMatrix4fv(loc, trans, arr) {
      calls.uniformMatrices++;
      for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) calls.nonFinite++;
    },
    drawArrays(mode, first, count) { calls.draws++; calls.count += count; },
    getError: () => 0,
    isContextLost: () => false,
  };
  for (const k of CONSTS) gl[k] = k;
  return gl;
}

const gl = makeGL();

const canvas = {
  width: 400,
  height: 400,
  getContext: () => gl,
  getBoundingClientRect: () => ({ width: 400, height: 400, top: 0, left: 0, right: 400, bottom: 400 }),
  addEventListener() {},
  classList: { add() {}, remove() {}, contains: () => false },
};

const rafQueue = [];
const sandbox = {
  window: null,
  console,
  Math,
  Date,
  performance: { now: () => 0 },
  requestAnimationFrame: (fn) => { rafQueue.push(fn); return rafQueue.length; },
  cancelAnimationFrame: () => {},
  setTimeout: () => 0,
  clearTimeout: () => {},
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  devicePixelRatio: 2,
  innerWidth: 1280,
  document: {
    createElement: () => ({ getContext: () => gl }),
    addEventListener() {},
    hidden: false,
  },
  IntersectionObserver: undefined,
  addEventListener() {},
};
sandbox.window = sandbox;
sandbox.window.RHC3D = undefined;

const context = vm.createContext(sandbox);
vm.runInContext(src, context, { filename: "scene3d.js" });

let failures = 0;
function check(name, cond, extra) {
  if (cond) console.log("  PASS  " + name);
  else { failures++; console.log("  FAIL  " + name + (extra ? " :: " + extra : "")); }
}

check("RHC3D global exported", typeof sandbox.RHC3D === "object" && typeof sandbox.RHC3D.init === "function");

let scene = null;
try {
  scene = sandbox.RHC3D.init(canvas, { lowPower: false });
  check("scene initialised without throwing", !!scene);
} catch (e) {
  check("scene initialised without throwing", false, e.stack);
}

if (scene) {
  // run several frames manually
  try {
    for (let i = 0; i < 5; i++) scene.draw(i * 16);
    check("5 frames rendered without throwing", true);
  } catch (e) {
    check("5 frames rendered without throwing", false, e.stack);
  }
  check("draw calls issued", calls.draws === 15, "draws=" + calls.draws + " (expected 3 per frame x 5 frames)");
  check("vertices submitted", calls.count > 1000, "count=" + calls.count);
  check("uniform matrices sent", calls.uniformMatrices === 10, "mats=" + calls.uniformMatrices + " (expected 2 per frame)");
  check("merged helix in a single draw call", calls.count / calls.draws > 1000, "avg verts per call=" + Math.round(calls.count / calls.draws));
  check("no non-finite numbers in buffers/matrices", calls.nonFinite === 0, "nonFinite=" + calls.nonFinite);
}

// low power path
const gl2 = makeGL();
const canvas2 = Object.assign({}, canvas, { getContext: () => gl2 });
try {
  const s2 = sandbox.RHC3D.init(canvas2, { lowPower: true });
  s2.draw(0);
  check("low-power quality tier works", true);
} catch (e) {
  check("low-power quality tier works", false, e.stack);
}

// no WebGL -> graceful null
try {
  const canvas3 = Object.assign({}, canvas, { getContext: () => null });
  const s3 = sandbox.RHC3D.init(canvas3, {});
  check("no-WebGL fallback returns null (CSS orb stays)", s3 === null);
} catch (e) {
  check("no-WebGL fallback returns null (CSS orb stays)", false, e.stack);
}

console.log(failures === 0 ? "\nALL 3D ENGINE TESTS PASSED" : "\n" + failures + " 3D ENGINE TEST FAILURE(S)");
process.exit(failures === 0 ? 0 : 1);
