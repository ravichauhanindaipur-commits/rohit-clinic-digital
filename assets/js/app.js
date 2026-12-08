/*!
 * Rohit Clinic Digital — application runtime
 * Progressive enhancement: navigation, language, motion, 3D scene and the
 * appointment request flow. Everything degrades gracefully without JS.
 */
(function () {
  "use strict";

  var CFG = window.RHC_CONFIG || {};
  /* Fallbacks keep contact actions working even if the config file fails to load. */
  var FALLBACK_PHONE = "+919621216695";
  var FALLBACK_WHATSAPP = "919621216695";
  var doc = document;
  var root = doc.documentElement;
  var scriptEl = doc.currentScript;
  var baseUrl = (function () {
    try {
      return new URL("../../", scriptEl ? scriptEl.src : location.href).href;
    } catch (e) {
      return location.href;
    }
  })();

  var reduceMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

  /* Diagnostics for the 3D hero: which backend was chosen, whether the WebGL
     path really drew, and whether the fallback had to take over. Read by the
     test suite and by anyone debugging the scene in the console. */
  window.RHC_SCENE = {
    backend: null,
    webglDrew: null,
    fellBack: false,
    lowPower: false
  };

  var finePointer = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)").matches : true;

  /* ===================================================================== */
  /* 1. Contact links are driven by the central configuration              */
  /* ===================================================================== */
  function applyContactLinks() {
    var phone = (CFG.contact && CFG.contact.phone) || FALLBACK_PHONE;
    var wa = (CFG.contact && CFG.contact.whatsapp) || FALLBACK_WHATSAPP;
    var email = (CFG.contact && CFG.contact.email) || "";
    var maps = CFG.maps || {};
    var defaultMsg =
      "Namaste, Rohit Health Care Center se sampark karna hai. Appointment ya jaankari chahiye.";

    var phoneNodes = doc.querySelectorAll("[data-phone-link]");
    for (var i = 0; i < phoneNodes.length; i++) {
      phoneNodes[i].setAttribute("href", "tel:" + phone);
    }

    var waNodes = doc.querySelectorAll("[data-wa-link]");
    for (var j = 0; j < waNodes.length; j++) {
      var msg = waNodes[j].getAttribute("data-wa-text") || defaultMsg;
      waNodes[j].setAttribute("href", "https://wa.me/" + wa + "?text=" + encodeURIComponent(msg));
      waNodes[j].setAttribute("target", "_blank");
      waNodes[j].setAttribute("rel", "noopener noreferrer");
    }

    /* E-mail: only publish it when the clinic has actually supplied one.
       Until then the rows are removed instead of showing a dead link. */
    var mailNodes = doc.querySelectorAll("[data-mail-link]");
    for (var m = 0; m < mailNodes.length; m++) {
      if (email) {
        mailNodes[m].setAttribute("href", "mailto:" + email);
      } else {
        var row = mailNodes[m].closest("[data-optional-email]");
        var target = row || mailNodes[m];
        if (target.parentNode) target.parentNode.removeChild(target);
      }
    }

    /* Maps: use the exact clinic pin when one is configured, otherwise keep
       the honest area search that the page already describes. */
    var mapNodes = doc.querySelectorAll("[data-maps-link]");
    for (var k = 0; k < mapNodes.length; k++) {
      if (maps.pinUrl) {
        mapNodes[k].setAttribute("href", maps.pinUrl);
      } else if (!mapNodes[k].getAttribute("href") || maps.pinUrl === "") {
        mapNodes[k].setAttribute("href", "https://www.google.com/maps/search/?api=1&query=" +
          encodeURIComponent(maps.query || "Market Indaipur, Ambedkar Nagar"));
      }
    }

    var embedNodes = doc.querySelectorAll("[data-maps-embed]");
    for (var e = 0; e < embedNodes.length; e++) {
      if (maps.embedPinUrl) {
        embedNodes[e].setAttribute("src", maps.embedPinUrl);
      }
    }
  }

  /* ===================================================================== */
  /* 2. Bilingual UI (हिन्दी / English)                                     */
  /* ===================================================================== */
  var LANG_KEY = "rhc-lang";

  function currentLang() {
    return root.getAttribute("data-lang") || (CFG.site && CFG.site.defaultLang) || "hi";
  }

  function translateAttributes(lang) {
    var suffix = lang === "en" ? "En" : "Hi";
    var i, nodes, node;

    nodes = doc.querySelectorAll("[data-ph-" + suffix.toLowerCase() + "]");
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      node.setAttribute("placeholder", node.getAttribute("data-ph-" + suffix.toLowerCase()));
    }
    nodes = doc.querySelectorAll("[data-aria-" + suffix.toLowerCase() + "]");
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      node.setAttribute("aria-label", node.getAttribute("data-aria-" + suffix.toLowerCase()));
    }
    nodes = doc.querySelectorAll("[data-title-" + suffix.toLowerCase() + "]");
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      node.setAttribute("title", node.getAttribute("data-title-" + suffix.toLowerCase()));
    }
    nodes = doc.querySelectorAll("[data-alt-" + suffix.toLowerCase() + "]");
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      node.setAttribute("alt", node.getAttribute("data-alt-" + suffix.toLowerCase()));
    }
  }

  function setLang(lang, persist) {
    root.setAttribute("data-lang", lang);
    root.setAttribute("lang", lang === "en" ? "en" : "hi");
    translateAttributes(lang);
    var buttons = doc.querySelectorAll("[data-lang-btn]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", String(buttons[i].getAttribute("data-lang-btn") === lang));
    }
    if (persist) {
      try {
        window.localStorage.setItem(LANG_KEY, lang);
      } catch (e) {
        /* storage unavailable — language still applies for this page view */
      }
    }
  }

  function initLanguage() {
    var stored = null;
    try {
      stored = window.localStorage.getItem(LANG_KEY);
    } catch (e) {
      stored = null;
    }
    var lang = stored || currentLang();
    setLang(lang, false);

    var buttons = doc.querySelectorAll("[data-lang-btn]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function (event) {
        event.preventDefault();
        setLang(this.getAttribute("data-lang-btn"), true);
      });
    }
  }

  /* ===================================================================== */
  /* 3. Sticky header state                                                */
  /* ===================================================================== */
  function initHeader() {
    var header = doc.querySelector("[data-header]");
    if (!header) return;
    var sentinel = doc.querySelector("[data-scroll-sentinel]");
    if (sentinel && typeof window.IntersectionObserver === "function") {
      /* Intersection instead of scrollY: no forced reflow on every frame. */
      var io = new IntersectionObserver(
        function (entries) {
          header.classList.toggle("is-stuck", !entries[0].isIntersecting);
        },
        { threshold: 0 }
      );
      io.observe(sentinel);
      return;
    }
    var ticking = false;
    function update() {
      header.classList.toggle("is-stuck", window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  }

  /* ===================================================================== */
  /* 4. Mobile drawer                                                      */
  /* ===================================================================== */
  function initDrawer() {
    var drawer = doc.querySelector("[data-drawer]");
    var toggle = doc.querySelector("[data-drawer-toggle]");
    var close = doc.querySelector("[data-drawer-close]");
    if (!drawer || !toggle) return;

    var lastFocused = null;

    function open() {
      lastFocused = doc.activeElement;
      drawer.classList.add("is-open");
      drawer.removeAttribute("aria-hidden");
      if ("inert" in drawer) drawer.inert = false;
      doc.body.classList.add("is-locked");
      toggle.setAttribute("aria-expanded", "true");
      var first = drawer.querySelector("a, button");
      if (first) first.focus();
    }

    function shut(returnFocus) {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      if ("inert" in drawer) drawer.inert = true;
      doc.body.classList.remove("is-locked");
      toggle.setAttribute("aria-expanded", "false");
      if (returnFocus && lastFocused && lastFocused.focus) lastFocused.focus();
    }

    toggle.addEventListener("click", function () {
      if (drawer.classList.contains("is-open")) shut(true);
      else open();
    });
    if (close) close.addEventListener("click", function () { shut(true); });

    var links = drawer.querySelectorAll("a");
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener("click", function () { shut(false); });
    }

    doc.addEventListener("keydown", function (event) {
      if (!drawer.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        shut(true);
        return;
      }
      if (event.key !== "Tab") return;
      var focusables = drawer.querySelectorAll("a[href], button:not([disabled])");
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1080 && drawer.classList.contains("is-open")) shut(false);
    });
  }

  /* ===================================================================== */
  /* 5. Scroll reveal + anchor handling                                    */
  /* ===================================================================== */
  function initReveal() {
    var items = doc.querySelectorAll("[data-reveal]");
    if (!items.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      for (var k = 0; k < items.length; k++) items[k].classList.add("is-revealed");
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add("is-revealed");
            io.unobserve(entries[i].target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    /* The stagger is expressed in CSS (nth-child) so no inline style is
       written per element — writing them here triggered a full style
       recalculation for every card. */
    for (var j = 0; j < items.length; j++) io.observe(items[j]);
  }

  function initAnchors() {
    var links = doc.querySelectorAll('a[href^="#"]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener("click", function (event) {
        var id = this.getAttribute("href");
        if (!id || id === "#") return;
        var target = doc.getElementById(id.slice(1));
        if (!target) return;
        event.preventDefault();
        var top = target.getBoundingClientRect().top + window.scrollY - 74;
        window.scrollTo({ top: top, behavior: reduceMotion ? "auto" : "smooth" });
        if (history.replaceState) history.replaceState(null, "", id);
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      });
    }
  }

  /* ===================================================================== */
  /* 6. 3D tilt cards + hero parallax                                       */
  /* ===================================================================== */
  function initTilt() {
    if (reduceMotion || !finePointer) return;
    var cards = doc.querySelectorAll("[data-tilt]");
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        var raf = 0;
        var target = { x: 0, y: 0 };
        card.addEventListener("pointermove", function (event) {
          var rect = card.getBoundingClientRect();
          target.y = (event.clientX - rect.left) / rect.width - 0.5;
          target.x = -((event.clientY - rect.top) / rect.height - 0.5);
          if (!raf) {
            raf = window.requestAnimationFrame(function () {
              card.style.transform =
                "perspective(900px) rotateX(" + (target.x * 7).toFixed(2) +
                "deg) rotateY(" + (target.y * 9).toFixed(2) + "deg) translateZ(0)";
              raf = 0;
            });
          }
        });
        card.addEventListener("pointerleave", function () {
          card.style.transform = "";
        });
      })(cards[i]);
    }
  }

  function initHeroParallax() {
    var stage = doc.querySelector("[data-hero-stage]");
    if (!stage || reduceMotion || !finePointer) return;
    var photo = stage.querySelector(".hero__photo");
    var chips = stage.querySelectorAll(".hero__glass");
    var raf = 0;
    var px = 0;
    var py = 0;

    stage.addEventListener("pointermove", function (event) {
      var rect = stage.getBoundingClientRect();
      px = (event.clientX - rect.left) / rect.width - 0.5;
      py = (event.clientY - rect.top) / rect.height - 0.5;
      if (!raf) {
        raf = window.requestAnimationFrame(function () {
          if (photo) {
            photo.style.transform =
              "translate3d(" + (px * -14).toFixed(2) + "px," + (py * -10).toFixed(2) + "px,40px)";
          }
          for (var i = 0; i < chips.length; i++) {
            chips[i].style.setProperty("--px", (px * (i === 0 ? 18 : -18)).toFixed(2) + "px");
            chips[i].style.setProperty("--py", (py * (i === 0 ? 14 : -14)).toFixed(2) + "px");
          }
          raf = 0;
        });
      }
    });
    stage.addEventListener("pointerleave", function () {
      if (photo) photo.style.transform = "translateZ(40px)";
      for (var i = 0; i < chips.length; i++) {
        chips[i].style.setProperty("--px", "0px");
        chips[i].style.setProperty("--py", "0px");
      }
    });
  }

  /* ===================================================================== */
  /* 7. 3D scene                                                            */
  /* ===================================================================== */
  /*
   * The hero scene has two interchangeable backends that share the same
   * model, camera and lighting:
   *   - scene3d.js : WebGL, used whenever the GPU path works
   *   - scene2d.js : Canvas 2D, used on constrained devices and whenever the
   *                  WebGL implementation turns out to be broken
   * The WebGL path is verified with a single pixel read-back right after the
   * first frame; if the implementation renders nothing (common with
   * software or blocklisted drivers) the Canvas backend takes over so the
   * hero never shows an empty area.
   */
  function sceneScriptUrl(name) {
    return new URL(name, scriptEl ? scriptEl.src : baseUrl + "assets/js/app.js").href;
  }

  function loadScript(url, done) {
    var s = doc.createElement("script");
    s.src = url;
    s.async = true;
    s.onload = function () { done(true); };
    s.onerror = function () { done(false); };
    doc.head.appendChild(s);
  }

  /*
   * WebGL support check on a throwaway canvas.
   *
   * A canvas can only ever hold one context type, so the hero canvas must
   * not be given a WebGL context before we know the WebGL path works. The
   * probe renders one triangle on a 32x32 canvas and reads it back: some
   * drivers create a context but never put anything on screen.
   */
  function webglWorks() {
    var probe = doc.createElement("canvas");
    probe.width = 32;
    probe.height = 32;
    var gl = null;
    try {
      gl = probe.getContext("webgl", { antialias: false, depth: false })
        || probe.getContext("experimental-webgl");
    } catch (err) {
      return false;
    }
    if (!gl) return false;

    var rendered = false;
    try {
      var vs = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(vs, "attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }");
      gl.compileShader(vs);
      var fs = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fs, "precision mediump float; void main(){ gl_FragColor = vec4(1.0,1.0,1.0,1.0); }");
      gl.compileShader(fs);
      if (gl.getShaderParameter(vs, gl.COMPILE_STATUS) && gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
        var program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.useProgram(program);
          var buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.8, -0.8, 0.8, -0.8, 0, 0.8]), gl.STATIC_DRAW);
          var loc = gl.getAttribLocation(program, "p");
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          gl.viewport(0, 0, 32, 32);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.finish();
          var px = new Uint8Array(4);
          gl.readPixels(16, 16, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          rendered = px[3] > 4;
        }
      }
    } catch (err) {
      rendered = false;
    }
    /* release the probe context: browsers only allow a handful at a time */
    try {
      var lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    } catch (err) {
      /* ignore */
    }
    return rendered;
  }

  function attachSceneInteraction(canvas, scene) {
    if (!scene || !scene.play) return;
    /* The backends already honour prefers-reduced-motion: they draw a single
       composed frame and never start the loop. Without this guard the pointer
       handlers below would still replay the animation, so a visitor who asked
       for reduced motion would get the moving scene anyway. The frame stays
       on screen; only the motion is withheld. */
    if (reduceMotion) return;
    var stage = canvas.closest("[data-hero-stage]") || canvas.parentNode;
    if (!stage) return;
    var last = 0;
    var replay = function (event) {
      var now = event.timeStamp || 0;
      if (now - last < 140) return;
      last = now;
      scene.play(900);
    };
    stage.addEventListener("pointermove", replay, { passive: true });
    stage.addEventListener("pointerdown", replay, { passive: true });
    stage.addEventListener("touchstart", replay, { passive: true });
  }

  /*
   * A canvas element can only ever hold one kind of context: once a WebGL
   * context has been created on it, asking for a 2D context returns null
   * and the canvas is unusable for the 2D backend.
   *
   * The hero canvas is therefore replaced by an identical fresh element
   * whenever the WebGL path has to be abandoned, so the 2D fallback can
   * always take over. The copy keeps the class, the attributes and the
   * inline style of the original.
   */
  function replaceCanvas(original) {
    var next = doc.createElement("canvas");
    for (var i = 0; i < original.attributes.length; i++) {
      var attr = original.attributes[i];
      next.setAttribute(attr.name, attr.value);
    }
    var style = original.getAttribute("style");
    if (style) next.setAttribute("style", style);
    if (original.parentNode) original.parentNode.replaceChild(next, original);
    return next;
  }

  /*
   * Releases a WebGL context so the browser can hand the slot to another
   * page. Browsers only keep a handful of live contexts alive, and a
   * replaced canvas would otherwise hold one for nothing.
   */
  function releaseContext(gl) {
    if (!gl) return;
    try {
      var lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    } catch (err) {
      /* ignore */
    }
  }

  /*
   * Confirms that the WebGL path really put something on the canvas.
   *
   * A driver can hand out a context, compile the shaders and accept every
   * draw call without ever putting a pixel on screen. Reading the drawing
   * buffer back is the only reliable way to tell. The read has to happen
   * in the same task as the draw, while the buffer is still intact.
   */
  function webglPainted(gl, canvas) {
    try {
      if (!gl || gl.isContextLost()) return false;
      var w = canvas.width;
      var h = canvas.height;
      if (!w || !h) return false;
      var pixels = new Uint8Array(w * h * 4);
      gl.finish();
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      /* Any pixel with a visible alpha means the scene reached the screen. */
      for (var i = 3; i < pixels.length; i += 4) {
        if (pixels[i] > 8) return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  function startSceneBackend(canvas, backend, gl) {
    var factory = backend === "webgl" ? window.RHC3D : window.RHC2D;
    if (!factory) return false;
    var scene = factory.init(canvas, {
      lowPower: lowPowerDevice(),
      gl: gl || undefined
    });
    if (!scene) return false;

    if (backend === "webgl") {
      /* Render one frame synchronously and read it back: some drivers
         create a context but never put anything on screen. */
      var painted = false;
      try {
        scene.draw(performance.now());
        painted = webglPainted(gl || canvas.getContext("webgl"), canvas);
      } catch (err) {
        painted = false;
      }
      window.RHC_SCENE.webglDrew = painted;
      if (!painted) {
        scene.stop();
        return false;
      }
    }

    canvas.classList.add("is-live");
    /* Records which backend actually draws, so the state of the scene can be
       read from the DOM (and asserted by the tests). */
    canvas.setAttribute("data-scene-backend", backend);
    window.RHC_SCENE.backend = backend;
    attachSceneInteraction(canvas, scene);
    return true;
  }

  function lowPowerDevice() {
    if (navigator.deviceMemory && navigator.deviceMemory <= 4) return true;
    if (window.innerWidth < 640) return true;
    return false;
  }

  function initScene() {
    var canvas = doc.querySelector("[data-scene]");
    if (!canvas) return;
    window.RHC_SCENE.lowPower = lowPowerDevice();

    loadScript(sceneScriptUrl("scene-core.js"), function (ok) {
      if (!ok || !window.RHCCore) return;

      var forced = (CFG.sceneBackend || "auto").toLowerCase();
      var useWebGL = false;
      var gl = null;
      if (forced === "2d") {
        loadScript(sceneScriptUrl("scene2d.js"), function (loaded) {
          if (loaded) startSceneBackend(canvas, "2d");
        });
        return;
      }
      if (window.WebGLRenderingContext &&
          (forced === "webgl" || (!lowPowerDevice() && webglWorks()))) {
        try {
          /* The context is premultiplied (the default) and the renderer
             writes premultiplied colour, so the browser composites the
             canvas over the page exactly once. */
          gl = canvas.getContext("webgl", { alpha: true, antialias: true, depth: true })
            || canvas.getContext("experimental-webgl");
        } catch (err) {
          gl = null;
        }
        useWebGL = !!gl;
      }

      if (useWebGL) {
        loadScript(sceneScriptUrl("scene3d.js"), function (loaded) {
          if (loaded && startSceneBackend(canvas, "webgl", gl)) return;
          /* WebGL did not deliver anything — fall back to the 2D backend.
             The canvas already owns a WebGL context, so it is replaced by a
             fresh element that can hand out a 2D context. */
          releaseContext(gl);
          window.RHC_SCENE.fellBack = true;
          canvas = replaceCanvas(canvas);
          loadScript(sceneScriptUrl("scene2d.js"), function (ok2) {
            if (ok2) startSceneBackend(canvas, "2d");
          });
        });
        return;
      }

      loadScript(sceneScriptUrl("scene2d.js"), function (loaded) {
        if (loaded) startSceneBackend(canvas, "2d");
      });
    });
  }

  /* ===================================================================== */
  /* 8. Appointment request flow                                           */
  /* ===================================================================== */
  function initAppointment() {
    var form = doc.querySelector("[data-appointment-form]");
    if (!form) return;

    var statusBox = doc.querySelector("[data-form-status]");
    var openedAt = Date.now();

    var FIELD = {
      patientName: {
        hi: "कृपया अपना पूरा नाम लिखें।",
        en: "Please enter your full name."
      },
      patientPhone: {
        hi: "कृपया 10 अंकों का सही मोबाइल नंबर लिखें।",
        en: "Please enter a valid 10-digit mobile number."
      },
      visitDate: {
        hi: "पिछली तारीख चुनना संभव नहीं है। आगे की तारीख चुनें।",
        en: "That date has already passed. Please choose an upcoming date."
      },
      reason: {
        hi: "कारण 500 अक्षरों से कम रखें।",
        en: "Please keep the reason under 500 characters."
      }
    };

    function setFieldError(name, message) {
      var wrapper = form.querySelector('[data-field="' + name + '"]');
      if (!wrapper) return;
      var input = wrapper.querySelector("input, select, textarea");
      var error = wrapper.querySelector("[data-error]");
      if (message) {
        wrapper.classList.add("has-error");
        if (input) {
          input.setAttribute("aria-invalid", "true");
          if (error) input.setAttribute("aria-describedby", error.id);
        }
        if (error) error.textContent = message;
      } else {
        wrapper.classList.remove("has-error");
        if (input) input.removeAttribute("aria-invalid");
        if (error) error.textContent = "";
      }
    }

    function clearErrors() {
      var keys = Object.keys(FIELD);
      for (var i = 0; i < keys.length; i++) setFieldError(keys[i], "");
    }

    function normalisePhone(raw) {
      var digits = String(raw || "").replace(/[^0-9]/g, "");
      if (digits.length === 12 && digits.indexOf("91") === 0) digits = digits.slice(2);
      else if (digits.length === 11 && digits.charAt(0) === "0") digits = digits.slice(1);
      return digits;
    }

    function todayISO() {
      var now = new Date();
      return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    }

    var dateInput = form.querySelector('[name="visitDate"]');
    if (dateInput) {
      dateInput.min = todayISO();
      var max = new Date();
      max.setFullYear(max.getFullYear() + 1);
      dateInput.max = max.toISOString().slice(0, 10);
    }

    function status(kind, title, body) {
      if (!statusBox) return;
      statusBox.className = "form-status is-visible form-status--" + kind;
      var icon = statusBox.querySelector("[data-status-icon]");
      if (icon) {
        icon.innerHTML =
          kind === "ok"
            ? '<path d="M20 6 9 17l-5-5"/>'
            : kind === "err"
            ? '<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/>'
            : kind === "warn"
            ? '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>'
            : '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>';
      }
      var t = statusBox.querySelector("[data-status-title]");
      var b = statusBox.querySelector("[data-status-body]");
      if (t) t.innerHTML = title;
      if (b) b.innerHTML = body;
      statusBox.setAttribute("tabindex", "-1");
      statusBox.focus({ preventScroll: false });
    }

    function reference() {
      var stamp = Date.now().toString(36).toUpperCase().slice(-4);
      var rand = Math.floor(Math.random() * 1296)
        .toString(36)
        .toUpperCase()
        .padStart(2, "0");
      return "RHC-" + stamp + rand;
    }

    function collect() {
      var data = {
        name: (form.querySelector('[name="patientName"]') || {}).value || "",
        phone: (form.querySelector('[name="patientPhone"]') || {}).value || "",
        date: (form.querySelector('[name="visitDate"]') || {}).value || "",
        time: (form.querySelector('[name="visitTime"]') || {}).value || "",
        reason: (form.querySelector('[name="reason"]') || {}).value || ""
      };
      data.name = data.name.trim();
      data.phone = data.phone.trim();
      data.reason = data.reason.trim();
      return data;
    }

    function buildMessage(d, ref) {
      var lines = [
        "नमस्ते Rohit Health Care Center, अपॉइंटमेंट अनुरोध (संदर्भ: " + ref + ")",
        "नाम: " + (d.name || "—"),
        "मोबाइल: " + (d.phone || "—"),
        "पसंदीदा तारीख: " + (d.date || "तय नहीं"),
        "पसंदीदा समय: " + (d.time || "तय नहीं"),
        "संक्षिप्त कारण: " + (d.reason || "नहीं बताया"),
        "",
        "Hello Rohit Health Care Center, appointment request (Ref: " + ref + ")",
        "Name: " + (d.name || "—"),
        "Mobile: " + (d.phone || "—"),
        "Preferred date: " + (d.date || "To be decided"),
        "Preferred time: " + (d.time || "To be decided"),
        "Reason: " + (d.reason || "Not specified"),
        "",
        "कृपया उपलब्धता की पुष्टि करें। Please confirm availability."
      ];
      return lines.join("\n");
    }

    function openWhatsApp(d, ref) {
      var wa = (CFG.contact && CFG.contact.whatsapp) || FALLBACK_WHATSAPP;
      var url = "https://wa.me/" + wa + "?text=" + encodeURIComponent(buildMessage(d, ref));
      var win = window.open(url, "_blank", "noopener,noreferrer");
      if (!win) {
        var link = doc.createElement("a");
        link.href = url;
        link.rel = "noopener noreferrer";
        link.target = "_blank";
        link.className = "btn btn-wa btn-sm";
        link.textContent = "WhatsApp खोलें / Open WhatsApp";
        if (statusBox) statusBox.appendChild(link);
      }
    }

    function postToEndpoint(payload, ref) {
      var endpoint = CFG.bookingEndpoint;
      if (!endpoint) return Promise.resolve(null);
      var headers = { "Content-Type": "application/json", Accept: "application/json" };
      if (CFG.bookingToken) headers.Authorization = "Bearer " + CFG.bookingToken;
      return fetch(endpoint, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error("Request failed with status " + res.status);
          return res;
        })
        .catch(function (err) {
          throw err;
        });
    }

    var awaitingWhatsApp = false;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors();

      var lang = currentLang();
      var trap = form.querySelector('[name="website"]');
      if (trap && trap.value) {
        status(
          "err",
          lang === "en" ? "Request not sent" : "अनुरोध नहीं भेजा जा सका",
          lang === "en"
            ? "Please reload the page and try again."
            : "कृपया पेज दोबारा लोड करें और फिर प्रयास करें।"
        );
        return;
      }

      var d = collect();
      var invalid = false;

      if (d.name.length < 2) {
        setFieldError("patientName", FIELD.patientName[lang]);
        invalid = true;
      }
      var digits = normalisePhone(d.phone);
      if (!/^[6-9]\d{9}$/.test(digits)) {
        setFieldError("patientPhone", FIELD.patientPhone[lang]);
        invalid = true;
      }
      if (d.date) {
        var chosen = new Date(d.date + "T00:00:00");
        var t0 = new Date(todayISO() + "T00:00:00");
        if (chosen < t0) {
          setFieldError("visitDate", FIELD.visitDate[lang]);
          invalid = true;
        }
      }
      if (d.reason.length > 500) {
        setFieldError("reason", FIELD.reason[lang]);
        invalid = true;
      }

      if (invalid) {
        var firstError = form.querySelector(".has-error input, .has-error select, .has-error textarea");
        if (firstError) firstError.focus();
        status(
          "err",
          lang === "en" ? "Please check the highlighted fields" : "कृपया चिह्नित फ़ील्ड जाँचें",
          lang === "en" ? "Some details are missing or invalid." : "कुछ जानकारी अधूरी या गलत है।"
        );
        return;
      }

      var ref = reference();
      var payload = {
        reference: ref,
        name: d.name,
        phone: "+91" + digits,
        preferredDate: d.date || null,
        preferredTime: d.time || null,
        reason: d.reason || null,
        source: location.pathname,
        submittedAt: new Date().toISOString()
      };

      var submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      status(
        "info",
        lang === "en" ? "Sending your request…" : "आपका अनुरोध भेजा जा रहा है…",
        lang === "en" ? "Please wait a moment." : "कृपया कुछ देर प्रतीक्षा करें।"
      );

      if (CFG.bookingEndpoint) {
        postToEndpoint(payload, ref)
          .then(function () {
            if (submitBtn) submitBtn.disabled = false;
            status(
              "ok",
              lang === "en"
                ? "Request received (Ref: " + ref + ")"
                : "अनुरोध दर्ज हो गया (संदर्भ: " + ref + ")",
              lang === "en"
                ? "The clinic will confirm your slot by WhatsApp or phone. This page does not confirm the appointment by itself."
                : "क्लिनिक WhatsApp या फोन द्वारा आपका समय पुष्टि करेगा। केवल इस पेज से समय पक्का नहीं होता।"
            );
            form.reset();
            if (dateInput) dateInput.min = todayISO();
          })
          .catch(function () {
            if (submitBtn) submitBtn.disabled = false;
            status(
              "warn",
              lang === "en" ? "Could not reach the clinic system" : "क्लिनिक सिस्टम से संपर्क नहीं हो सका",
              lang === "en"
                ? "Use WhatsApp or call directly — both are available below."
                : "WhatsApp या फोन का उपयोग करें — दोनों नीचे उपलब्ध हैं।"
            );
            openWhatsApp(d, ref);
          });
        return;
      }

      // WhatsApp hand-off (no server configured).
      if (submitBtn) submitBtn.disabled = false;
      status(
        "info",
        lang === "en" ? "WhatsApp is opening…" : "WhatsApp खुल रहा है…",
        lang === "en"
          ? "Press <strong>Send</strong> inside WhatsApp to actually send the message. Nothing is sent automatically."
          : "संदेश भेजने के लिए WhatsApp में <strong>Send</strong> दबाएँ। संदेश अपने आप नहीं भेजा जाता।"
      );
      openWhatsApp(d, ref);
      awaitingWhatsApp = true;
      window.setTimeout(function () {
        if (!awaitingWhatsApp) return;
        awaitingWhatsApp = false;
        status(
          "warn",
          lang === "en" ? "Did the message go through?" : "क्या संदेश भेजा गया?",
          lang === "en"
            ? "If you pressed Send, the clinic has your details. Please call to confirm the exact time."
            : "यदि आपने Send दबा दिया है, तो क्लिनिक के पास आपकी जानकारी है। समय पक्का करने के लिए फोन करें।"
        );
      }, 12000);
    });

    var copyBtn = doc.querySelector("[data-copy-details]");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var d = collect();
        var lang = currentLang();
        var text = buildMessage(d, "RHC-" + (d.name ? d.name.replace(/\s+/g, " ").slice(0, 12) : "REQUEST"));
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            function () {
              status(
                "ok",
                lang === "en" ? "Details copied" : "जानकारी कॉपी हो गई",
                lang === "en"
                  ? "Paste it into WhatsApp yourself — this keeps your details out of the web address."
                  : "इसे खुद WhatsApp में पेस्ट करें — इससे आपकी जानकारी वेब पते में नहीं जाती।"
              );
            },
            function () {
              status("warn", lang === "en" ? "Copy failed" : "कॉपी नहीं हो सका", "");
            }
          );
        }
      });
    }
  }

  /* ===================================================================== */
  /* 9. Boot                                                                */
  /* ===================================================================== */
  function initYear() {
    var year = String(new Date().getFullYear());
    var nodes = doc.querySelectorAll("#year");
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = year;
  }

  function boot() {
    applyContactLinks();
    initYear();
    initLanguage();
    initHeader();
    initDrawer();
    initAnchors();
    initAppointment();
    /* Scroll reveal, 3D tilt and the WebGL scene are all deferred until
       after load so they never compete with the critical rendering path. */
    function startEnhancements() {
      var idle = window.requestIdleCallback
        ? function (fn) { return window.requestIdleCallback(fn, { timeout: 2500 }); }
        : function (fn) { return window.setTimeout(fn, 400); };
      idle(function () {
        initReveal();
        initTilt();
        initHeroParallax();
      });
      idle(function () { initScene(); });
    }
    if (doc.readyState === "complete") startEnhancements();
    else window.addEventListener("load", startEnhancements, { once: true });
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
