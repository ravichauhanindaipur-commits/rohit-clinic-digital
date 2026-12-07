/*!
 * Rohit Clinic Digital — shared 3D scene core.
 *
 * Pure geometry, camera and animation policy used by BOTH renderers:
 *   assets/js/scene3d.js — WebGL backend (hardware accelerated)
 *   assets/js/scene2d.js — Canvas 2D backend (universal fallback)
 *
 * Keeping the model, the projection and the lighting in one place means the
 * two backends draw the same composition, so the hero looks identical whether
 * it runs on a GPU or on the software path.
 */
(function (global) {
  "use strict";

  /* ------------------------------------------------------------------ math */
  function mat4() {
    return new Float32Array(16);
  }

  function identity(o) {
    o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0;
    o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0;
    o[8] = 0; o[9] = 0; o[10] = 1; o[11] = 0;
    o[12] = 0; o[13] = 0; o[14] = 0; o[15] = 1;
    return o;
  }

  /* out = a * b (column-major storage) */
  function multiply(o, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
    o[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    o[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    o[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    o[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
    o[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    o[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    o[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    o[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
    o[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    o[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    o[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    o[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
    o[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    o[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    o[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    o[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    return o;
  }

  function perspective(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    o[0] = f / aspect; o[1] = 0; o[2] = 0; o[3] = 0;
    o[4] = 0; o[5] = f; o[6] = 0; o[7] = 0;
    o[8] = 0; o[9] = 0; o[10] = (far + near) * nf; o[11] = -1;
    o[12] = 0; o[13] = 0; o[14] = 2 * far * near * nf; o[15] = 0;
    return o;
  }

  function lookAt(o, eye, center, up) {
    let z0 = eye[0] - center[0], z1 = eye[1] - center[1], z2 = eye[2] - center[2];
    let len = Math.hypot(z0, z1, z2) || 1;
    z0 /= len; z1 /= len; z2 /= len;
    let x0 = up[1] * z2 - up[2] * z1;
    let x1 = up[2] * z0 - up[0] * z2;
    let x2 = up[0] * z1 - up[1] * z0;
    len = Math.hypot(x0, x1, x2);
    if (!len) { x0 = 0; x1 = 0; x2 = 0; } else { x0 /= len; x1 /= len; x2 /= len; }
    const y0 = z1 * x2 - z2 * x1;
    const y1 = z2 * x0 - z0 * x2;
    const y2 = z0 * x1 - z1 * x0;
    o[0] = x0; o[1] = y0; o[2] = z0; o[3] = 0;
    o[4] = x1; o[5] = y1; o[6] = z1; o[7] = 0;
    o[8] = x2; o[9] = y2; o[10] = z2; o[11] = 0;
    o[12] = -(x0 * eye[0] + x1 * eye[1] + x2 * eye[2]);
    o[13] = -(y0 * eye[0] + y1 * eye[1] + y2 * eye[2]);
    o[14] = -(z0 * eye[0] + z1 * eye[1] + z2 * eye[2]);
    o[15] = 1;
    return o;
  }

  function fromTranslation(o, v) {
    identity(o);
    o[12] = v[0]; o[13] = v[1]; o[14] = v[2];
    return o;
  }

  function fromRotationY(o, rad) {
    const s = Math.sin(rad), c = Math.cos(rad);
    identity(o);
    o[0] = c; o[2] = -s;
    o[8] = s; o[10] = c;
    return o;
  }

  function fromRotationX(o, rad) {
    const s = Math.sin(rad), c = Math.cos(rad);
    identity(o);
    o[5] = c; o[6] = s;
    o[9] = -s; o[10] = c;
    return o;
  }

  function fromScale(o, s) {
    identity(o);
    o[0] = s; o[5] = s; o[10] = s;
    return o;
  }

  function compose(out, t, rx, ry, s) {
    const mRotX = fromRotationX(mat4(), rx);
    const mRotY = fromRotationY(mat4(), ry);
    const mScale = fromScale(mat4(), s);
    const mTrans = fromTranslation(mat4(), t);
    const tmp = mat4();
    multiply(tmp, mRotY, mRotX);
    multiply(tmp, tmp, mScale);
    multiply(out, mTrans, tmp);
    return out;
  }

  function mat3FromMat4(o, m) {
    o[0] = m[0]; o[1] = m[1]; o[2] = m[2];
    o[3] = m[4]; o[4] = m[5]; o[5] = m[6];
    o[6] = m[8]; o[7] = m[9]; o[8] = m[10];
    return o;
  }

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  /* -------------------------------------------------------------- geometry */
  function buildSphere(latSeg, lonSeg) {
    const pos = [];
    const nrm = [];
    for (let lat = 0; lat < latSeg; lat++) {
      const v = lat / latSeg;
      const theta = v * Math.PI;
      const st = Math.sin(theta);
      const ct = Math.cos(theta);
      for (let lon = 0; lon < lonSeg; lon++) {
        const u = lon / lonSeg;
        const phi = u * Math.PI * 2;
        const step = (2 * Math.PI) / lonSeg;
        const nx = st * Math.cos(phi);
        const ny = ct;
        const nz = st * Math.sin(phi);
        const nxp = st * Math.cos(phi + step);
        const nzp = st * Math.sin(phi + step);
        const quad = [
          [nx, ny, nz],
          [nx * Math.cos(step) - nz * Math.sin(step), ny, nx * Math.sin(step) + nz * Math.cos(step)],
          [nxp, ct, nzp],
          [nxp, ct, nzp],
          [nx * Math.cos(step) - nz * Math.sin(step), ny, nx * Math.sin(step) + nz * Math.cos(step)],
          [nx, ny, nz]
        ];
        for (const p of quad) {
          pos.push(p[0], p[1], p[2]);
          nrm.push(p[0], p[1], p[2]);
        }
      }
    }
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm) };
  }

  /* ---------------------------------------------------------------- model */
  const MODEL = {
    /* The helix is deliberately wider than the portrait card so the beads
       read as a distinct 3D layer around it instead of hiding behind it. */
    radius: 1.7,
    height: 3.4,
    /* Number of full turns of the double helix. */
    turns: 2.4,
    fov: 42
  };

  const PALETTE = {
    tealA: "#10a196",
    tealB: "#7ed9cf",
    gold: "#e9bc63"
  };

  /**
   * Builds the scene model: a medical double helix of beads with connective
   * rungs, plus depth particles. The same model feeds both renderers.
   */
  function createModel(options) {
    const opts = options || {};
    const lowPower = !!opts.lowPower;
    /* Enough beads for the two strands to read as continuous twisted
       ribbons rather than scattered spheres. */
    const NODES = lowPower ? 44 : 84;
    const STEP = (MODEL.turns * 2 * Math.PI) / (NODES - 1);
    const tealA = hexToRgb(PALETTE.tealA);
    const tealB = hexToRgb(PALETTE.tealB);
    const gold = hexToRgb(PALETTE.gold);

    const nodes = [];
    for (let i = 0; i < NODES; i++) {
      const t = i / (NODES - 1);
      const y = -MODEL.height / 2 + t * MODEL.height;
      const a = t * (NODES - 1) * STEP;
      const x = Math.cos(a) * MODEL.radius;
      const z = Math.sin(a) * MODEL.radius;
      const mixT = Math.min(1, Math.max(0, (t - 0.28) / 0.95));
      const colour = [
        tealA[0] + (tealB[0] - tealA[0]) * mixT,
        tealA[1] + (tealB[1] - tealA[1]) * mixT,
        tealA[2] + (tealB[2] - tealA[2]) * mixT
      ];
      const isGold = i % 15 === 4;
      /* Beads stay smaller than the spacing between them so the helix
         reads as a ladder of distinct spheres, not a solid band. */
      const size = isGold ? 0.07 : 0.044 + Math.sin(t * Math.PI) * 0.009;
      /* Two strands, diametrically opposite, so the rungs that connect
         them really are the rungs of a double helix. */
      nodes.push({
        x: x, y: y, z: z,
        r: colour[0], g: colour[1], b: colour[2],
        gold: isGold,
        size: size
      });
      nodes.push({
        x: -x, y: y, z: -z,
        r: colour[0], g: colour[1], b: colour[2],
        gold: isGold,
        size: size * 0.86
      });
    }

    const rungs = [];
    const rungEvery = lowPower ? 6 : 10;
    for (let i = 0; i < NODES; i += rungEvery) {
      const a = nodes[i * 2];
      const b = nodes[i * 2 + 1];
      if (!a || !b) continue;
      rungs.push({ a: a, b: b });
    }

    const particleCount = lowPower ? 18 : 34;
    const particles = [];
    for (let i = 0; i < particleCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.4 + Math.random() * 1.6;
      particles.push({
        x: Math.cos(ang) * rad,
        y: (Math.random() - 0.5) * 4.2,
        z: Math.sin(ang) * rad,
        size: 0.018 + Math.random() * 0.026
      });
    }

    const sphere = buildSphere(lowPower ? 6 : 8, lowPower ? 9 : 11);

    return {
      nodes: nodes,
      rungs: rungs,
      particles: particles,
      sphere: sphere,
      verticesPerSphere: sphere.pos.length / 3,
      lowPower: lowPower,
      constants: MODEL,
      palette: PALETTE
    };
  }

  /* --------------------------------------------------------------- camera */
  /**
   * Camera with an adaptive distance so the helix always fits the viewport,
   * whatever the aspect ratio of the canvas is.
   */
  function createCamera(options) {
    const opts = options || {};
    const model = opts.model || createModel({});
    const fov = (model.constants.fov * Math.PI) / 180;
    const halfV = Math.tan(fov / 2);

    const proj = mat4();
    const view = mat4();
    const modelM = mat4();
    const vp = mat4();
    const normalMat = new Float32Array(9);

    let width = 1;
    let height = 1;
    let aspect = 1;
    let focal = 1;
    let eyeZ = 5.6;
    let fitScale = 1;

    /*
     * The camera sits at a fixed distance and the model is scaled to fit.
     * Perspective magnifies whatever is closest to the lens, so the fit is
     * computed from the worst case (the nearest beads) rather than from the
     * centre of the helix.
     */
    function resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      aspect = Math.max(0.2, width / height);
      focal = (height / 2) / halfV;

      const nearest = Math.max(0.5, eyeZ - model.constants.radius);
      const vertExtent = (model.constants.height / 2 + 0.12) * focal / nearest;
      const horizExtent = (model.constants.radius + 0.12) * focal / nearest;
      /* 0.5 leaves a small margin around the helix so the outermost beads
         are never clipped by the edge of the canvas. */
      fitScale = Math.min((height * 0.5) / vertExtent, (width * 0.5) / horizExtent);
      fitScale = Math.max(0.3, Math.min(1.8, fitScale));

      perspective(proj, fov, aspect, 0.1, 100);
      lookAt(view, [0, 0.1, eyeZ], [0, 0, 0], [0, 1, 0]);
    }

    function setTransform(tilt, spin, floatY) {
      compose(modelM, [0, floatY, 0], tilt, spin, fitScale);
      mat3FromMat4(normalMat, modelM);
      multiply(vp, proj, view);
      multiply(vp, vp, modelM);
    }

    /** World-space point -> { x, y (screen px), depth (view space), w } */
    function project(x, y, z) {
      const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
      const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      const cz = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
      const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      const iw = 1 / (cw || 1e-6);
      return {
        x: (cx * iw * 0.5 + 0.5) * width,
        y: (1 - (cy * iw * 0.5 + 0.5)) * height,
        z: cz * iw,
        /* clip.w is the distance to the camera along the view axis and is
           positive for everything in front of it. */
        depth: cw
      };
    }

    /** Radius in pixels of a bead of the given world size at a given depth. */
    function radiusFor(size, depth) {
      return (size * focal) / Math.max(0.05, depth);
    }

    return {
      resize: resize,
      setTransform: setTransform,
      project: project,
      radiusFor: radiusFor,
      normalMatrix: normalMat,
      modelMatrix: modelM,
      get fitScale() { return fitScale; },
      get eyeZ() { return eyeZ; },
      get width() { return width; },
      get height() { return height; }
    };
  }

  /* -------------------------------------------------------------- lighting */
  const LIGHT = [0.45, 0.8, 0.75];

  /**
   * The same lighting model the WebGL fragment shader uses, so both
   * backends shade the scene identically.
   * @param {number[]} n normal in model space
   * @param {number[]} m the 3x3 normal matrix (row major flat array)
   */
  function shade(n, m) {
    const nx = m[0] * n[0] + m[3] * n[1] + m[6] * n[2];
    const ny = m[1] * n[0] + m[4] * n[1] + m[7] * n[2];
    const nz = m[2] * n[0] + m[5] * n[1] + m[8] * n[2];
    const len = Math.hypot(nx, ny, nz) || 1;
    const ux = nx / len, uy = ny / len, uz = nz / len;
    const ll = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2]) || 1;
    const lambert = Math.max((ux * LIGHT[0] + uy * LIGHT[1] + uz * LIGHT[2]) / ll, 0);
    const rim = Math.pow(1 - Math.max(uz, 0), 2.4);
    return { lambert: lambert, rim: rim, value: 0.34 + 0.66 * lambert + 0.45 * rim };
  }

  /* ----------------------------------------------------------------- loop */
  /**
   * Shared animation policy for both backends:
   *  - a bounded playback window (play(ms)) instead of a permanent loop
   *  - a frame-rate cap
   *  - automatic downscale, then freeze, when the device cannot keep up
   */
  function createLoop(render, options) {
    const opts = options || {};
    const lowPower = !!opts.lowPower;
    let running = false;
    let raf = 0;
    let lastFrame = 0;
    let samples = 0;
    let totalCost = 0;
    let playUntil = 0;
    let scale = 1;
    let frameBudget = lowPower ? 1000 / 24 : 1000 / 30;

    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const delta = now - lastFrame;
      if (delta < frameBudget) return;
      lastFrame = now;

      const t0 = performance.now();
      render(now, scale);
      const cost = performance.now() - t0;

      totalCost += cost;
      samples++;
      if (samples >= 4) {
        const avg = totalCost / samples;
        samples = 0;
        totalCost = 0;
        if (avg > 60) {
          /* Too slow for this device: keep the last frame and stop. */
          running = false;
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
          return;
        } else if (avg > 22 && scale > 0.5) {
          scale = 0.5;
          frameBudget = 1000 / 12;
        }
      }

      if (playUntil && now > playUntil) {
        playUntil = 0;
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function start() {
      if (running) return;
      running = true;
      lastFrame = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function play(ms) {
      playUntil = Math.max(playUntil, performance.now() + (ms || 1500));
      start();
    }

    return {
      play: play,
      stop: stop,
      start: start,
      get scale() { return scale; },
      get running() { return running; }
    };
  }

  global.RHCCore = {
    mat4: mat4,
    identity: identity,
    multiply: multiply,
    perspective: perspective,
    lookAt: lookAt,
    compose: compose,
    mat3FromMat4: mat3FromMat4,
    fromTranslation: fromTranslation,
    fromRotationX: fromRotationX,
    fromRotationY: fromRotationY,
    fromScale: fromScale,
    hexToRgb: hexToRgb,
    buildSphere: buildSphere,
    createModel: createModel,
    createCamera: createCamera,
    createLoop: createLoop,
    shade: shade,
    LIGHT: LIGHT,
    PALETTE: PALETTE,
    MODEL: MODEL
  };
})(window);
