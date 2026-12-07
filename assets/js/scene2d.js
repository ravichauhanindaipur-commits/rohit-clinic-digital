/*!
 * Rohit Clinic Digital — Canvas 2D backend for the hero scene.
 *
 * The WebGL path is the preferred one, but plenty of real devices ship a
 * broken, blocklisted or software-only WebGL implementation. This backend
 * draws exactly the same model with the same camera and the same lighting
 * model, using pre-rendered sphere sprites, so the hero always shows the
 * 3D composition instead of an empty area.
 *
 * It is also the path used on constrained devices, where it is cheaper
 * than a software WebGL context.
 */
(function (global) {
  "use strict";

  var SPRITE_SIZE = 72;
  var SHADE_LEVELS = 12;

  function rgba(c, a) {
    return "rgba(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," +
      Math.round(c[2] * 255) + "," + a + ")";
  }

  function shadeColour(c, k) {
    /* k > 1 lightens, k < 1 darkens */
    return [
      Math.max(0, Math.min(1, c[0] * k)),
      Math.max(0, Math.min(1, c[1] * k)),
      Math.max(0, Math.min(1, c[2] * k))
    ];
  }

  function buildSprites(core, model) {
    var families = {
      teal: core.hexToRgb(core.PALETTE.tealA),
      gold: core.hexToRgb(core.PALETTE.gold)
    };
    var sprites = { teal: [], gold: [] };

    for (var fam in families) {
      if (!Object.prototype.hasOwnProperty.call(families, fam)) continue;
      var base = families[fam];
      for (var i = 0; i < SHADE_LEVELS; i++) {
        var k = 0.45 + (i / (SHADE_LEVELS - 1)) * 1.15;
        var c = shadeColour(base, k);
        var cv = document.createElement("canvas");
        cv.width = SPRITE_SIZE;
        cv.height = SPRITE_SIZE;
        var ctx = cv.getContext("2d");
        var r = SPRITE_SIZE / 2;
        var g = ctx.createRadialGradient(r * 0.72, r * 0.64, r * 0.06, r, r, r);
        g.addColorStop(0, rgba(shadeColour(c, 1.85), 1));
        g.addColorStop(0.22, rgba(shadeColour(c, 1.18), 1));
        g.addColorStop(0.58, rgba(c, 1));
        g.addColorStop(0.86, rgba(shadeColour(c, 0.5), 1));
        g.addColorStop(1, rgba(shadeColour(c, 0.26), 1));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(r, r, r, 0, Math.PI * 2);
        ctx.fill();
        sprites[fam][i] = cv;
      }
    }
    return sprites;
  }

  function initScene(canvas, options) {
    if (!global.RHCCore) return null;
    var opts = options || {};
    var core = global.RHCCore;

    var ctx = opts.ctx || canvas.getContext("2d");
    if (!ctx) return null;

    var lowPower = !!opts.lowPower;
    var model = core.createModel({ lowPower: lowPower });
    var camera = core.createCamera({ model: model });
    var sprites = buildSprites(core, model);

    var needsResize = true;
    var dpr = 1;
    /* The scale the canvas is currently drawn at. When the shared loop
       reduces the scale to protect a slow device, the drawing buffer has to
       be rebuilt at the new size. */
    var currentScale = 1;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5) * currentScale;
      var cw = Math.max(1, Math.round(rect.width * dpr));
      var ch = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      camera.resize(rect.width, rect.height);
      needsResize = false;
    }

    function draw(time) {
      if (needsResize) resize();
      var w = canvas.width;
      var h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.scale(dpr, dpr);

      var t = time * 0.001;
      var spin = t * 0.26;
      var tilt = -0.16 + Math.sin(t * 0.32) * 0.05;
      var floatY = Math.sin(t * 0.55) * 0.07;
      camera.setTransform(tilt, spin, floatY);

      var m = camera.normalMatrix;
      var viewW = camera.width;
      var viewH = camera.height;

      /* --- connective rungs ------------------------------------------- */
      ctx.lineCap = "round";
      for (var i = 0; i < model.rungs.length; i++) {
        var a = model.rungs[i].a;
        var b = model.rungs[i].b;
        var pa = camera.project(a.x, a.y + floatY, a.z);
        var pb = camera.project(b.x, b.y + floatY, b.z);
        var depth = (pa.depth + pb.depth) / 2;
        var alpha = Math.max(0, Math.min(0.45, 0.45 * (2.6 / Math.max(0.6, depth))));
        ctx.strokeStyle = rgba([a.r, a.g, a.b], alpha);
        ctx.lineWidth = Math.max(1, camera.radiusFor(a.size, depth) * 0.35);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      /* --- depth particles --------------------------------------------- */
      for (var p = 0; p < model.particles.length; p++) {
        var pt = model.particles[p];
        var pp = camera.project(pt.x, pt.y + floatY, pt.z);
        var pr = camera.radiusFor(pt.size, pp.depth);
        var pAlpha = Math.max(0, Math.min(0.4, 0.4 * (2.6 / Math.max(0.6, pp.depth))));
        ctx.fillStyle = rgba([0.42, 0.85, 0.78], pAlpha);
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, Math.max(0.6, pr), 0, Math.PI * 2);
        ctx.fill();
      }

      /* --- beads, painted back to front -------------------------------- */
      var beads = [];
      for (var n = 0; n < model.nodes.length; n++) {
        var node = model.nodes[n];
        var sp = camera.project(node.x, node.y + floatY, node.z);
        var shade = core.shade([0, 0, 1], m);
        beads.push({
          x: sp.x,
          y: sp.y,
          depth: sp.depth,
          radius: camera.radiusFor(node.size, sp.depth),
          gold: node.gold,
          level: Math.max(0, Math.min(SHADE_LEVELS - 1,
            Math.round(shade.value * (SHADE_LEVELS - 1))))
        });
      }
      beads.sort(function (p1, p2) { return p2.depth - p1.depth; });

      for (var k = 0; k < beads.length; k++) {
        var bead = beads[k];
        if (bead.radius <= 0.2) continue;
        var sprite = sprites[bead.gold ? "gold" : "teal"][bead.level];
        var fade = Math.max(0, Math.min(1, 2.6 / Math.max(0.6, bead.depth)));
        ctx.globalAlpha = 0.35 + 0.65 * fade;
        ctx.drawImage(
          sprite,
          bead.x - bead.radius,
          bead.y - bead.radius,
          bead.radius * 2,
          bead.radius * 2
        );
      }
      ctx.globalAlpha = 1;

      /* --- soft halo behind the helix ---------------------------------- */
      var glow = ctx.createRadialGradient(viewW / 2, viewH / 2, 0, viewW / 2, viewH / 2, viewW * 0.46);
      glow.addColorStop(0, "rgba(16,161,150,0.16)");
      glow.addColorStop(0.55, "rgba(16,161,150,0.05)");
      glow.addColorStop(1, "rgba(16,161,150,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.restore();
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

    var reduced = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

    if (reduced) {
      draw(performance.now());
    } else if (lowPower) {
      /* Constrained devices get a short entrance animation and then stop;
         the scene replays when the visitor touches the hero. */
      loop.play(1800);
    } else {
      loop.play(2600);
    }

    if (typeof window.IntersectionObserver === "function") {
      var io = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting && !reduced && !document.hidden) loop.play(1800);
          else loop.stop();
        },
        { threshold: 0.01 }
      );
      io.observe(canvas);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) loop.stop();
      else if (!reduced) loop.play(1200);
    });
    window.addEventListener("resize", function () { needsResize = true; }, { passive: true });

    return {
      draw: draw,
      stop: loop.stop,
      start: loop.start,
      play: loop.play,
      rebuild: function () {},
      backend: "2d"
    };
  }

  global.RHC2D = { init: initScene };
})(window);
