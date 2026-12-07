/*!
 * Rohit Clinic Digital — WebGL backend for the hero scene.
 *
 * Draws the shared scene model (see scene-core.js) with a single draw call
 * for the helix, one for the rungs and one for the particles. The renderer
 * measures the cost of its own draw calls and drops to a lower resolution,
 * then freezes, if the device cannot keep up.
 */
(function (global) {
  "use strict";

  var VERT = [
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

  var FRAG = [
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
    /* Premultiplied output: the canvas is composited over the page with
       premultipliedAlpha, so the colour has to carry its own alpha and the
       blending function must be (ONE, ONE_MINUS_SRC_ALPHA). */
    "  gl_FragColor = vec4(col * uOpacity, uOpacity);",
    "}"
  ].join("\n");

  function initScene(canvas, options) {
    if (!global.RHCCore) return null;
    var opts = options || {};
    var core = global.RHCCore;

    var gl = opts.gl || null;
    if (!gl) {
      try {
        /* premultipliedAlpha matches the premultiplied fragment output and
           the (ONE, ONE_MINUS_SRC_ALPHA) blending used below. */
        gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: true, premultipliedAlpha: true })
          || canvas.getContext("experimental-webgl", { alpha: true, antialias: true });
      } catch (err) {
        gl = null;
      }
    }
    if (!gl) return null;

    var lowPower = !!opts.lowPower;
    var model = core.createModel({ lowPower: lowPower });
    var camera = core.createCamera({ model: model });

    var program = null;
    var attrPos = 0, attrNormal = 0, attrColor = 0;
    var uMVP = null, uNormalMat = null, uTint = null, uOpacity = null, uGlow = null;
    var mergedBuf = null, mergedNrmBuf = null, mergedColBuf = null;
    var mergedCount = 0;
    var lineBuf = null, lineColBuf = null, lineVertices = 0;
    var partBuf = null, partColBuf = null, particleCount = 0;

    var proj = core.mat4();
    var view = core.mat4();
    var modelM = core.mat4();
    var mvp = core.mat4();
    var normalMat = new Float32Array(9);

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    function setup() {
      var vs = compile(gl.VERTEX_SHADER, VERT);
      var fs = compile(gl.FRAGMENT_SHADER, FRAG);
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

      /* One merged buffer holds every bead: the whole helix is a single
         rigid transform, so it is drawn in one call. */
      var verts = model.verticesPerSphere;
      var mergedPos = new Float32Array(model.nodes.length * verts * 3);
      var mergedNrm = new Float32Array(model.nodes.length * verts * 3);
      var mergedCol = new Float32Array(model.nodes.length * verts * 3);
      var w = 0;
      for (var n = 0; n < model.nodes.length; n++) {
        var node = model.nodes[n];
        for (var v = 0; v < verts; v++) {
          var o = v * 3;
          mergedPos[w] = node.x + model.sphere.pos[o] * node.size;
          mergedPos[w + 1] = node.y + model.sphere.pos[o + 1] * node.size;
          mergedPos[w + 2] = node.z + model.sphere.pos[o + 2] * node.size;
          mergedNrm[w] = model.sphere.nrm[o];
          mergedNrm[w + 1] = model.sphere.nrm[o + 1];
          mergedNrm[w + 2] = model.sphere.nrm[o + 2];
          mergedCol[w] = node.r;
          mergedCol[w + 1] = node.g;
          mergedCol[w + 2] = node.b;
          w += 3;
        }
      }
      mergedCount = model.nodes.length * verts;

      mergedBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mergedBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mergedPos, gl.STATIC_DRAW);
      mergedNrmBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mergedNrmBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mergedNrm, gl.STATIC_DRAW);
      mergedColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mergedColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mergedCol, gl.STATIC_DRAW);

      var linePos = [];
      var lineCol = [];
      for (var i = 0; i < model.rungs.length; i++) {
        var a = model.rungs[i].a;
        var b = model.rungs[i].b;
        linePos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        lineCol.push(a.r, a.g, a.b, b.r, b.g, b.b);
      }
      lineVertices = linePos.length / 3;
      lineBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(linePos), gl.STATIC_DRAW);
      lineColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineCol), gl.STATIC_DRAW);

      var partPos = new Float32Array(model.particles.length * 3);
      var partCol = new Float32Array(model.particles.length * 3);
      for (var p = 0; p < model.particles.length; p++) {
        var pt = model.particles[p];
        partPos[p * 3] = pt.x;
        partPos[p * 3 + 1] = pt.y;
        partPos[p * 3 + 2] = pt.z;
        partCol[p * 3] = 0.42;
        partCol[p * 3 + 1] = 0.85;
        partCol[p * 3 + 2] = 0.78;
      }
      particleCount = model.particles.length;
      partBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
      gl.bufferData(gl.ARRAY_BUFFER, partPos, gl.STATIC_DRAW);
      partColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, partCol, gl.STATIC_DRAW);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      /* Premultiplied-alpha blending, matching the fragment shader. */
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }

    var needsResize = true;
    /* The scale the canvas is currently drawn at. When the shared loop
       reduces the scale to protect a slow device, the drawing buffer has to
       be rebuilt at the new size. */
    var currentScale = 1;

    /* Keeps the drawing buffer, the camera and the view/projection matrices
       in sync. Called on the first frame and whenever the canvas changes. */
    function resize() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.25) * currentScale;
      var cw = Math.max(1, Math.round(rect.width * dpr));
      var ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, cw, ch);

      camera.resize(rect.width, rect.height);
      var aspect = Math.max(0.2, camera.width / Math.max(1, camera.height));
      core.perspective(proj, (model.constants.fov * Math.PI) / 180, aspect, 0.1, 100);
      core.lookAt(view, [0, 0.1, camera.eyeZ], [0, 0, 0], [0, 1, 0]);
      needsResize = false;
    }

    function bindAttribs(posBuf, colBuf, nrmBuf) {
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(attrPos);
      gl.vertexAttribPointer(attrPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
      gl.enableVertexAttribArray(attrColor);
      gl.vertexAttribPointer(attrColor, 3, gl.FLOAT, false, 0, 0);
      if (nrmBuf && attrNormal >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, nrmBuf);
        gl.enableVertexAttribArray(attrNormal);
        gl.vertexAttribPointer(attrNormal, 3, gl.FLOAT, false, 0, 0);
      }
    }

    function draw(time) {
      if (!program || gl.isContextLost()) return;
      if (needsResize) resize();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      var t = time * 0.001;
      var spin = t * 0.26;
      var tilt = -0.16 + Math.sin(t * 0.32) * 0.05;
      var floatY = Math.sin(t * 0.55) * 0.07;

      core.compose(modelM, [0, floatY, 0], tilt, spin, camera.fitScale);
      core.mat3FromMat4(normalMat, modelM);
      core.multiply(mvp, proj, view);
      core.multiply(mvp, mvp, modelM);
      gl.uniformMatrix4fv(uMVP, false, mvp);
      gl.uniformMatrix3fv(uNormalMat, false, normalMat);

      gl.uniform1f(uOpacity, 0.42);
      gl.uniform1f(uGlow, 0.2);
      gl.uniform3f(uTint, 1, 1, 1);
      bindAttribs(lineBuf, lineColBuf);
      gl.drawArrays(gl.LINES, 0, lineVertices);

      gl.uniform1f(uOpacity, 0.32);
      gl.uniform1f(uGlow, 0.6);
      bindAttribs(partBuf, partColBuf);
      gl.drawArrays(gl.POINTS, 0, particleCount);

      gl.uniform1f(uOpacity, 0.95);
      gl.uniform1f(uGlow, 0.32);
      gl.uniform3f(uTint, 1, 1, 1);
      bindAttribs(mergedBuf, mergedColBuf, mergedNrmBuf);
      gl.drawArrays(gl.TRIANGLES, 0, mergedCount);
    }

    var loop = core.createLoop(function (now, scale) {
      /* The shared loop lowers the scale when the device cannot keep up;
         the canvas is rebuilt at the new size before the next frame. */
      if (typeof scale === "number" && scale !== currentScale) {
        currentScale = scale;
        needsResize = true;
      }
      draw(now);
    }, { lowPower: lowPower });

    try {
      setup();
    } catch (err) {
      return null;
    }

    var reduced = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

    if (reduced) {
      draw(performance.now());
    } else if (lowPower) {
      loop.play(1800);
    } else {
      loop.play(2600);
    }

    if (typeof window.IntersectionObserver === "function") {
      var io = new IntersectionObserver(
        function (entries) {
          var visible = entries[0].isIntersecting;
          if (visible && !reduced && !lowPower && !document.hidden) loop.play(1800);
          else loop.stop();
        },
        { threshold: 0.01 }
      );
      io.observe(canvas);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) loop.stop();
      else if (!reduced && !lowPower) loop.play(1200);
    });
    window.addEventListener("resize", function () {
      needsResize = true;
    }, { passive: true });

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      loop.stop();
      if (canvas.classList) canvas.classList.remove("is-live");
    });

    canvas.addEventListener("webglcontextrestored", function () {
      try {
        setup();
        needsResize = true;
        if (canvas.classList) canvas.classList.add("is-live");
        loop.play(1600);
      } catch (err) {
        loop.stop();
      }
    });

    return {
      draw: draw,
      stop: loop.stop,
      start: loop.start,
      play: loop.play,
      rebuild: setup,
      backend: "webgl"
    };
  }

  global.RHC3D = { init: initScene };
})(window);
