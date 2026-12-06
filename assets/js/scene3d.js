/*!
 * Rohit Clinic Digital — 3D hero scene
 * Dependency-free WebGL renderer: a slowly rotating medical double helix with
 * connective rungs, a pulsing core and depth particles.
 *
 * Design goals: tiny payload, no third-party CDN, graceful degradation.
 * - If WebGL is unavailable the CSS fallback orb (rendered underneath the
 *   canvas) stays visible instead.
 * - The render loop pauses when the canvas is off-screen or the tab is hidden.
 * - If the GPU resets the context, the scene is rebuilt on restore.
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

  /* --------------------------------------------------------------- shaders */
  const VERT = [
    "attribute vec3 aPos;",
    "attribute vec3 aNormal;",
    "attribute vec3 aColor;",
    "uniform mat4 uMVP;",
    "uniform mat3 uNormalMat;",
    "varying vec3 vNormal;",
    "varying vec3 vColor;",
    "varying float vHeight;",
    "void main() {",
    "  vNormal = uNormalMat * aNormal;",
    "  vColor = aColor;",
    "  vHeight = aPos.y;",
    "  gl_Position = uMVP * vec4(aPos, 1.0);",
    "}"
  ].join("\n");

  const FRAG = [
    "precision mediump float;",
    "varying vec3 vNormal;",
    "varying vec3 vColor;",
    "varying float vHeight;",
    "uniform vec3 uTint;",
    "uniform float uOpacity;",
    "uniform float uGlow;",
    "void main() {",
    "  vec3 n = normalize(vNormal);",
    "  vec3 l = normalize(vec3(0.45, 0.8, 0.75));",
    "  float lambert = max(dot(n, l), 0.0);",
    "  float rim = pow(1.0 - max(dot(n, vec3(0.0, 0.0, 1.0)), 0.0), 2.4);",
    "  float depth = smoothstep(-1.8, 1.8, vHeight);",
    "  vec3 base = vColor * uTint;",
    "  vec3 col = base * (0.34 + 0.66 * lambert);",
    "  col += vec3(0.45, 0.95, 0.88) * rim * 0.45;",
    "  col += base * uGlow * (0.35 + 0.65 * depth);",
    "  gl_FragColor = vec4(col, uOpacity);",
    "}"
  ].join("\n");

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
        const nx = st * Math.cos(phi);
        const ny = ct;
        const nz = st * Math.sin(phi);
        const step = (2 * Math.PI) / lonSeg;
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

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  /* ----------------------------------------------------------------- scene */
  function initScene(canvas, options) {
    const opts = options || {};
    let gl = opts.gl || null;
    if (!gl) {
      try {
        gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: true, premultipliedAlpha: true })
          || canvas.getContext("experimental-webgl", { alpha: true, antialias: true });
      } catch (err) {
        gl = null;
      }
    }
    if (!gl) return null;

    const lowPower = !!opts.lowPower;
    const reduced = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

    /* --- GL resources (rebuilt after a context restore) ------------------ */
    let program = null;
    let attrPos = 0, attrNormal = 0, attrColor = 0;
    let uMVP = null, uNormalMat = null, uTint = null, uOpacity = null, uGlow = null;
    let mergedBuf = null, mergedNrmBuf = null, mergedColBuf = null;
    let mergedCount = 0;
    let lineBuf = null, lineColBuf = null, partBuf = null, partColBuf = null;
    let nodes = [];
    const RADIUS_C = 1.15;
    const HEIGHT_C = 3.2;
    let linePositions = [];
    let particleCount = 0;

    const proj = mat4();
    const view = mat4();
    const model = mat4();
    const mvp = mat4();
    const normalMat = new Float32Array(9);

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    function setup() {
      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) throw new Error("shader compilation failed");

      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error("program link failed");
      }
      gl.useProgram(program);

      attrPos = gl.getAttribLocation(program, "aPos");
      attrNormal = gl.getAttribLocation(program, "aNormal");
      attrColor = gl.getAttribLocation(program, "aColor");
      uMVP = gl.getUniformLocation(program, "uMVP");
      uNormalMat = gl.getUniformLocation(program, "uNormalMat");
      uTint = gl.getUniformLocation(program, "uTint");
      uOpacity = gl.getUniformLocation(program, "uOpacity");
      uGlow = gl.getUniformLocation(program, "uGlow");

      const sphere = buildSphere(lowPower ? 6 : 8, lowPower ? 9 : 11);
      const vertsPerSphere = sphere.pos.length / 3;

      /* helix nodes */
      const NODES = lowPower ? 18 : 26;
      const RADIUS = RADIUS_C;
      const HEIGHT = HEIGHT_C;
      const STEP = 0.46;
      const tealA = hexToRgb("#10a196");
      const tealB = hexToRgb("#7ed9cf");
      const gold = hexToRgb("#e9bc63");

      nodes = [];
      for (let i = 0; i < NODES; i++) {
        const t = i / (NODES - 1);
        const y = -HEIGHT / 2 + t * HEIGHT;
        const a = t * (NODES - 1) * STEP;
        const x = Math.cos(a) * RADIUS;
        const z = Math.sin(a) * RADIUS;
        const mixT = Math.min(1, Math.max(0, (t - 0.15) / 0.7));
        const c1 = [
          tealA[0] + (tealB[0] - tealA[0]) * mixT,
          tealA[1] + (tealB[1] - tealA[1]) * mixT,
          tealA[2] + (tealB[2] - tealA[2]) * mixT
        ];
        const isGold = i % 13 === 4;
        const col = isGold ? gold : c1;
        const size = isGold ? 0.165 : 0.13 + Math.sin(t * Math.PI) * 0.022;
        nodes.push({ x, y, z, col, size });
        nodes.push({ x: -x, y, z: -z, col, size: size * 0.86 });
      }

      /* Merge every bead into a single buffer: one draw call for the whole
         helix instead of one per bead. */
      const mergedPos = new Float32Array(nodes.length * vertsPerSphere * 3);
      const mergedNrm = new Float32Array(nodes.length * vertsPerSphere * 3);
      const mergedCol = new Float32Array(nodes.length * vertsPerSphere * 3);
      let w = 0;
      for (let n = 0; n < nodes.length; n++) {
        const node = nodes[n];
        for (let v = 0; v < vertsPerSphere; v++) {
          const o = v * 3;
          mergedPos[w] = node.x + sphere.pos[o] * node.size;
          mergedPos[w + 1] = node.y + sphere.pos[o + 1] * node.size;
          mergedPos[w + 2] = node.z + sphere.pos[o + 2] * node.size;
          mergedNrm[w] = sphere.nrm[o];
          mergedNrm[w + 1] = sphere.nrm[o + 1];
          mergedNrm[w + 2] = sphere.nrm[o + 2];
          mergedCol[w] = node.col[0];
          mergedCol[w + 1] = node.col[1];
          mergedCol[w + 2] = node.col[2];
          w += 3;
        }
      }
      mergedCount = nodes.length * vertsPerSphere;

      mergedBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mergedBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mergedPos, gl.STATIC_DRAW);
      mergedNrmBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mergedNrmBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mergedNrm, gl.STATIC_DRAW);
      mergedColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mergedColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mergedCol, gl.STATIC_DRAW);

      /* rungs */
      const linePos = [];
      const lineCol = [];
      for (let i = 0; i < NODES; i += 3) {
        const a = nodes[i * 2];
        const b = nodes[i * 2 + 1];
        if (!a || !b) continue;
        linePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        lineCol.push(a.col[0], a.col[1], a.col[2], b.col[0], b.col[1], b.col[2]);
      }
      linePositions = linePos;
      lineBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(linePos), gl.STATIC_DRAW);
      lineColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineCol), gl.STATIC_DRAW);

      /* particles */
      particleCount = lowPower ? 18 : 34;
      const partPos = new Float32Array(particleCount * 3);
      const partCol = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 1.4 + Math.random() * 1.6;
        partPos[i * 3] = Math.cos(ang) * rad;
        partPos[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
        partPos[i * 3 + 2] = Math.sin(ang) * rad;
        const w = Math.random();
        partCol[i * 3] = 0.42 + w * 0.4;
        partCol[i * 3 + 1] = 0.85 + w * 0.15;
        partCol[i * 3 + 2] = 0.78 + w * 0.18;
      }
      partBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
      gl.bufferData(gl.ARRAY_BUFFER, partPos, gl.STATIC_DRAW);
      partColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, partCol, gl.STATIC_DRAW);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }

    /* --- sizing ---------------------------------------------------------
       The canvas box is measured only when it can have changed — reading
       getBoundingClientRect() every frame forces a synchronous reflow. */
    let viewW = 1;
    let viewH = 1;
    let needsResize = true;
    let renderScale = 1;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      viewW = Math.max(1, rect.width);
      viewH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.25) * renderScale;
      const cw = Math.round(viewW * dpr);
      const ch = Math.round(viewH * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, cw, ch);
      needsResize = false;
    }

    function bindAttribs(posBuf, colBuf, normalBufRef) {
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(attrPos);
      gl.vertexAttribPointer(attrPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
      gl.enableVertexAttribArray(attrColor);
      gl.vertexAttribPointer(attrColor, 3, gl.FLOAT, false, 0, 0);
      if (normalBufRef && attrNormal >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, normalBufRef);
        gl.enableVertexAttribArray(attrNormal);
        gl.vertexAttribPointer(attrNormal, 3, gl.FLOAT, false, 0, 0);
      }
    }

    /* --- frame ---------------------------------------------------------- */
    function draw(time) {
      if (!program || gl.isContextLost()) return;
      if (needsResize) resize();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = Math.max(0.2, viewW / viewH);
      const fov = (42 * Math.PI) / 180;
      const halfV = Math.tan(fov / 2);
      /* Adaptive camera distance: the helix always fits, whatever the aspect
         ratio of the canvas is. */
      const need = Math.max(HEIGHT_C / 2 + 0.35, (RADIUS_C + 0.3) / aspect);
      const eyeZ = Math.max(5.0, need / halfV);
      perspective(proj, fov, aspect, 0.1, 100);
      lookAt(view, [0, 0.1, eyeZ], [0, 0, 0], [0, 1, 0]);

      const t = time * 0.001;
      const spin = t * 0.26;
      const tilt = -0.16 + Math.sin(t * 0.32) * 0.05;
      const floatY = Math.sin(t * 0.55) * 0.07;

      /* one rigid transform for beads, rungs and particles */
      compose(model, [0, floatY, 0], tilt, spin, 1);
      mat3FromMat4(normalMat, model);
      gl.uniformMatrix3fv(uNormalMat, false, normalMat);
      multiply(mvp, proj, view);
      multiply(mvp, mvp, model);
      gl.uniformMatrix4fv(uMVP, false, mvp);

      /* rungs */
      gl.uniform1f(uOpacity, 0.42);
      gl.uniform1f(uGlow, 0.2);
      gl.uniform3f(uTint, 1, 1, 1);
      bindAttribs(lineBuf, lineColBuf);
      gl.drawArrays(gl.LINES, 0, linePositions.length / 3);

      /* particles */
      gl.uniform1f(uOpacity, 0.32);
      gl.uniform1f(uGlow, 0.6);
      bindAttribs(partBuf, partColBuf);
      gl.drawArrays(gl.POINTS, 0, particleCount);

      /* the whole helix is one rigid transform, so every bead is drawn in a
         single call instead of one call per bead */
      gl.uniform1f(uOpacity, 0.95);
      gl.uniform1f(uGlow, 0.32);
      gl.uniform3f(uTint, 1, 1, 1);
      bindAttribs(mergedBuf, mergedColBuf, mergedNrmBuf);
      gl.drawArrays(gl.TRIANGLES, 0, mergedCount);
    }

    /* --- loop ----------------------------------------------------------- */
    let raf = 0;
    let running = false;
    let visible = true;
    const start = performance.now();

    /* Cap the frame rate: a 3D accent does not need 60 fps and the cap
       roughly halves the main-thread cost on mid-range devices.

       The loop also watches its own frame pacing. If the device cannot keep
       up, the scene first drops to a lower resolution and frame rate and
       then freezes on a single composed frame, so the 3D accent can never
       compromise the responsiveness of the page. */
    let frameBudget = lowPower ? 1000 / 24 : 1000 / 30;
    let lastFrame = 0;
    let samples = 0;
    let totalTime = 0;
    let frames = 0;
    let playUntil = 0;

    /* play(ms) runs the animation for a bounded window. At idle the scene
       keeps its last composed frame, so it costs nothing between
       interactions. */
    function play(ms) {
      playUntil = Math.max(playUntil, performance.now() + (ms || 1500));
      startLoop();
    }

    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const delta = now - lastFrame;
      if (delta < frameBudget) return;
      lastFrame = now;

      /* The cost of the draw call itself is the honest signal: on a device
         that cannot rasterise the scene the call blocks, and we can react
         immediately instead of guessing from the device model. */
      const t0 = performance.now();
      draw(now);
      const cost = performance.now() - t0;
      frames++;
      totalTime += cost;
      samples++;

      if (samples >= 4) {
        const avg = totalTime / samples;
        samples = 0;
        totalTime = 0;
        if (avg > 60) {
          /* Too slow for this device: keep the composed frame and stop. */
          stopLoop();
          return;
        } else if (avg > 22 && renderScale > 0.5) {
          renderScale = 0.5;
          frameBudget = 1000 / 12;
          needsResize = true;
        }
      }

      if (playUntil && now > playUntil) {
        playUntil = 0;
        stopLoop();
      }
    }
    function startLoop() {
      if (running || reduced) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }
    function stopLoop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    try {
      setup();
    } catch (err) {
      return null;
    }

    if (reduced) {
      draw(start);
    } else if (lowPower) {
      /* Constrained devices get the composed frame without a running
         animation: the 3D depth stays, the main thread stays free, and the
         CSS accent behind it carries the motion. */
      renderScale = 0.75;
      needsResize = true;
      draw(start);
    } else {
      play(2600);
    }

    if (typeof window.IntersectionObserver === "function") {
      const io = new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting;
          if (visible && !reduced && !lowPower && !document.hidden) play(1800);
          else stopLoop();
        },
        { threshold: 0.01 }
      );
      io.observe(canvas);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopLoop();
      else if (visible && !reduced && !lowPower) play(1200);
    });
    window.addEventListener("resize", function () { needsResize = true; }, { passive: true });

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      stopLoop();
      /* Fall back to the CSS orb underneath the canvas. */
      if (canvas.classList) canvas.classList.remove("is-live");
    });

    canvas.addEventListener("webglcontextrestored", function () {
      try {
        setup();
        if (canvas.classList) canvas.classList.add("is-live");
        if (visible && !reduced && !document.hidden) startLoop();
        else if (reduced) draw(performance.now());
      } catch (err) {
        stopLoop();
      }
    });

    return {
      draw: draw,
      stop: stopLoop,
      start: startLoop,
      play: play,
      rebuild: setup
    };
  }

  global.RHC3D = { init: initScene };
})(window);
