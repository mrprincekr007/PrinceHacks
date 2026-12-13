const __atlasOnHidden = (type, handler, options) => {
  if (type !== "pagehide") {
    window.addEventListener(type, handler, options);
    return;
  }
  const wrapped = (event) => {
    window.removeEventListener("pagehide", wrapped);
    window.removeEventListener("atlas:pagehide", wrapped);
    handler(event);
  };
  window.addEventListener("pagehide", wrapped);
  window.addEventListener("atlas:pagehide", wrapped);
};
window.__atlasPageInits = window.__atlasPageInits || [];
(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const LITE = "(max-width: 1023px), (hover: none) and (pointer: coarse)";
  const isLite = () => win.matchMedia(LITE).matches;
  const isReduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smoothstep = (a, b, v) => {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const escapeAttr = (v) =>
    String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const bezierEase = (() => {
    const p1x = 0.16;
    const p1y = 1;
    const p2x = 0.3;
    const p2y = 1;
    const curveX = (t) => 3 * p1x * t * (1 - t) ** 2 + 3 * p2x * t * t * (1 - t) + t ** 3;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (curveX(mid) < x) lo = mid;
        else hi = mid;
      }
      const t = (lo + hi) / 2;
      return 3 * p1y * t * (1 - t) ** 2 + 3 * p2y * t * t * (1 - t) + t ** 3;
    };
  })();

  const wordChars = (word, typed = false) => [...word].map((c) => ({ c, typed }));

  function initRotatingWord(el) {
    const once = el.hasAttribute("data-once");
    const founder = !!el.closest(".fd");
    const cta = !!el.closest(".bc");
    const slot = el.closest(".rw-slot");
    const ghosts = slot ? Array.from(slot.querySelectorAll(".rw-ghost")) : [];
    const words = ghosts.length
      ? ghosts.map((g) => g.textContent.trim())
      : ["Launch.", "Website.", "App.", "SaaS.", "Launch."];
    if (!words.length) return;
    const reducedIndex = once ? 4 : founder ? 1 : 2;
    const soft = () => doc.documentElement.classList.contains("perf-lite");
    const staticMode = soft() ? !once : isReduced();
    const start = cta ? "cta" : founder ? "now" : "hero";
    const text = el.querySelector(".rw-text");
    if (!text) return;
    const inner = text.parentElement;
    const hl = el.querySelector(".rw-hl");

    const paint = (chars) => {
      text.innerHTML = chars
        .map(
          (item) =>
            `<span class="${item.typed ? "rw-ch rw-typed" : "rw-ch"}" data-c="${escapeAttr(item.c)}"></span>`,
        )
        .join("");
    };

    if (staticMode) paint(wordChars(words[reducedIndex]));

    if (once && !soft()) {
      const heroLine = el.closest(".hero-l2");
      if (heroLine) {
        el.dataset.flip = "";
        let current = 0;
        let target = 0;
        let lastTime = 0;
        let ghostWidth = -1;
        let animations = [];
        let first = true;
        const observer = new ResizeObserver(() => {
          const width = inner.offsetWidth;
          if (!target) {
            el.style.width = width + "px";
            current = target = width;
            return;
          }
          if (width === target) return;
          const time = performance.now();
          const from = current + (target - current) * bezierEase((time - lastTime) / 300);
          if (ghostWidth < 0 && hl) ghostWidth = hl.offsetWidth - el.offsetWidth;
          animations.forEach((a) => a.cancel());
          el.style.width = width + "px";
          current = from;
          target = width;
          lastTime = time;
          const options = { duration: 300, easing: "cubic-bezier(0.16, 1, 0.3, 1)" };
          animations = [
            heroLine.animate(
              [
                { transform: `translateX(${((width - from) / 2).toFixed(2)}px)` },
                { transform: "translateX(0)" },
              ],
              options,
            ),
          ];
          if (hl) {
            animations.push(
              hl.animate(
                [
                  {
                    transform: `scaleX(${((from + ghostWidth) / (width + ghostWidth)).toFixed(4)})`,
                  },
                  { transform: "scaleX(1)" },
                ],
                options,
              ),
            );
          }
          first = false;
        });
        observer.observe(inner);
        void first;
      }
    } else {
      const observer = new ResizeObserver(() => {
        el.style.width = inner.offsetWidth + "px";
      });
      observer.observe(inner);
    }

    const skip = (soft() ? !once : isReduced()) || words.length < 2;
    if (skip) return;

    let stopped = false;
    let timer = 0;
    let visible = true;
    let started = false;
    let index = 0;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);
    const sleep = (ms) => new Promise((resolve) => (timer = win.setTimeout(resolve, ms)));
    const setLit = (lit) => {
      if (lit) el.dataset.lit = "true";
      else delete el.dataset.lit;
    };

    const run = async () => {
      if (started) return;
      started = true;
      await sleep(once ? 1500 : 2000);
      if (start === "hero" && !win.__heroTyping) {
        win.__heroTyping = true;
        win.dispatchEvent(new Event("atlas:hero-typing"));
      }
      while (!stopped) {
        while ((!visible || doc.hidden) && !stopped) await sleep(200);
        if (stopped) return;
        const from = words[index];
        const to = words[(index + 1) % words.length];
        setLit(false);
        for (let i = [...from].length - 1; i >= 0 && !stopped; i--) {
          await sleep(once ? 30 : 45);
          paint(wordChars([...from].slice(0, i).join("")));
        }
        await sleep(once ? 150 : 260);
        const typed = wordChars(to, true);
        for (let i = 1; i <= typed.length && !stopped; i++) {
          await sleep(once ? 45 : 70);
          paint(typed.slice(0, i));
        }
        setLit(true);
        index = (index + 1) % words.length;
        if (once && index === words.length - 1) {
          el.dataset.done = "";
          await sleep(220);
          return;
        }
        await sleep(2000);
      }
    };

    if (start === "now") {
      run();
    } else if (start === "cta") {
      if (win.__ctaReady) run();
      else win.addEventListener("atlas:cta-ready", run, { once: true });
    } else if (win.__heroReady) {
      run();
    } else {
      win.addEventListener("atlas:hero-ready", run, { once: true });
    }
    __atlasOnHidden("pagehide", () => {
      stopped = true;
      win.clearTimeout(timer);
      io.disconnect();
    });
  }

  Array.from(doc.querySelectorAll(".rw")).forEach(initRotatingWord);
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const scriptSrc = doc.currentScript && doc.currentScript.src;
  const assetRoot = scriptSrc ? new URL("../", scriptSrc) : new URL("/assets/", win.location.href);
  const LITE = "(max-width: 1023px), (hover: none) and (pointer: coarse)";
  const isLite = () => win.matchMedia(LITE).matches;
  const isReduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const curveTable = [1.41, 1.29, 1.157, 1.03, 0.95, 0.9, 0.86, 0.84, 0.83];
  const curveMax = curveTable[0];
  const smoothstep = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const fadeAt = (pos, small) => (small ? smoothstep(0.25, 1, Math.abs(pos)) : smoothstep(2.2, 3, Math.abs(pos)));
  const curve = (value) => {
    const v = Math.min(Math.abs(value), curveTable.length - 2);
    const i = Math.floor(v);
    const t = v - i;
    const at = (idx) => curveTable[Math.abs(idx)] ?? curveTable[curveTable.length - 1];
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    return (
      0.5 *
      (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)
    );
  };

  const rows = Array.from(doc.querySelectorAll(".hero-row-flow"));
  rows.forEach((row) => {
    const cards = Array.from(row.querySelectorAll(".hero-card"));
    if (!cards.length) return;
    const mq640 = win.matchMedia("(max-width: 640px)");

    if (doc.documentElement.classList.contains("perf-lite")) {
      if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const count = cards.length;
      const positions = cards.map((card) => Number(card.dataset.pos));
      const lazyImages = cards.map((card) => card.querySelector("img[loading=lazy]"));
      cards.forEach((card) => {
        const img = card.querySelector("img");
        if (!img || card.dataset.pos === "0") return;
        const ready = () => img.setAttribute("data-in", "");
        if (img.complete && img.naturalWidth) ready();
        else img.addEventListener("load", ready, { once: true });
      });
      let animations = [];
      let frameDuration = 0;
      let playback = 0;
      let built = false;
      let shown = false;
      let visible = true;
      let rafId = 0;
      let lastWidth = 0;
      let readyTimer = 0;
      let sideTimer = 0;

      const currentTime = () => (animations[0] ? Number(animations[0].currentTime ?? 0) || 0 : 0);

      const build = () => {
        const at = currentTime();
        animations.forEach((a) => a.cancel());
        const small = mq640.matches;
        frameDuration = (small ? 3.5 : 2.5) * 1000;
        const width = (cards[0].offsetWidth || 0) + 11;
        lastWidth = cards[0].offsetWidth || 0;
        const steps = 4 * count;
        const track = [];
        const faces = [];
        const opacity = [];
        for (let i = 0; i <= steps; i++) {
          const pos = count / 2 - (i / steps) * count;
          const scale = curve(pos) / curveMax;
          track.push({
            transform: `translate3d(${(pos * width).toFixed(2)}px,0,0) scaleY(${scale.toFixed(4)})`,
          });
          faces.push({ transform: `scaleY(${(1 / scale).toFixed(4)})` });
          opacity.push({ opacity: Math.round(100 * fadeAt(pos, small)) / 100 });
        }
        animations = [];
        cards.forEach((card, i) => {
          const options = {
            duration: count * frameDuration,
            iterations: Infinity,
            delay: -(count / 2 - positions[i]) * frameDuration,
            easing: "linear",
          };
          animations.push(card.animate(track, options));
          const face = card.querySelector(".hero-face");
          if (face) animations.push(face.animate(faces, options));
          card.querySelectorAll(".hf").forEach((hf) => animations.push(hf.animate(opacity, options)));
        });
        animations.forEach((a) => {
          a.currentTime = at;
          a.playbackRate = playback || 1;
          if (!(shown && visible && playback)) a.pause();
        });
        built = true;
      };

      const sync = () => {
        const run = shown && visible && !doc.hidden;
        animations.forEach((a) => (run ? a.play() : a.pause()));
      };

      const start = () => {
        build();
        shown = true;
        const t0 = performance.now();
        playback = 0.001;
        animations.forEach((a) => (a.playbackRate = playback));
        sync();
        const tick = () => {
          const p = Math.min(1, (performance.now() - t0) / 1200);
          playback = Math.max(0.001, p * p * (3 - 2 * p));
          animations.forEach((a) => (a.playbackRate = playback));
          if (p < 1) rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      };

      const scheduleStart = () => {
        readyTimer = win.setTimeout(start, 1000);
      };
      if (win.__heroReady) scheduleStart();
      else win.addEventListener("atlas:hero-ready", scheduleStart, { once: true });

      const observer = new ResizeObserver(() => {
        if (!built) return;
        const width = cards[0].offsetWidth || 0;
        if (width !== lastWidth) build();
      });
      observer.observe(row);
      const rebuild = () => {
        if (built) build();
      };
      mq640.addEventListener("change", rebuild);

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      io.observe(row);
      doc.addEventListener("visibilitychange", sync);

      sideTimer = win.setInterval(() => {
        if (!(shown && visible && !doc.hidden)) return;
        const at = currentTime() / frameDuration;
        cards.forEach((card, i) => {
          let pos = (((positions[i] - at) % count) + count) % count;
          if (pos >= count / 2) pos -= count;
          const img = lazyImages[i];
          if (img && Math.abs(pos) < 4.6) {
            img.loading = "eager";
            lazyImages[i] = null;
          }
          const side = pos < 0 ? "l" : "r";
          if (card.dataset.side !== side) card.dataset.side = side;
        });
      }, 400);

      __atlasOnHidden("pagehide", () => {
        win.clearTimeout(readyTimer);
        win.clearInterval(sideTimer);
        cancelAnimationFrame(rafId);
        io.disconnect();
        observer.disconnect();
        mq640.removeEventListener("change", rebuild);
        doc.removeEventListener("visibilitychange", sync);
        animations.forEach((a) => a.cancel());
      });
      return;
    }

    if (isReduced()) return;

    const count = cards.length;
    const positions = cards.map((card) => Number(card.dataset.pos));
    const lazyImages = cards.map((card) => card.querySelector("img[loading=lazy]"));
    let animations = [];
    let frameDuration = 0;
    let width = 0;
    let built = false;
    let shown = false;
    let enabled = false;
    let mode = "manual";
    let offset = 0;
    let intro = 0;
    let speed = 1;
    let targetSpeed = 1;
    let velocity = 0;
    let lastFrame = 0;
    let lastAutoSpeed = null;
    let rafId = 0;
    let buildTimer = 0;
    let readyTimer = 0;
    let sideTimer = 0;
    let lastWidth = 0;
    let lastTouchX = 0;
    let lastScrollY = win.scrollY;
    let lastScrollTime = performance.now();

    const currentTime = () => (mode === "auto" && animations[0] ? Number(animations[0].currentTime ?? 0) || offset : offset);

    const build = () => {
      const at = animations.length ? currentTime() : 1000 * count * (mq640.matches ? 3500 : 2500);
      animations.forEach((a) => a.cancel());
      const small = mq640.matches;
      frameDuration = (small ? 3.5 : 2.5) * 1000;
      width = (cards[0].offsetWidth || 0) + 11;
      lastWidth = cards[0].offsetWidth || 0;
      const steps = 8 * count;
      const track = [];
      const faces = [];
      const opacity = [];
      for (let i = 0; i <= steps; i++) {
        const pos = count / 2 - (i / steps) * count;
        const scale = curve(pos) / curveMax;
        track.push({
          transform: `translate3d(${(pos * width).toFixed(2)}px,0,0) scaleY(${scale.toFixed(4)})`,
        });
        faces.push({ transform: `scaleY(${(1 / scale).toFixed(4)})` });
        opacity.push({ opacity: Math.round(50 * fadeAt(pos, small)) / 50 });
      }
      animations = [];
      offset = at;
      mode = "manual";
      cards.forEach((card, i) => {
        const options = {
          duration: count * frameDuration,
          iterations: Infinity,
          delay: -(count / 2 - positions[i]) * frameDuration,
          easing: "linear",
        };
        const own = [card.animate(track, options)];
        const face = card.querySelector(".hero-face");
        if (face) own.push(face.animate(faces, options));
        card.querySelectorAll(".hf").forEach((hf) => own.push(hf.animate(opacity, options)));
        own.forEach((a) => {
          a.pause();
          a.currentTime = offset;
          animations.push(a);
        });
      });
      built = true;
    };

    const pauseAll = () => {
      if (mode === "auto") offset = currentTime();
      mode = "manual";
      animations.forEach((a) => {
        if (a.playState !== "paused") a.pause();
      });
    };

    const isActive = () => enabled && shown && !doc.hidden;
    const sync = () => {
      if (!isActive()) pauseAll();
      kick();
    };

    const driver = (ts) => {
      rafId = 0;
      if (!isActive() || !animations.length) {
        pauseAll();
        lastFrame = 0;
        return;
      }
      const dt = lastFrame ? Math.min(0.05, (ts - lastFrame) / 1000) : 0;
      lastFrame = ts;
      intro = Math.min(1, intro + dt / 1.2);
      speed += (targetSpeed - speed) * Math.min(1, 4 * dt);
      velocity *= Math.pow(0.04, dt);
      if (Math.abs(velocity) < 0.002) velocity = 0;
      if (Math.abs(speed - targetSpeed) < 0.002) speed = targetSpeed;
      const rate = 1 / (mq640.matches ? 3.5 : 2.5);
      const delta = intro * intro * (3 - 2 * intro) * speed + velocity / rate;
      if (intro < 1 || speed !== targetSpeed || velocity !== 0) {
        pauseAll();
        offset += delta * dt * 1000;
        animations.forEach((a) => (a.currentTime = offset));
        rafId = requestAnimationFrame(driver);
        return;
      }
      if (mode !== "auto" || lastAutoSpeed !== delta) {
        const at = currentTime();
        animations.forEach((a) => {
          a.currentTime = at;
          a.playbackRate = delta;
          a.play();
        });
        mode = "auto";
        lastAutoSpeed = delta;
      }
      lastFrame = 0;
    };

    const kick = () => {
      if (!rafId && enabled) rafId = requestAnimationFrame(driver);
    };

    const finishBuild = () => {
      if (!built) build();
      enabled = true;
      kick();
    };

    const onTyping = () => {
      win.clearTimeout(buildTimer);
      buildTimer = win.setTimeout(finishBuild, 500);
    };
    const onReady = () => {
      win.clearTimeout(readyTimer);
      readyTimer = win.setTimeout(finishBuild, 3000);
    };
    if (win.__heroTyping) onTyping();
    else win.addEventListener("atlas:hero-typing", onTyping, { once: true });
    if (win.__heroReady) onReady();
    else win.addEventListener("atlas:hero-ready", onReady, { once: true });

    const observer = new ResizeObserver(() => {
      if (!built) return;
      const next = cards[0].offsetWidth || 0;
      if (next !== lastWidth) build();
    });
    observer.observe(row);
    const rebuild = () => {
      if (built) build();
    };
    mq640.addEventListener("change", rebuild);

    const io = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      sync();
    });
    io.observe(row);

    const onScroll = () => {
      const time = performance.now();
      const y = win.scrollY;
      const pxPerMs = (y - lastScrollY) / Math.max(8, time - lastScrollTime);
      lastScrollY = y;
      lastScrollTime = time;
      if (width) {
        velocity = Math.max(-3, Math.min(6, velocity + ((1000 * pxPerMs * 0.35) / width) * 0.25));
      }
      kick();
    };
    const onTouchStart = (event) => {
      lastTouchX = event.touches[0].clientX;
    };
    const onTouchMove = (event) => {
      const x = event.touches[0].clientX;
      if (width) velocity = Math.max(-4, Math.min(6, velocity + ((lastTouchX - x) / width) * 2.5));
      lastTouchX = x;
      kick();
    };
    const onEnter = () => {
      targetSpeed = 0.2;
      kick();
    };
    const onLeave = () => {
      targetSpeed = 1;
      kick();
    };
    const onVisibility = () => sync();

    win.addEventListener("scroll", onScroll, { passive: true });
    row.addEventListener("touchstart", onTouchStart, { passive: true });
    row.addEventListener("touchmove", onTouchMove, { passive: true });
    row.addEventListener("pointerenter", onEnter);
    row.addEventListener("pointerleave", onLeave);
    doc.addEventListener("visibilitychange", onVisibility);

    sideTimer = win.setInterval(() => {
      if (!(isActive() && built)) return;
      const at = currentTime() / frameDuration;
      cards.forEach((card, i) => {
        let pos = (((positions[i] - at) % count) + count) % count;
        if (pos >= count / 2) pos -= count;
        const img = lazyImages[i];
        if (img && Math.abs(pos) < 4.6) {
          img.loading = "eager";
          lazyImages[i] = null;
        }
        const side = pos < 0 ? "l" : "r";
        if (card.dataset.side !== side) card.dataset.side = side;
      });
    }, 400);

    __atlasOnHidden("pagehide", () => {
      win.clearTimeout(buildTimer);
      win.clearTimeout(readyTimer);
      win.clearInterval(sideTimer);
      cancelAnimationFrame(rafId);
      win.removeEventListener("scroll", onScroll);
      row.removeEventListener("touchstart", onTouchStart);
      row.removeEventListener("touchmove", onTouchMove);
      row.removeEventListener("pointerenter", onEnter);
      row.removeEventListener("pointerleave", onLeave);
      doc.removeEventListener("visibilitychange", onVisibility);
      mq640.removeEventListener("change", rebuild);
      io.disconnect();
      observer.disconnect();
      animations.forEach((a) => a.cancel());
    });
  });
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const reduced = () => win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const liteOrReduced = () => doc.documentElement.classList.contains("perf-lite") || reduced();

  Array.from(doc.querySelectorAll(".marquee")).forEach((marquee) => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        marquee.querySelectorAll("img[loading=lazy]").forEach((img) => {
          img.loading = "eager";
        });
        observer.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(marquee);
  });

  Array.from(doc.querySelectorAll("ul")).forEach((list) => {
    if (!list.querySelector(":scope > .fc-item")) return;
    if (reduced()) return;
    const items = Array.from(list.children);
    const touchOpen = win.matchMedia("(hover: none)").matches && !liteOrReduced();
    const timers = [];
    const threshold = 0.9 * win.innerHeight;
    items
      .filter((item) => item.getBoundingClientRect().top > threshold)
      .forEach((item) => {
        item.dataset.wait = "";
      });
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const item = entry.target;
          observer.unobserve(item);
          delete item.dataset.wait;
          if (touchOpen) {
            const card = item.querySelector(".fc");
            const delay = parseFloat(getComputedStyle(item).getPropertyValue("--d")) || 0;
            timers.push(
              win.setTimeout(() => {
                if (card) card.dataset.open = "";
              }, 900 + delay),
            );
          }
        }
      },
      { threshold: 0.35 },
    );
    items.forEach((item) => observer.observe(item));
    __atlasOnHidden("pagehide", () => {
      observer.disconnect();
      timers.forEach((id) => win.clearTimeout(id));
    });
  });
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const scriptSrc = doc.currentScript && doc.currentScript.src;
  const assetRoot = scriptSrc ? new URL("../", scriptSrc) : new URL("/assets/", win.location.href);
  const LITE = "(max-width: 1023px), (hover: none) and (pointer: coarse)";
  const isLite = () => win.matchMedia(LITE).matches;
  const isReduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isJj = () => isReduced();
  const SVG_NS = "http://www.w3.org/2000/svg";
  const X8 = { ring: 20, strapW: 34, strap: 100, clip: 48, cardW: 260, cardH: 364, radius: 16, slotW: 36, slotH: 9, slotTop: 14 };
  const HW = { ring: 16, strapW: 28, strap: 66, clip: 40, cardW: 210, cardH: 294, radius: 14, slotW: 30, slotH: 8, slotTop: 12 };
  const height = (g) => g.ring + g.strap + g.clip + g.cardH;
  const FALLBACK_PATH =
    "M760 0 C760 170 1120 150 1120 330 C1120 470 420 450 420 610 C420 720 560 770 650 742 C760 708 770 600 696 596 C620 592 610 700 690 760 C780 828 1040 760 1040 880 C1040 1020 420 980 420 1120 C420 1260 1060 1180 1060 1330 C1060 1450 560 1370 560 1462 C560 1520 720 1500 720 1560";

  function catmull(points) {
    const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
    let d = "";
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = at(i - 1);
      const p1 = at(i);
      const p2 = at(i + 1);
      const p3 = at(i + 2);
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }

  function setupFounder() {
    const fd = doc.querySelector(".fd");
    if (!fd) return null;
    const hang = fd.querySelector(".fd-hang");
    const fallback = fd.querySelector(".fd-fb");
    const ring = fd.querySelector(".fd-fb-ring");
    if (!fallback) return null;
    const desktop = win.matchMedia("(min-width: 1024px)");
    const listeners = new Set();
    let latest = null;
    let use = null;
    let group = null;
    const geometry = () => (desktop.matches ? X8 : HW);
    const applyGeometry = () => {
      const g = geometry();
      const values = {
        "--ring": g.ring,
        "--strap-w": g.strapW,
        "--strap": g.strap,
        "--clip": g.clip,
        "--card-w": g.cardW,
        "--card-h": g.cardH,
        "--radius": g.radius,
        "--slot-w": g.slotW,
        "--slot-h": g.slotH,
        "--slot-top": g.slotTop,
      };
      Object.keys(values).forEach((key) => fd.style.setProperty(key, values[key] + "px"));
    };
    applyGeometry();
    desktop.addEventListener("change", applyGeometry);

    const update = (state) => {
      const g = geometry();
      fd.style.setProperty("--lw", state.lineW + "px");
      if (state.anchor) {
        const a = state.anchor;
        fd.style.setProperty("--ax", a.x + "px");
        fd.style.setProperty("--ay", a.y + "px");
        fd.style.setProperty("--angle", a.angle + "rad");
        if (ring && !group) {
          group = doc.createElementNS(SVG_NS, "g");
          group.setAttribute("clip-path", "url(#fd-ring-clip)");
          use = doc.createElementNS(SVG_NS, "use");
          use.setAttribute("class", "fd-fb-ring-path");
          use.setAttribute("href", "#story-line-path");
          group.appendChild(use);
          const groups = ring.querySelectorAll(":scope > g");
          ring.insertBefore(group, groups[1] || null);
        }
        if (use) use.setAttribute("transform", `translate(${(-a.sx).toFixed(2)} ${(-a.sy).toFixed(2)})`);
        if (hang) {
          const top = hang.getBoundingClientRect().top - fd.getBoundingClientRect().top;
          hang.style.height = Math.max(0, a.y + height(g) + 32 - top) + "px";
        }
      }
      if (state.out) fallback.setAttribute("data-out", "");
      else fallback.removeAttribute("data-out");
      latest = state;
      listeners.forEach((listener) => listener(state));
    };
    return {
      update,
      geometry,
      fd,
      subscribe(listener) {
        listeners.add(listener);
        if (latest) listener(latest);
        return () => listeners.delete(listener);
      },
    };
  }

  function setupFounder3d(founder, assetsBase) {
    const fd = founder && founder.fd;
    if (!fd) return;
    const desktop = win.matchMedia("(min-width: 1024px)");
    const reducedMql = win.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = {
      get matches() {
        return doc.documentElement.classList.contains("perf-lite") || reducedMql.matches;
      },
      addEventListener: (...args) => reducedMql.addEventListener(...args),
      removeEventListener: (...args) => reducedMql.removeEventListener(...args),
    };
    const chunkBase = new URL("founder/", assetsBase);
    const files = [
      "runtime.js",
      "react-dom.js",
      "react.js",
      "pmrem.js",
      "three-extra.js",
      "r3f.js",
      "r3f-store.js",
      "three.js",
      "stage.js",
      "stage-assets.js",
    ];
    const assets = {
      photo: new URL("images/founder/mohamed.webp", assetsBase).href,
      markLime: new URL("images/brand/atlas-mark-lime.svg", assetsBase).href,
      markWhite: new URL("images/brand/atlas-mark-white.svg", assetsBase).href,
    };
    let webgl = null;
    let near = false;
    let visible = false;
    let failed = false;
    let requested = false;
    let loaded = false;
    let mounted = false;
    let ready = false;
    let host = null;
    let reactRoot = null;
    let React = null;
    let createRoot = null;
    let Stage = null;
    let state = { anchor: null, out: true, lineW: 8 };

    const supported = () =>
      desktop.matches && !reduced.matches && webgl === true && near && !failed && !!state.anchor;

    const unmount = () => {
      if (!mounted) return;
      mounted = false;
      ready = false;
      fd.removeAttribute("data-3d");
      if (reactRoot) reactRoot.unmount();
      reactRoot = null;
      if (host) host.remove();
      host = null;
    };

    const syncChrome = () => {
      if (mounted && ready && desktop.matches && !reduced.matches) fd.setAttribute("data-3d", "");
      else fd.removeAttribute("data-3d");
    };

    const onReady = () => {
      ready = true;
      syncChrome();
    };

    const onFail = () => {
      failed = true;
      fd.removeAttribute("data-3d");
      win.setTimeout(unmount, 0);
    };

    const render = () => {
      if (!mounted || !state.anchor || !React || !Stage) return;
      reactRoot.render(
        React.createElement(Stage, {
          geo: X8,
          anchor: state.anchor,
          lineW: state.lineW,
          out: state.out,
          active: visible && desktop.matches && !reduced.matches,
          onReady,
          onFail,
        }),
      );
    };

    const mount = () => {
      if (mounted || !loaded || !supported()) return;
      host = doc.createElement("div");
      host.setAttribute("aria-hidden", "true");
      host.style.cssText = "position:absolute;inset:0;z-index:4;pointer-events:none;";
      fd.appendChild(host);
      reactRoot = createRoot(host);
      mounted = true;
      render();
    };

    const loadScript = (file) =>
      new Promise((resolve, reject) => {
        const el = doc.createElement("script");
        el.src = new URL(file, chunkBase).href;
        el.async = false;
        el.onload = resolve;
        el.onerror = () => reject(new Error("founder stage load failed"));
        doc.head.appendChild(el);
      });

    const start = () => {
      if (!supported() || mounted) return;
      if (loaded) {
        mount();
        render();
        return;
      }
      if (requested) return;
      requested = true;
      self.__fdAssets = assets;
      loadScript(files[0])
        .then(() => Promise.all(files.slice(1).map(loadScript)))
        .then(() => {
          const req = self.__wbreq;
          if (!req) throw new Error("founder stage runtime missing");
          React = req(12115);
          Stage = req(74910) && req(74910).default;
          const ReactDOM = req(12669);
          if (!React || !Stage || !ReactDOM || !ReactDOM.createRoot) throw new Error("founder stage modules missing");
          createRoot = ReactDOM.createRoot.bind(ReactDOM);
          loaded = true;
          mount();
        })
        .catch(() => {
          failed = true;
          fd.removeAttribute("data-3d");
        });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) near = true;
        if (near) start();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(fd);

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      render();
    });
    visibility.observe(fd);

    const detect = () => {
      if (webgl === null) {
        try {
          const canvas = doc.createElement("canvas");
          webgl = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
        } catch {
          webgl = false;
        }
      }
      if (webgl) start();
    };
    if (win.requestIdleCallback) win.requestIdleCallback(detect, { timeout: 4000 });
    else win.setTimeout(detect, 2500);

    desktop.addEventListener("change", () => {
      syncChrome();
      if (desktop.matches && !reduced.matches) start();
      render();
    });
    reduced.addEventListener("change", () => {
      syncChrome();
      if (!reduced.matches) start();
      render();
    });

    founder.subscribe((next) => {
      state = next;
      if (supported()) start();
      render();
    });
  }

  function initStory(founder) {
    const story = doc.querySelector(".story");
    if (!story) return;
    const line = story.querySelector("#story-line-path");
    const tip = story.querySelector(".proc-tip");
    const svg = story.querySelector(".story-svg");
    const proc = story.querySelector("#process");
    const about = story.querySelector("#about");
    if (!line || !tip || !svg || !proc || !about) return;
    const steps = Array.from(proc.querySelectorAll(".proc-step"));
    const icons = steps.map((step) => step.querySelector(".proc-ic"));
    if (!steps.length || icons.some((icon) => !icon)) return;
    const staticPath = proc.querySelector(".proc-static path");
    const basePath = staticPath ? staticPath.getAttribute("d") || FALLBACK_PATH : FALLBACK_PATH;
    const still = isJj();
    proc.toggleAttribute("data-anim", !still);
    const state = { anchor: null, out: true, lineW: 8 };
    let points = [];
    let stepLengths = [];
    let total = 0;
    let pathScale = 1;
    let lineWidth = 8;
    let anchorLength = Infinity;
    let target = 0;
    let progress = 0;
    let rafId = 0;
    let resizeRaf = 0;

    const centerOf = (el, rect) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - rect.left, y: r.top + r.height / 2 - rect.top };
    };

    const mobilePath = (endY, anchors, hingeX, targetY, width) => {
      const count = anchors.length;
      const startX = anchors[0].x - 12;
      const start = [startX, endY + 44];
      const controls = [start, ...anchors.map((p, i) => [p.x - 8 + (16 * i) / Math.max(1, count - 1), p.y])];
      let d = `M-40 ${endY.toFixed(1)} C${(0.6 * startX).toFixed(1)} ${endY.toFixed(1)} ${startX.toFixed(1)} ${(endY + 8).toFixed(1)} ${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
      d += catmull(controls);
      const last = controls[controls.length - 1];
      d += ` C${(last[0] + 4).toFixed(1)} ${(last[1] + (targetY - last[1]) * 0.75).toFixed(1)} ${(last[0] + (hingeX - last[0]) * 0.35).toFixed(1)} ${targetY.toFixed(1)} ${hingeX.toFixed(1)} ${targetY.toFixed(1)}`;
      d += ` C${(hingeX + (width - hingeX) * 0.5).toFixed(1)} ${targetY.toFixed(1)} ${(width - 12).toFixed(1)} ${(targetY - 10).toFixed(1)} ${(width + 48).toFixed(1)} ${(targetY - 30).toFixed(1)}`;
      return d;
    };

    const tabletPath = (anchors, width, endY, startY) => {
      const first = anchors[0];
      let d = `M${first.x} ${startY} C${first.x} ${startY + 30} ${first.x} ${first.y - 40} ${first.x} ${first.y}`;
      for (let t = 1; t < anchors.length; t++) {
        const prev = anchors[t - 1];
        const next = anchors[t];
        const dy = next.y - prev.y;
        const bend = t % 2 ? 26 : -26;
        if (t === 2) {
          const middle = prev.y + dy / 2;
          const x = prev.x;
          d += ` C${x} ${prev.y + 0.2 * dy} ${x + 6} ${middle - 34} ${x + 18} ${middle - 14} C${x + 34} ${middle + 14} ${x + 6} ${middle + 34} ${x - 6} ${middle + 14} C${x - 18} ${middle - 6} ${x + 2} ${middle - 30} ${x + 18} ${middle - 8} C${x + 30} ${middle + 10} ${next.x} ${next.y - 0.25 * dy} ${next.x} ${next.y}`;
        } else {
          d += ` C${prev.x + bend} ${prev.y + 0.35 * dy} ${next.x + bend} ${next.y - 0.35 * dy} ${next.x} ${next.y}`;
        }
      }
      const last = anchors[anchors.length - 1];
      return d + ` C${last.x} ${last.y + (endY - last.y) * 0.6} ${width / 2} ${endY - (endY - last.y) * 0.5} ${width / 2} ${endY}`;
    };

    const measure = (d) => {
      const tokens = d.match(/[MLC]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
      const xs = [];
      const ys = [];
      const ls = [];
      let sum = 0;
      let command = "M";
      let lastX = 0;
      let lastY = 0;
      let index = 0;
      const next = () => Number(tokens[index++]);
      const add = (x, y) => {
        if (xs.length) sum += Math.hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]);
        xs.push(x);
        ys.push(y);
        ls.push(sum);
      };
      while (index < tokens.length) {
        if (/[MLC]/.test(tokens[index])) command = tokens[index++];
        if (command === "M") {
          lastX = next();
          lastY = next();
          if (!xs.length) add(lastX, lastY);
          command = "L";
        } else if (command === "L") {
          lastX = next();
          lastY = next();
          add(lastX, lastY);
        } else {
          const c1x = next();
          const c1y = next();
          const c2x = next();
          const c2y = next();
          const x = next();
          const y = next();
          for (let i = 1; i <= 48; i++) {
            const t = i / 48;
            const u = 1 - t;
            add(
              u * u * u * lastX + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x,
              u * u * u * lastY + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y,
            );
          }
          lastX = x;
          lastY = y;
        }
      }
      return { total: sum, ls: Float64Array.from(ls), xs: Float64Array.from(xs), ys: Float64Array.from(ys) };
    };

    const sampleAt = (data, length) => {
      if (length <= 0) return { x: data.xs[0], y: data.ys[0] };
      let lo = 0;
      let hi = data.ls.length - 1;
      if (length >= data.ls[hi]) return { x: data.xs[hi], y: data.ys[hi] };
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (data.ls[mid] <= length) lo = mid;
        else hi = mid;
      }
      const t = (length - data.ls[lo]) / (data.ls[hi] - data.ls[lo] || 1);
      return { x: data.xs[lo] + (data.xs[hi] - data.xs[lo]) * t, y: data.ys[lo] + (data.ys[hi] - data.ys[lo]) * t };
    };

    const publish = () => {
      if (founder) founder.update({ ...state });
    };

    const build = () => {
      const rect = story.getBoundingClientRect();
      const width = story.offsetWidth;
      const h = story.offsetHeight;
      const procRect = proc.getBoundingClientRect();
      const aboutRect = about.getBoundingClientRect();
      const procTop = procRect.top - rect.top;
      const procHeight = proc.offsetHeight;
      const aboutTop = aboutRect.top - rect.top;
      const wide = win.matchMedia("(min-width: 1101px)").matches;
      const anchors = icons.map((icon) => centerOf(icon, rect));
      const startY = procTop - 12;
      story.style.setProperty("--line-top", `${procTop.toFixed(1)}px`);
      const span = win.matchMedia("(min-width: 1024px)").matches ? width : Math.max(width, 560);
      let d;
      if (!wide && isLite()) {
        const link = proc.querySelector("a");
        const endY = link ? link.getBoundingClientRect().bottom - rect.top + 26 : startY + 40;
        const hang = about.querySelector(".fd-hang");
        d = mobilePath(endY, anchors, hang ? centerOf(hang, rect).x : width / 2, aboutTop + 0.186 * span, width);
      } else {
        if (wide) {
          const scale = width / 1440;
          d = basePath
            .replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${(Number(x) * scale).toFixed(1)} ${(Number(y) * scale + procTop).toFixed(1)}`)
            .replace(/^M(-?[\d.]+) (-?[\d.]+)/, (_, x) => `M${x} ${startY.toFixed(1)}`);
        } else {
          d = tabletPath(anchors, width, procTop + procHeight, startY);
        }
        const chord = [[0.5, 0], [0.5, 0.05], [0.47, 0.09], [0.385, 0.147], [0.28, 0.152], [0.215, 0.085], [0.25, 0.028], [0.315, 0.045], [0.385, 0.147], [0.5, 0.186], [0.68, 0.19], [0.85, 0.192], [1.04, 0.158]].map(([x, y]) => [x * width, aboutTop + y * span]);
        if (Math.abs(aboutTop - (procTop + procHeight)) > 0.5) d += ` L${(width / 2).toFixed(1)} ${aboutTop.toFixed(1)}`;
        d += catmull(chord);
      }
      line.setAttribute("d", d);
      svg.setAttribute("viewBox", `0 0 ${width} ${h}`);
      lineWidth = wide ? (10 * width) / 1440 : 8;
      line.style.strokeWidth = lineWidth + "px";
      const data = measure(d);
      total = data.total;
      pathScale = line.getTotalLength() / (total || 1);
      const count = Math.max(800, Math.round(total / 3));
      points = [];
      for (let i = 0; i <= count; i++) {
        const length = (total * i) / count;
        const point = sampleAt(data, length);
        points.push({ l: length, x: point.x, y: point.y, k: 0 });
      }
      let procIndex = points.findIndex((point) => point.y >= procTop + procHeight - 0.5);
      if (procIndex < 0) procIndex = points.length - 1;
      stepLengths = anchors.map((anchor) => {
        let best = 0;
        let distance = Infinity;
        for (let i = 0; i <= procIndex; i++) {
          const dx = points[i].x - anchor.x;
          const dy = points[i].y - anchor.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < distance) {
            distance = d2;
            best = points[i].l;
          }
        }
        return best;
      });
      let minIndex = procIndex;
      for (let i = procIndex; i < points.length; i++) if (points[i].x < points[minIndex].x) minIndex = i;
      let midIndex = minIndex;
      while (midIndex < points.length - 1 && points[midIndex].x < width / 2) midIndex++;
      const hang = about.querySelector(".fd-hang");
      const anchorX = hang ? centerOf(hang, rect).x : 0.75 * width;
      let anchorIndex = minIndex;
      while (anchorIndex < points.length - 1 && points[anchorIndex].x < anchorX) anchorIndex++;
      anchorLength = points[anchorIndex].l;
      let maxY = 0;
      points.forEach((point, i) => {
        maxY = Math.max(maxY, point.y);
        point.k = i <= midIndex ? maxY : points[midIndex].k + (point.l - points[midIndex].l) * 0.35;
      });
      const anchorPoint = points[anchorIndex];
      const pts = points
        .filter((point) => point.l >= anchorPoint.l - 44 && point.l <= anchorPoint.l + 14)
        .map((point) => [point.x, point.y - aboutTop]);
      const before = points[Math.max(0, anchorIndex - 3)];
      const after = points[Math.min(points.length - 1, anchorIndex + 3)];
      const anchor = {
        x: anchorPoint.x,
        y: anchorPoint.y - aboutTop,
        angle: Math.atan2(after.y - before.y, after.x - before.x),
        pts,
        sx: anchorPoint.x,
        sy: anchorPoint.y,
      };
      const changed =
        !state.anchor ||
        state.lineW !== lineWidth ||
        Math.abs(state.anchor.x - anchor.x) >= 0.5 ||
        Math.abs(state.anchor.y - anchor.y) >= 0.5 ||
        Math.abs(state.anchor.sx - anchor.sx) >= 0.5 ||
        Math.abs(state.anchor.sy - anchor.sy) >= 0.5;
      if (changed) {
        state.anchor = anchor;
        state.lineW = lineWidth;
        publish();
      }
      if (!still) {
        line.style.strokeDasharray = `${total * pathScale} ${total * pathScale}`;
      }
    };

    const updateTarget = () => {
      const targetTop = 0.62 * win.innerHeight - story.getBoundingClientRect().top;
      if (!points.length) return;
      if (targetTop < points[0].k) {
        target = 0;
        return;
      }
      let lo = 0;
      let hi = points.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (points[mid].k <= targetTop) lo = mid;
        else hi = mid - 1;
      }
      target = points[lo].l;
    };

    const frame = () => {
      line.style.strokeDashoffset = `${(total - progress) * pathScale}`;
      const point = sampleAt(measureCache, Math.max(0.01, progress));
      if (tip) {
        tip.style.transform = `translate(${point.x}px, ${point.y}px)`;
        tip.style.opacity = progress > 1 && progress < total - 2 ? "1" : "0";
      }
      stepLengths.forEach((length, i) => {
        if (progress >= length - 4 && !("on" in steps[i].dataset)) steps[i].dataset.on = "";
      });
      const nextOut = progress >= anchorLength;
      if (nextOut !== state.out) {
        state.out = nextOut;
        publish();
      }
    };

    let measureCache = null;

    const animate = () => {
      rafId = 0;
      progress += (target - progress) * 0.12;
      if (Math.abs(target - progress) < 0.5) progress = target;
      frame();
      if (progress !== target) rafId = requestAnimationFrame(animate);
    };

    const onScroll = () => {
      updateTarget();
      if (!rafId) rafId = requestAnimationFrame(animate);
    };

    if (!points.length) {
      build();
      measureCache = measure(line.getAttribute("d") || "");
      story.dataset.line = "";
    } else {
      build();
      measureCache = measure(line.getAttribute("d") || "");
      story.dataset.line = "";
    }
    measureCache = measure(line.getAttribute("d") || "");
    const observer = new ResizeObserver(() => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        build();
        measureCache = measure(line.getAttribute("d") || "");
        if (still) {
          steps.forEach((step) => (step.dataset.on = ""));
          if (tip) tip.style.opacity = "0";
          publish();
          return;
        }
        updateTarget();
        progress = Math.min(progress, total);
        frame();
      });
    });
    observer.observe(story);

    if (still) {
      steps.forEach((step) => (step.dataset.on = ""));
      if (tip) tip.style.opacity = "0";
      if (story.dataset.line === undefined) story.dataset.line = "";
      publish();
    } else {
      updateTarget();
      progress = target;
      frame();
      win.addEventListener("scroll", onScroll, { passive: true });
    }

    __atlasOnHidden("pagehide", () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      observer.disconnect();
      win.removeEventListener("scroll", onScroll);
    });
  }

  const founder = setupFounder();
  initStory(founder);
  setupFounder3d(founder, assetRoot);

  Array.from(doc.querySelectorAll(".svc-wrap")).forEach((wrap) => {
    const list = wrap.querySelector(".svc-list");
    const cursor = wrap.querySelector(".svc-cursor");
    if (!list || !cursor) return;
    const reduced = isReduced();
    const fine = win.matchMedia("(hover: hover) and (pointer: fine)");
    const touchMode = () => !fine.matches;
    const items = Array.from(list.children);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
        visible.sort((a, b) => items.indexOf(a) - items.indexOf(b));
        visible.forEach((item, i) => {
          observer.unobserve(item);
          item.style.setProperty("--d", `${60 * i}ms`);
          delete item.dataset.wait;
        });
      },
      { threshold: 0.25 },
    );
    if (!reduced) {
      const threshold = 0.92 * win.innerHeight;
      items
        .filter((item) => item.getBoundingClientRect().top > threshold)
        .forEach((item) => {
          item.dataset.wait = "";
        });
      items.forEach((item) => {
        if (item.dataset.wait !== undefined) observer.observe(item);
      });
    }
    const metrics = [];
    const measure = () => {
      items.forEach((item, index) => {
        if (touchMode()) return;
        const head = item.querySelector(".svc-head");
        const body = item.querySelector(".svc-body");
        const title = item.querySelector(".svc-title");
        const sub = item.querySelector(".svc-sub");
        const preview = item.querySelector(".svc-pv");
        if (!head || !body || !title || !sub || !preview) return;
        const left = head.offsetLeft + Math.max(title.offsetWidth + 12, sub.offsetWidth) + 20 + 24;
        const right = body.offsetLeft - 20;
        const itemHeight = item.offsetHeight;
        const width = Math.min(180, ((itemHeight - 16) / 0.6 / 150) * 180, right - left);
        const shown = width >= 96;
        item.toggleAttribute("data-nopv", !shown);
        if (!shown) return;
        const previewHeight = (150 * width) / 180;
        const center = (left + right) / 2;
        metrics[index] = { center, slack: Math.min(30, (right - left - width) / 2) };
        preview.style.setProperty("--pv-w", `${width.toFixed(1)}px`);
        preview.style.setProperty("--pv-h", `${previewHeight.toFixed(1)}px`);
        preview.style.setProperty("--pv-vis", `${(0.6 * previewHeight).toFixed(1)}px`);
        preview.style.setProperty("--pv-x", `${(center - width / 2).toFixed(1)}px`);
      });
    };
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(list);
    if (doc.fonts) doc.fonts.ready.then(measure);
    let active = null;
    let pointerX = 0;
    let previewDx = 0;
    let previewRaf = 0;
    let cursorX = 0;
    let cursorY = 0;
    let targetX = 0;
    let targetY = 0;
    let cursorRaf = 0;
    const previewOf = (index) => (index === null ? null : items[index].querySelector(".svc-pv"));
    const stepPreview = (index) => {
      if (index === null || !metrics[index]) return;
      if (previewRaf) return;
      previewRaf = requestAnimationFrame(() => {
        previewRaf = 0;
        if (active === null || !metrics[active]) return;
        const metric = metrics[active];
        const next = reduced ? 0 : Math.max(-metric.slack, Math.min(metric.slack, (pointerX - metric.center) * 0.12));
        previewDx += (next - previewDx) * 0.12;
        previewOf(active)?.style.setProperty("--pv-dx", `${previewDx.toFixed(2)}px`);
        if (Math.abs(next - previewDx) > 0.2) stepPreview(active);
      });
    };
    const stepCursor = () => {
      cursorRaf = 0;
      const ease = reduced ? 1 : 0.2;
      cursorX += (targetX - cursorX) * ease;
      cursorY += (targetY - cursorY) * ease;
      cursor.style.transform = `translate3d(${cursorX.toFixed(1)}px, ${cursorY.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - cursorX) > 0.3 || Math.abs(targetY - cursorY) > 0.3) {
        cursorRaf = requestAnimationFrame(stepCursor);
      }
    };
    const setActive = (index) => {
      if (index === active) return;
      previewOf(active)?.removeAttribute("data-settled");
      active = index;
      previewDx = 0;
      previewOf(index)?.style.setProperty("--pv-dx", "0px");
      list.toggleAttribute("data-hover", index !== null);
      items.forEach((item, i) => {
        const row = item.querySelector(".svc-row");
        if (row) row.toggleAttribute("data-active", i === index);
        const preview = item.querySelector(".svc-pv");
        if (preview) preview.toggleAttribute("data-show", i === index);
      });
      win.clearTimeout(setActive.timer);
      setActive.timer = win.setTimeout(() => previewOf(active)?.setAttribute("data-settled", ""), 510);
    };
    const indexFrom = (target) => {
      const item = target?.closest?.("li");
      return item ? items.indexOf(item) : -1;
    };
    const onMove = (event) => {
      if (event.pointerType !== "mouse" || !fine.matches) return;
      const index = indexFrom(event.target);
      if (index < 0 || !metrics[index]) return;
      const first = !cursor.hasAttribute("data-show");
      setActive(index);
      pointerX = event.clientX - items[index].getBoundingClientRect().left;
      stepPreview(index);
      const wrapRect = wrap.getBoundingClientRect();
      const itemRect = items[index].getBoundingClientRect();
      targetX = Math.min(itemRect.right - 24, Math.max(itemRect.left + 24, event.clientX)) - wrapRect.left;
      targetY = Math.min(itemRect.bottom - 24, Math.max(itemRect.top + 24, event.clientY)) - wrapRect.top;
      if (first) {
        cursorX = targetX;
        cursorY = targetY;
      }
      if (!cursorRaf) cursorRaf = requestAnimationFrame(stepCursor);
      cursor.setAttribute("data-show", "");
    };
    const onLeave = (event) => {
      if (event.pointerType === "mouse") {
        setActive(null);
        cursor.removeAttribute("data-show");
      }
    };
    const onFocus = (event) => {
      if (!event.target.matches(":focus-visible")) return;
      const index = indexFrom(event.target);
      if (index >= 0) setActive(index);
    };
    const onBlur = (event) => {
      if (!list.contains(event.relatedTarget)) setActive(null);
    };
    let touchRaf = 0;
    const activateTouch = () => {
      touchRaf = 0;
      const vh = win.innerHeight;
      const wrapRect = wrap.getBoundingClientRect();
      if (wrapRect.bottom < vh * 0.2 || wrapRect.top > vh * 0.8) {
        setActive(null);
        cursor.removeAttribute("data-show");
        return;
      }
      let best = -1;
      let bestDist = Infinity;
      items.forEach((item, i) => {
        const rect = item.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > vh) return;
        const dist = Math.abs(rect.top + rect.height / 2 - vh * 0.55);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      if (best < 0) {
        setActive(null);
        cursor.removeAttribute("data-show");
        return;
      }
      setActive(best);
      const item = items[best];
      const itemRect = item.getBoundingClientRect();
      const thumb = item.querySelector(".svc-thumb");
      const thumbRect = thumb ? thumb.getBoundingClientRect() : itemRect;
      targetX = thumbRect.left - wrapRect.left + 4;
      targetY = thumbRect.top - wrapRect.top + thumbRect.height * 0.5;
      if (!cursor.hasAttribute("data-show")) {
        cursorX = targetX;
        cursorY = targetY;
      }
      if (!cursorRaf) cursorRaf = requestAnimationFrame(stepCursor);
      cursor.setAttribute("data-show", "");
    };
    const onTouchScroll = () => {
      if (!touchRaf) touchRaf = requestAnimationFrame(activateTouch);
    };
    if (touchMode() && !reduced) {
      win.addEventListener("scroll", onTouchScroll, { passive: true });
      win.addEventListener("resize", onTouchScroll);
      if (doc.fonts) doc.fonts.ready.then(onTouchScroll);
      onTouchScroll();
    }
    list.addEventListener("pointermove", onMove);
    list.addEventListener("pointerleave", onLeave);
    list.addEventListener("focusin", onFocus);
    list.addEventListener("focusout", onBlur);
    __atlasOnHidden("pagehide", () => {
      observer.disconnect();
      resizeObserver.disconnect();
      cancelAnimationFrame(previewRaf);
      cancelAnimationFrame(cursorRaf);
      cancelAnimationFrame(touchRaf);
      win.clearTimeout(setActive.timer);
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerleave", onLeave);
      list.removeEventListener("focusin", onFocus);
      list.removeEventListener("focusout", onBlur);
      win.removeEventListener("scroll", onTouchScroll);
      win.removeEventListener("resize", onTouchScroll);
    });
  });

  const revealWords = () => {
    const targets = Array.from(doc.querySelectorAll(".rt"));
    if (!targets.length) return;
    if (isJj()) {
      targets.forEach((target) => {
        target.querySelectorAll(".rt-ink").forEach((ink) => (ink.style.opacity = "1"));
      });
      return;
    }
    let rafId = 0;
    const apply = () => {
      rafId = 0;
      const vh = win.innerHeight;
      targets.forEach((target) => {
        const words = Array.from(target.querySelectorAll(":scope > .rt-w"));
        const count = words.length;
        if (!count) return;
        const rect = target.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (0.85 * vh - rect.top) / (rect.height / 2 + 0.35 * vh)));
        words.forEach((word, i) => {
          const ink = word.querySelector(".rt-ink");
          if (ink) ink.style.opacity = String(Math.min(1, Math.max(0, progress * count - i)));
        });
      });
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(apply);
    };
    apply();
    win.addEventListener("scroll", onScroll, { passive: true });
    win.addEventListener("resize", onScroll);
    __atlasOnHidden("pagehide", () => {
      cancelAnimationFrame(rafId);
      win.removeEventListener("scroll", onScroll);
      win.removeEventListener("resize", onScroll);
    });
  };
  revealWords();

  Array.from(doc.querySelectorAll(".fq-list")).forEach((list) => {
    const folders = Array.from(list.querySelectorAll(":scope > .fq"));
    if (!folders.length) return;
    let open = folders.findIndex((folder) => folder.hasAttribute("data-open"));
    if (open < 0) open = 0;
    const render = () => {
      folders.forEach((folder, i) => {
        const isOpen = i === open;
        folder.toggleAttribute("data-open", isOpen);
        const button = folder.querySelector(".fq-btn");
        if (button) button.setAttribute("aria-expanded", String(isOpen));
      });
    };
    const toggle = (index) => {
      open = open === index ? null : index;
      render();
    };
    folders.forEach((folder, i) => {
      folder.addEventListener("click", (event) => {
        const target = event.target;
        if (target.closest("button") || target.closest(".fq-sheet")) return;
        toggle(i);
      });
      const button = folder.querySelector(".fq-btn");
      if (button) button.addEventListener("click", () => toggle(i));
    });
    render();
  });

  Array.from(doc.querySelectorAll(".al-cards")).forEach((cards) => {
    const visuals = Array.from(cards.querySelectorAll("svg.leads-vis"));
    if (isJj()) {
      visuals.forEach((svg) => {
        svg.pauseAnimations();
        svg.setCurrentTime(0);
      });
      return;
    }
    if (cards.getBoundingClientRect().top > 0.9 * win.innerHeight) cards.dataset.wait = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) delete cards.dataset.wait;
        if (entry.isIntersecting) {
          delete cards.dataset.paused;
          visuals.forEach((svg) => svg.unpauseAnimations());
        } else {
          cards.dataset.paused = "";
          visuals.forEach((svg) => svg.pauseAnimations());
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(cards);
    __atlasOnHidden("pagehide", () => observer.disconnect());
  });
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const scriptSrc = doc.currentScript && doc.currentScript.src;
  const assetRoot = scriptSrc ? new URL("../", scriptSrc) : new URL("/assets/", win.location.href);
  const LITE = "(max-width: 1023px), (hover: none) and (pointer: coarse)";
  const isLite = () => win.matchMedia(LITE).matches;
  const isReduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isJj = () => isReduced();
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (v) => v * v * (3 - 2 * v);
  const smoothStep = (v) => smooth(clamp01(v));
  const easeOutCubic = (v) => 1 - (1 - clamp01(v)) ** 3;
  const easeInOutCubic = (v) => {
    const t = clamp01(v);
    return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  };

  function createSpring(onUpdate) {
    let current = 0;
    let target = 0;
    let velocity = 0;
    let last = 0;
    let raf = 0;
    const tick = (now) => {
      raf = 0;
      if (!last) last = now;
      const elapsed = Math.min(0.08, Math.max(0.001, (now - last) / 1000));
      last = now;
      const steps = Math.max(1, Math.ceil(elapsed / (1 / 120)));
      const dt = elapsed / steps;
      for (let i = 0; i < steps; i++) {
        const accel = (-220 * (current - target) - 38 * velocity) / 0.5;
        velocity += accel * dt;
        current += velocity * dt;
      }
      if (Math.abs(current - target) < 0.0005 && Math.abs(velocity) < 0.002) {
        current = target;
        velocity = 0;
        last = 0;
        onUpdate(current);
        return;
      }
      onUpdate(current);
      raf = requestAnimationFrame(tick);
    };
    return {
      get: () => current,
      set(value) {
        target = value;
        if (!raf) raf = requestAnimationFrame(tick);
      },
      jump(value) {
        target = current = value;
        velocity = 0;
        last = 0;
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        onUpdate(current);
      },
      stop() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
        velocity = 0;
      },
    };
  }

  function setupTestimonialsGrow(section) {
    const card = section.querySelector(".tg-card");
    const fly = section.querySelector(".tg-fly");
    const enter = section.querySelector(".tg-enter");
    if (!card || !fly) return;
    const grow = !isJj();
    let W = 0;
    let H = 0;
    let tx = 0;
    let ty = 0;
    let ts = 1;

    const apply = (value) => {
      if (!section.hasAttribute("data-grow") || !W || !H) return;
      const e = clamp01(value);
      const c = 1 - (1 - clamp01(e / 0.75)) ** 3;
      const d = Math.min(120, W);
      const u = lerp(d, W, c);
      const f = lerp(Math.min(120, H), H, c);
      card.style.clipPath = `inset(${(H - f) / 2}px ${(W - u) / 2}px round ${lerp(24, 40, c)}px)`;
      const p = W > d ? clamp01((0.85 * W - d) / (W - d)) : 1;
      const x = p > 0 ? clamp01(c / p) : 1;
      const b = (1 - x) * 14.08;
      fly.style.transform = `translate(${tx * x}px, ${ty * x + b}px) scale(${lerp(1, ts, x)})`;
      const y = clamp01((x - 0.6) / 0.4);
      fly.style.color = `rgba(${Math.round(lerp(231, 255, y))}, 255, ${Math.round(lerp(37, 255, y))}, ${lerp(1, 0.15, y)})`;
      section.toggleAttribute("data-reveal", u / W >= 0.85);
    };

    const spring = createSpring(apply);

    const readProgress = () => {
      const top = section.getBoundingClientRect().top + win.scrollY;
      const start = top - win.innerHeight * 0.25;
      const end = top + section.offsetHeight - win.innerHeight;
      return clamp01((win.scrollY - start) / Math.max(1, end - start));
    };

    const measure = () => {
      W = card.offsetWidth;
      H = card.offsetHeight;
      tx = 0;
      ty = 0;
      ts = 1;
      const mark = card.querySelector(".tm-live .tm-mark-l");
      if (mark) {
        let x = 0;
        let y = 0;
        let node = mark;
        while (node && node !== card) {
          x += node.offsetLeft;
          y += node.offsetTop;
          node = node.offsetParent;
        }
        tx = x + mark.offsetWidth / 2 - W / 2;
        ty = y + mark.offsetHeight / 2 - H / 2;
        ts = mark.offsetHeight / 64;
      }
      apply(spring.get());
    };

    if (!grow) {
      section.removeAttribute("data-grow");
      card.style.clipPath = "";
      fly.style.transform = "";
      fly.style.color = "";
      return;
    }

    section.setAttribute("data-grow", "");
    measure();
    spring.jump(readProgress());

    const onScroll = () => spring.set(readProgress());
    win.addEventListener("scroll", onScroll, { passive: true });

    const observer = new ResizeObserver(() => {
      measure();
      spring.set(readProgress());
    });
    observer.observe(card);
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(() => {
        measure();
        spring.set(readProgress());
      });
    }

    const jump = () => {
      const top = section.getBoundingClientRect().top + win.scrollY;
      win.__atlasScroll.instant(top + (section.offsetHeight - win.innerHeight) * 0.8);
      requestAnimationFrame(() => {
        spring.jump(readProgress());
        win.setTimeout(() => {
          const tab = section.querySelector('.tm-tab[aria-selected="true"]');
          if (tab) tab.focus();
        }, 360);
      });
    };

    if (enter) {
      enter.addEventListener("focus", jump);
      enter.addEventListener("click", jump);
    }

    __atlasOnHidden("pagehide",
      () => {
        spring.stop();
        observer.disconnect();
        win.removeEventListener("scroll", onScroll);
      },
      { once: true },
    );
  }

  function setupTestimonialSwitcher(root) {
    const stage = root.querySelector(".tm-stage");
    const live = root.querySelector(".tm-live");
    const tabs = root.querySelector(".tm-tabs");
    if (!stage || !live || !tabs) return;
    const buttons = Array.from(tabs.querySelectorAll(".tm-tab"));
    const ghosts = Array.from(stage.querySelectorAll(".tm-ghost"));
    if (!buttons.length) return;

    const reduced = isReduced();
    const nameDuration = reduced ? 0 : 300;
    const panelExit = reduced ? 0 : 200;
    const panelEnter = reduced ? 0 : 350;
    let active = buttons.findIndex((button) => button.getAttribute("aria-selected") === "true");
    if (active < 0) active = 0;
    let hovered = null;
    let panelTimer = 0;
    let scrollTimer = 0;
    let switchToken = 0;
    let waitObserver = null;
    const clickHandlers = [];

    const showName = (button, immediate) => {
      let name = button.querySelector(".tm-name");
      const isNew = !name;
      if (!name) {
        name = doc.createElement("span");
        name.className = "tm-name";
        name.setAttribute("aria-hidden", "true");
        name.style.width = "0px";
        name.style.opacity = "0";
        const inner = doc.createElement("span");
        inner.className = "tm-name-in";
        inner.textContent = button.getAttribute("aria-label") || "";
        name.appendChild(inner);
        button.appendChild(name);
      }
      const inner = name.querySelector(".tm-name-in");
      const wasHidden = isNew || name.dataset.hiding === "1" || name.style.width === "0px";
      name.getAnimations().forEach((animation) => animation.cancel());
      delete name.dataset.hiding;
      const width = inner ? inner.offsetWidth : 0;
      name.style.opacity = "1";
      if (!immediate && wasHidden && nameDuration) {
        name.style.width = `${width}px`;
        const animation = name.animate(
          [
            { width: "0px", opacity: 0 },
            { width: `${width}px`, opacity: 1 },
          ],
          { duration: nameDuration, easing: "cubic-bezier(.16,1,.3,1)" },
        );
        animation.onfinish = () => {
          if (!name.dataset.hiding) name.style.width = "auto";
        };
      } else {
        name.style.width = "auto";
      }
    };

    const hideName = (button) => {
      const name = button.querySelector(".tm-name");
      if (!name || name.dataset.hiding === "1") return;
      if (!nameDuration) {
        name.remove();
        return;
      }
      name.dataset.hiding = "1";
      name.getAnimations().forEach((animation) => animation.cancel());
      const width = name.offsetWidth;
      name.style.width = `${width}px`;
      const animation = name.animate(
        [
          { width: `${width}px`, opacity: 1 },
          { width: "0px", opacity: 0 },
        ],
        {
          duration: nameDuration,
          easing: "cubic-bezier(.16,1,.3,1)",
          fill: "forwards",
        },
      );
      animation.onfinish = () => {
        if (name.dataset.hiding === "1") name.remove();
      };
    };

    const movePill = (button, immediate) => {
      if (!button) return;
      let pill = root.querySelector(".tm-pill");
      if (!pill) {
        pill = doc.createElement("span");
        pill.className = "tm-pill";
        pill.setAttribute("aria-hidden", "true");
      }
      if (pill.parentElement === button) return;
      const oldRect = pill.getBoundingClientRect();
      button.insertBefore(pill, button.firstChild);
      if (immediate || reduced) return;
      const newRect = pill.getBoundingClientRect();
      const dx = oldRect.left - newRect.left;
      const dy = oldRect.top - newRect.top;
      if (!dx && !dy) return;
      pill.getAnimations().forEach((animation) => animation.cancel());
      pill.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: "translate(0, 0)" },
        ],
        {
          duration: 450,
          easing: "cubic-bezier(.16,1,.3,1)",
        },
      );
    };

    const render = (immediate) => {
      buttons.forEach((button, index) => {
        const on = index === active;
        const preview = !on && index === hovered;
        button.setAttribute("aria-selected", on ? "true" : "false");
        button.toggleAttribute("data-on", on);
        button.toggleAttribute("data-preview", preview);
        button.tabIndex = on ? 0 : -1;
        if (on || preview) showName(button, immediate);
        else hideName(button);
      });
      movePill(buttons[active], immediate);
      live.setAttribute("aria-labelledby", `tm-tab-${active}`);
    };

    const scrollActiveIntoView = () => {
      win.clearTimeout(scrollTimer);
      if (tabs.scrollWidth <= tabs.clientWidth) return;
      scrollTimer = win.setTimeout(
        () => {
          const button = buttons[active];
          if (!button) return;
          const start = button.offsetLeft - tabs.offsetLeft;
          const end = start + button.offsetWidth;
          if (start < tabs.scrollLeft) {
            tabs.scrollTo({
              left: start - 8,
              behavior: reduced ? "auto" : "smooth",
            });
          } else if (end > tabs.scrollLeft + tabs.clientWidth) {
            tabs.scrollTo({
              left: end - tabs.clientWidth + 8,
              behavior: reduced ? "auto" : "smooth",
            });
          }
        },
        reduced ? 0 : 460,
      );
    };

    const changePanel = (index) => {
      const ghost = ghosts[index] || ghosts[0];
      const figure = ghost && ghost.querySelector("figure");
      if (!figure) return;
      const token = ++switchToken;
      win.clearTimeout(panelTimer);
      Array.from(live.children).forEach((child) => {
        if (child !== live.firstElementChild) child.remove();
      });
      const old = live.firstElementChild;
      const build = () => {
        const wrapper = doc.createElement("div");
        wrapper.style.opacity = "0";
        wrapper.style.filter = "blur(8px)";
        wrapper.appendChild(figure.cloneNode(true));
        return wrapper;
      };
      if (!old || !panelExit) {
        const wrapper = build();
        live.replaceChildren(wrapper);
        wrapper.style.opacity = "1";
        wrapper.style.filter = "blur(0px)";
        return;
      }
      old.getAnimations().forEach((animation) => animation.cancel());
      old.animate(
        [
          { opacity: 1, filter: "blur(0px)" },
          { opacity: 0, filter: "blur(8px)" },
        ],
        { duration: panelExit, easing: "ease-out" },
      );
      panelTimer = win.setTimeout(() => {
        if (token !== switchToken) return;
        const wrapper = build();
        old.remove();
        live.appendChild(wrapper);
        const animation = wrapper.animate(
          [
            { opacity: 0, filter: "blur(8px)" },
            { opacity: 1, filter: "blur(0px)" },
          ],
          { duration: panelEnter, easing: "cubic-bezier(.16,1,.3,1)" },
        );
        animation.onfinish = () => {
          wrapper.style.opacity = "1";
          wrapper.style.filter = "blur(0px)";
        };
      }, panelExit);
    };

    const activate = (index, focus) => {
      if (index < 0 || index >= buttons.length) return;
      if (index === active) {
        if (focus) buttons[index].focus();
        return;
      }
      active = index;
      if (hovered === index) hovered = null;
      changePanel(index);
      render(false);
      scrollActiveIntoView();
      if (focus) buttons[index].focus();
    };

    const onKeyDown = (event) => {
      const count = buttons.length;
      let next = null;
      if (event.key === "ArrowRight") next = (active + 1) % count;
      else if (event.key === "ArrowLeft") next = (active - 1 + count) % count;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = count - 1;
      if (next === null) return;
      event.preventDefault();
      activate(next, true);
    };

    const onPointerLeave = () => {
      if (hovered === null) return;
      hovered = null;
      render(false);
    };

    buttons.forEach((button, index) => {
      const onClick = () => activate(index, false);
      clickHandlers[index] = onClick;
      button.addEventListener("click", onClick);
      button.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "mouse") return;
        hovered = index;
        render(false);
      });
      button.addEventListener("pointerleave", onPointerLeave);
    });
    tabs.addEventListener("keydown", onKeyDown);
    tabs.addEventListener("pointerleave", onPointerLeave);

    if (!reduced) {
      const top = root.getBoundingClientRect().top;
      if (top >= win.innerHeight * 0.9) {
        root.setAttribute("data-wait", "");
        waitObserver = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            delete root.dataset.wait;
            if (waitObserver) waitObserver.disconnect();
            waitObserver = null;
          },
          { threshold: 0.3 },
        );
        waitObserver.observe(root);
      }
    }

    render(true);
    scrollActiveIntoView();

    __atlasOnHidden("pagehide",
      () => {
        win.clearTimeout(panelTimer);
        win.clearTimeout(scrollTimer);
        if (waitObserver) waitObserver.disconnect();
        buttons.forEach((button, index) => {
          button.removeEventListener("click", clickHandlers[index]);
        });
        tabs.removeEventListener("keydown", onKeyDown);
        tabs.removeEventListener("pointerleave", onPointerLeave);
      },
      { once: true },
    );
  }

  function setupBrandCta(section) {
    const track = section.querySelector(".bc-track");
    const stage = section.querySelector(".bc-stage");
    const card = section.querySelector(".bc-card");
    const content = section.querySelector(".bc-content");
    const brand = section.querySelector(".bc-brand");
    const rule = section.querySelector(".bc-rule");
    const logo = section.querySelector(".bc-logo");
    if (!track || !stage || !card || !content || !brand || !rule || !logo) return;
    const words = Array.from(brand.querySelectorAll(".bc-word"));
    const enter = section.querySelector(".bc-enter");
    const items = Array.from(
      content.querySelectorAll(".ct-tag, .ct-line, .ct-text, .ct-actions"),
    );
    const h = 1 - 0.55 - 0.24;
    const grow = !isJj();
    let metrics = null;

    const reveal = (element, opacity, translate, blur = true) => {
      if (!element) return;
      element.style.opacity = opacity.toFixed(3);
      element.style.filter =
        !blur || opacity > 0.995 ? "" : `blur(${((1 - opacity) * 6).toFixed(2)}px)`;
      element.style.scale = (0.96 + 0.04 * opacity).toFixed(4);
      if (translate !== undefined) element.style.translate = translate;
    };

    const apply = (value) => {
      if (!section.hasAttribute("data-grow") || !metrics) return;
      const m = metrics;
      const e = clamp01(value);
      const x = easeInOutCubic(clamp01(e / 0.78));
      const y = 1 - (1 - x) ** 1.6;
      const R = lerp(m.y0, m.t1, x);
      const j = lerp(m.H + 40, m.t1 + m.h1, x);
      const T = lerp(m.w0, m.w1, y);
      const left = lerp((m.W - m.w0) / 2, m.x1, y);
      const L = Math.round(left);
      const I = Math.round(left + T);
      card.style.clipPath = `inset(${Math.round(R)}px ${m.W - I}px ${Math.round(m.H + 60 - j)}px ${L}px round ${m.R}px)`;
      rule.style.opacity = String(1 - clamp01((e - 0.12) / 0.14));

      let C = easeOutCubic(clamp01(e / 0.6));
      if (R < m.rowBot && m.dxA > 0) {
        let edge = Math.max(
          (left + 14 - m.aL) / m.dxA,
          -((m.sR - (left + T - 14)) / m.dxS),
        );
        if (edge > C) C = Math.min(1, edge);
      }
      const fade = (v) => smoothStep(clamp01((R - v) / 90));
      const Wv = Math.min(1 - smoothStep(clamp01((C - 0.65) / 0.35)), fade(m.rowBot));
      reveal(words[0], Wv, `${(m.dxA * C).toFixed(1)}px 0`);
      reveal(words[1], Wv, `${(m.dxS * C).toFixed(1)}px 0`);
      reveal(logo, fade(m.logoBot), undefined, false);

      const offset = (R + Math.min(j, m.H)) / 2 - (m.t1 + m.h1 / 2);
      content.style.translate = `-50% ${offset.toFixed(1)}px`;

      const q = items[0] && items[0].classList.contains("ct-tag") ? 1 : 0;
      items.forEach((item, index) => {
        const r = easeOutCubic(
          clamp01((x - 0.55 - 0.08 * Math.max(0, index - q)) / h),
        );
        item.style.opacity = r.toFixed(3);
        item.style.translate = `0 ${((1 - r) * 24).toFixed(1)}px`;
        item.style.filter = r > 0.995 ? "" : `blur(${((1 - r) * 8).toFixed(2)}px)`;
        item.style.visibility = r > 0.02 ? "visible" : "hidden";
      });

      section.toggleAttribute("data-reveal", x >= 0.57);
      section.toggleAttribute("data-grown", x >= 0.995);
      if (!win.__ctaReady && x >= 0.63 + 0.6 * h) {
        win.__ctaReady = true;
        win.dispatchEvent(new Event("atlas:cta-ready"));
      }
    };

    const spring = createSpring(apply);

    const readProgress = () => {
      const top = track.getBoundingClientRect().top + win.scrollY;
      const distance = track.offsetHeight - win.innerHeight;
      if (distance <= 0) return 0;
      return clamp01((win.scrollY - top) / distance);
    };

    const measure = () => {
      if (!section.hasAttribute("data-grow")) return;
      const stageRect = stage.getBoundingClientRect();
      const brandRect = brand.getBoundingClientRect();
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      const c = brandRect.left - stageRect.left;
      const o = brandRect.top - stageRect.top;
      const d = 0.12 * logo.offsetWidth;
      const leftWord = words[0];
      const rightWord = words[1];
      const u = leftWord ? c + leftWord.offsetLeft : 0;
      const hEnd = leftWord ? u + leftWord.offsetWidth : 0;
      const f = rightWord ? c + rightWord.offsetLeft : 0;
      const mEnd = rightWord ? f + rightWord.offsetWidth : 0;
      const l = c + logo.offsetLeft;
      const p = l + logo.offsetWidth;
      const nav = doc.querySelector(".site-nav");
      const nb = nav && nav.querySelector(".nb");
      const navH = nav && nb ? (parseFloat(getComputedStyle(nav).top) || 0) + nb.offsetHeight : 80;
      const k = Math.min(1280, W) - 2 * (W >= 640 ? 24 : 12);
      const x1 = (W - k) / 2;
      const t1 = navH + 32;
      const h1 = Math.max(240, H - t1 - 32);
      const y0 = rule.getBoundingClientRect().bottom - stageRect.top + 48;
      metrics = {
        aL: u,
        sR: mEnd,
        dxA: Math.max(0, l - d - hEnd),
        dxS: Math.min(0, p + d - f),
        rowBot: o + brand.offsetHeight,
        logoBot: o + logo.offsetTop + logo.offsetHeight,
        W,
        H,
        y0,
        w0: brandRect.width * (W < 1024 ? 0.6 : 0.34),
        x1,
        w1: k,
        t1,
        h1,
        R: W < 1024 ? 28 : 40,
      };
      section.style.setProperty("--bc-w1", `${k.toFixed(1)}px`);
      section.style.setProperty("--bc-h1", `${h1.toFixed(1)}px`);
      section.style.setProperty("--bc-t1", `${t1.toFixed(1)}px`);
      section.style.setProperty("--bc-x1", `${(x1 + k / 2).toFixed(1)}px`);
      apply(spring.get());
    };

    if (!grow) {
      section.removeAttribute("data-grow");
      section.removeAttribute("data-reveal");
      section.removeAttribute("data-grown");
      card.style.clipPath = "";
      [rule, logo, content, words[0], words[1], ...items].forEach((element) => {
        if (!element) return;
        element.style.translate = "";
        element.style.opacity = "";
        element.style.filter = "";
        element.style.scale = "";
        element.style.visibility = "";
      });
      win.__ctaReady = true;
    } else {
      section.setAttribute("data-grow", "");
      measure();
      spring.jump(readProgress());
      const onScroll = () => spring.set(readProgress());
      win.addEventListener("scroll", onScroll, { passive: true });
      const observer = new ResizeObserver(() => {
        measure();
        spring.set(readProgress());
      });
      observer.observe(brand);
      if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(() => {
          measure();
          spring.set(readProgress());
        });
      }

      const jump = () => {
        const top = track.getBoundingClientRect().top + win.scrollY;
        win.__atlasScroll.instant(
          top + (track.offsetHeight - win.innerHeight) * Math.min(1, 0.78 + 0.06),
        );
        requestAnimationFrame(() => {
          spring.jump(readProgress());
          let attempts = 0;
          const focusLink = () => {
            const link = card.querySelector("a");
            if (link && getComputedStyle(link).visibility === "visible") {
              link.focus();
            } else if (++attempts < 40) {
              win.setTimeout(focusLink, 30);
            }
          };
          focusLink();
        });
      };

      if (enter) {
        enter.addEventListener("focus", jump);
        enter.addEventListener("click", jump);
      }

      __atlasOnHidden("pagehide",
        () => {
          spring.stop();
          observer.disconnect();
          win.removeEventListener("scroll", onScroll);
        },
        { once: true },
      );
    }

    if ("IntersectionObserver" in win) {
      const observer = new IntersectionObserver(([entry]) => {
        section.toggleAttribute("data-paused", !entry.isIntersecting);
      });
      observer.observe(stage);
      __atlasOnHidden("pagehide", () => observer.disconnect(), { once: true });
    }
  }

  const STRIP_BASES = [
    "strip-01-v1",
    "strip-02-v2",
    "strip-03-v1",
    "strip-04-v2",
    "strip-05-v1",
    "strip-06-v1",
    "strip-07-v1",
    "strip-08-v1",
    "strip-09-v1",
    "strip-10-v1",
  ];
  let stripGLPromise = null;

  function loadStripGL() {
    if (!stripGLPromise) {
      stripGLPromise = new Promise((resolve, reject) => {
        const script = doc.createElement("script");
        script.src = `${new URL("js/cta-strip-gl.js", assetRoot).href}?v=10`;
        script.async = true;
        script.onload = () => {
          if (typeof win.__atlasCreateStripGL === "function") resolve(win.__atlasCreateStripGL);
          else reject(new Error("CTA strip renderer unavailable"));
        };
        script.onerror = () => reject(new Error("CTA strip renderer failed to load"));
        doc.head.appendChild(script);
      });
    }
    return stripGLPromise;
  }

  function setupWalkStrip(strip) {
    const track = strip.querySelector(".ct-track");
    if (!track) return;
    const tiles = Array.from(track.children);
    if (!tiles.length) return;
    const unique = Math.floor(tiles.length / 2) || tiles.length;
    const touchLite = doc.documentElement.classList.contains("perf-lite");
    const noMotion = touchLite || isReduced();
    const assetBase = new URL("images/cta/", assetRoot);
    let walker = strip.querySelector(".ct-walker");
    let tileW = 0;
    let cardH = 0;
    let step = 0;
    let offset = 0;
    let total = 0;
    let animation = null;
    let tileObserver = null;
    let playObserver = null;
    let nearObserver = null;
    let motionObserver = null;
    let resizeObserver = null;
    let video = null;
    let stacked = null;
    let gl = null;
    let glCanvas = null;
    let glLoading = false;
    let glTried = false;
    let running = false;
    let raf = 0;
    let lastFrame = 0;
    let boost = 0;
    let easedBoost = 0;
    let boostTimer = 0;
    let lastScrollY = win.scrollY;
    let lastScrollTime = performance.now();
    let scrollHandler = null;
    let destroyed = false;

    if (touchLite && walker) {
      walker.remove();
      walker = null;
    }

    const applyEdge = () => {
      if (gl || touchLite) return;
      const width = strip.clientWidth;
      const mobile = width < 768;
      const sideCount = mobile ? 1 : 3;
      const g = (sideCount / 2) * tileW + 12 * Math.ceil(sideCount / 2);
      const center = width / 2;
      const fadeWidth = Math.max(1, center - g);
      tiles.forEach((tile, index) => {
        const position = offset + index * step;
        const tileCenter = position + tileW / 2;
        if (position + tileW < -tileW || position > width + tileW) return;
        const leftSide = tileCenter < center;
        const strength = clamp01((Math.abs(tileCenter - center) - g) / fadeWidth);
        tile.style.transformOrigin = leftSide ? "100% 50%" : "0% 50%";
        tile.style.transform = strength
          ? `rotateY(${(leftSide ? 50 : -50) * strength}deg) scale(${1 + 0.3 * strength}, ${1 + 0.25 * strength})`
          : "";
      });
    };

    const layout = () => {
      if (destroyed) return;
      const width = strip.clientWidth;
      if (!width) return;
      const mobile = width < 768;
      const count = mobile ? 2 : 4;
      const oldStep = step;
      tileW = (width - count * 12) / count;
      cardH = Math.min(0.75 * tileW, 340);
      const sideCount = mobile ? 1 : 3;
      const side = Math.max(
        0,
        width / 2 - ((sideCount / 2) * tileW + 12 * Math.ceil(sideCount / 2)),
      );
      strip.style.setProperty("--cw", `${tileW}px`);
      strip.style.setProperty("--side", `${side}px`);
      step = tileW + 12;
      total = step * unique;
      offset = oldStep ? (offset / oldStep) * step : -tileW / 2;
      if (total > 0) {
        while (offset <= -total) offset += total;
      }
      track.style.transform = `translate3d(${offset}px, 0, 0)`;
      if (gl && glCanvas) {
        gl.resize(width, glCanvas.clientHeight, tileW, cardH, 12, sideCount);
        gl.render(offset);
      } else {
        applyEdge();
      }
      if (!touchLite) return;
      const time = animation ? Number(animation.currentTime) || 0 : 0;
      const paused = animation ? animation.playState === "paused" : false;
      if (animation) animation.cancel();
      animation = track.animate(
        [
          { transform: `translate3d(${offset}px, 0, 0)` },
          { transform: `translate3d(${offset - total}px, 0, 0)` },
        ],
        {
          duration: 6.5 * unique * 1000,
          iterations: Infinity,
          easing: "linear",
        },
      );
      if (time) animation.currentTime = time;
      if (paused) animation.pause();
    };

    const ensureWalker = () => {
      if (walker || touchLite) return walker;
      const node = doc.createElement("div");
      node.className = "ct-walker";
      node.setAttribute("aria-hidden", "true");
      const poster = doc.createElement("img");
      poster.className = "ct-walker-poster";
      poster.src = new URL("founder-walk-poster-v2.png", assetBase).href;
      poster.alt = "";
      poster.loading = "lazy";
      poster.decoding = "async";
      node.append(poster);
      strip.append(node);
      walker = node;
      return walker;
    };

    const setupStacked = (source, canvas) => {
      const context = canvas.getContext("webgl", { premultipliedAlpha: false, alpha: true });
      if (!context) return null;
      const makeShader = (type, sourceCode) => {
        const shader = context.createShader(type);
        context.shaderSource(shader, sourceCode);
        context.compileShader(shader);
        if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) return null;
        return shader;
      };
      const vertex = makeShader(
        context.VERTEX_SHADER,
        "attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}",
      );
      const fragment = makeShader(
        context.FRAGMENT_SHADER,
        "precision mediump float;varying vec2 uv;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(uv.x,uv.y*.5)).rgb;float a=texture2D(t,vec2(uv.x,.5+uv.y*.5)).r;gl_FragColor=vec4(c,a);}",
      );
      if (!vertex || !fragment) return null;
      const program = context.createProgram();
      context.attachShader(program, vertex);
      context.attachShader(program, fragment);
      context.linkProgram(program);
      if (!context.getProgramParameter(program, context.LINK_STATUS)) return null;
      context.useProgram(program);
      const buffer = context.createBuffer();
      context.bindBuffer(context.ARRAY_BUFFER, buffer);
      context.bufferData(
        context.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        context.STATIC_DRAW,
      );
      const position = context.getAttribLocation(program, "p");
      context.enableVertexAttribArray(position);
      context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);
      const texture = context.createTexture();
      context.bindTexture(context.TEXTURE_2D, texture);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
      let frame = 0;
      const draw = () => {
        frame = 0;
        if (destroyed) return;
        if (source.readyState >= 2) {
          if (source.videoWidth && canvas.width !== source.videoWidth) {
            canvas.width = source.videoWidth;
            canvas.height = source.videoHeight / 2;
            context.viewport(0, 0, canvas.width, canvas.height);
          }
          if (canvas.width) {
            context.texImage2D(
              context.TEXTURE_2D,
              0,
              context.RGB,
              context.RGB,
              context.UNSIGNED_BYTE,
              source,
            );
            context.drawArrays(context.TRIANGLE_STRIP, 0, 4);
          }
        }
        if (!source.paused) frame = win.requestAnimationFrame(draw);
      };
      const play = () => {
        if (frame) win.cancelAnimationFrame(frame);
        frame = win.requestAnimationFrame(draw);
      };
      const pause = () => {
        if (frame) win.cancelAnimationFrame(frame);
        frame = 0;
      };
      source.addEventListener("play", play);
      source.addEventListener("pause", pause);
      source.addEventListener("loadeddata", draw, { once: true });
      return {
        destroy() {
          pause();
          source.removeEventListener("play", play);
          source.removeEventListener("pause", pause);
          source.removeEventListener("loadeddata", draw);
          context.deleteTexture(texture);
          context.deleteBuffer(buffer);
          context.deleteProgram(program);
        },
      };
    };

    const mountMedia = () => {
      if (destroyed || noMotion || video) return;
      const node = ensureWalker();
      if (!node) return;
      const ua = navigator.userAgent;
      const appleTouch =
        /iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const appleWebKit = /AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua);
      const mode = appleTouch || appleWebKit ? "stacked" : "webm";
      const source = doc.createElement("video");
      source.className =
        mode === "stacked" ? "ct-walker-video ct-walker-src" : "ct-walker-video";
      source.muted = true;
      source.loop = true;
      source.playsInline = true;
      source.preload = "auto";
      source.disablePictureInPicture = true;
      source.setAttribute("muted", "");
      source.setAttribute("playsinline", "");
      source.setAttribute("disablepictureinpicture", "");
      source.addEventListener("playing", () => {
        if (!destroyed) node.setAttribute("data-ready", "");
      });
      node.append(source);
      if (mode === "stacked") {
        const canvas = doc.createElement("canvas");
        canvas.className = "ct-walker-canvas";
        node.append(canvas);
        stacked = setupStacked(source, canvas);
        if (!stacked) {
          source.remove();
          canvas.remove();
          return;
        }
        source.src = new URL("founder-walk-stacked-v2.mp4", assetBase).href;
      } else {
        source.src = new URL("founder-walk-v2.webm", assetBase).href;
      }
      video = source;
    };

    const initGL = () => {
      if (destroyed || noMotion || glTried || glLoading) return;
      const nav = win.navigator;
      if (
        (nav.hardwareConcurrency ?? 8) <= 2 ||
        (nav.deviceMemory ?? 8) <= 2 ||
        nav.connection?.saveData
      ) {
        return;
      }
      glTried = true;
      glLoading = true;
      glCanvas = doc.createElement("canvas");
      glCanvas.className = "ct-gl";
      glCanvas.setAttribute("aria-hidden", "true");
      strip.insertBefore(glCanvas, strip.querySelector(".ct-walker") || track);
      glCanvas.addEventListener("webglcontextlost", () => {
        if (gl) {
          gl.destroy();
          gl = null;
        }
        strip.removeAttribute("data-gl");
        if (glCanvas) glCanvas.remove();
        glCanvas = null;
        glLoading = false;
        layout();
      });
      loadStripGL()
        .then((factory) =>
          factory(
            glCanvas,
            STRIP_BASES,
            tileW,
            () => {
              if (gl && !destroyed) gl.render(offset);
            },
            assetBase,
          ),
        )
        .then((created) => {
          glLoading = false;
          if (destroyed) {
            if (created) created.destroy();
            return;
          }
          if (!created) {
            if (glCanvas) glCanvas.remove();
            glCanvas = null;
            return;
          }
          gl = created;
          strip.setAttribute("data-gl", "");
          tiles.forEach((tile) => {
            tile.style.transform = "";
          });
          layout();
        })
        .catch((error) => {
          glLoading = false;
          if (destroyed) return;
          if (glCanvas) glCanvas.remove();
          glCanvas = null;
          console.warn("[Atlas] WebGL strip unavailable, CSS fallback:", error);
        });
    };

    const onScroll = () => {
      const now = performance.now();
      const elapsed = Math.max(16, now - lastScrollTime);
      const velocity = Math.abs(win.scrollY - lastScrollY) / elapsed;
      lastScrollY = win.scrollY;
      lastScrollTime = now;
      boost = Math.min(0.3, 0.25 * velocity);
      win.clearTimeout(boostTimer);
      boostTimer = win.setTimeout(() => {
        boost = 0;
      }, 150);
    };

    const tick = (now) => {
      if (destroyed || !running) return;
      const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      easedBoost += (boost - easedBoost) * (1 - Math.exp(-dt / 0.35));
      if (video) {
        const rate = 0.65 * (1 + easedBoost);
        if (Math.abs(video.playbackRate - rate) > 0.01) video.playbackRate = rate;
        if (video.paused) {
          const played = video.play();
          if (played && played.catch) played.catch(() => {});
        }
      }
      const node = strip.querySelector(".ct-walker");
      if (video && !video.paused && node && node.hasAttribute("data-ready") && step > 0) {
        offset -= (step / 6.5) * (1 + easedBoost) * dt;
        if (total > 0) {
          while (offset <= -total) offset += total;
        }
        track.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
        if (gl) gl.render(offset);
        else applyEdge();
      }
      raf = win.requestAnimationFrame(tick);
    };

    layout();

    resizeObserver = new ResizeObserver(layout);
    resizeObserver.observe(strip);

    if (touchLite) {
      tileObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          tileObserver.disconnect();
          tileObserver = null;
          tiles.forEach((tile) => {
            const image = tile.querySelector("img");
            if (!image) {
              tile.setAttribute("data-in", "");
              return;
            }
            image.loading = "eager";
            image.fetchPriority = "low";
            const show = () => tile.setAttribute("data-in", "");
            const decode = () => image.decode().then(show, show);
            if (image.complete && image.naturalWidth) decode();
            else {
              image.addEventListener("load", decode, { once: true });
              image.addEventListener("error", show, { once: true });
            }
          });
        },
        { rootMargin: "150% 0px" },
      );
      tileObserver.observe(strip);

      playObserver = new IntersectionObserver(([entry]) => {
        if (!animation) return;
        if (entry.isIntersecting) animation.play();
        else animation.pause();
      });
      playObserver.observe(strip);
    }

    if (!noMotion) {
      scrollHandler = onScroll;
      win.addEventListener("scroll", scrollHandler, { passive: true });
      motionObserver = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          if (running) return;
          running = true;
          lastFrame = 0;
          raf = win.requestAnimationFrame(tick);
        } else {
          running = false;
          if (raf) win.cancelAnimationFrame(raf);
          raf = 0;
          if (video) video.pause();
        }
      });
      motionObserver.observe(strip);
      nearObserver = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          nearObserver.disconnect();
          nearObserver = null;
          mountMedia();
          initGL();
        },
        { rootMargin: "600px 0px" },
      );
      nearObserver.observe(strip);
    }

    __atlasOnHidden("pagehide",
      () => {
        if (destroyed) return;
        destroyed = true;
        running = false;
        if (raf) win.cancelAnimationFrame(raf);
        if (boostTimer) win.clearTimeout(boostTimer);
        if (scrollHandler) win.removeEventListener("scroll", scrollHandler);
        if (animation) animation.cancel();
        if (resizeObserver) resizeObserver.disconnect();
        if (tileObserver) tileObserver.disconnect();
        if (playObserver) playObserver.disconnect();
        if (nearObserver) nearObserver.disconnect();
        if (motionObserver) motionObserver.disconnect();
        if (video) video.pause();
        if (stacked) stacked.destroy();
        if (gl) gl.destroy();
        if (glCanvas) glCanvas.remove();
      },
      { once: true },
    );
  }

  doc.querySelectorAll(".tg").forEach(setupTestimonialsGrow);
  doc.querySelectorAll(".tm").forEach(setupTestimonialSwitcher);
  doc.querySelectorAll(".bc").forEach(setupBrandCta);
  doc.querySelectorAll(".ct-strip").forEach(setupWalkStrip);
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const nav = doc.querySelector('.site-nav nav[aria-label="Main"]') || doc.querySelector(".site-nav nav");
  if (!nav) return;
  const list = nav.querySelector('[role="list"][aria-label="Pages"]');
  if (!list) return;
  const items = Array.from(list.querySelectorAll(":scope > [role='listitem']"));
  const pill = list.querySelector(":scope > span[aria-hidden='true']");
  if (!pill || !items.length) return;

  const EASE = [0.16, 1, 0.3, 1];
  const LEAD = { duration: 280, ease: EASE };
  const TRAIL = { visualDuration: 0.36, bounce: 0.18, delay: 40 };
  const STORE_KEY = "atlas:nav-pill";
  const reduced = doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const activeIndex = () => items.findIndex((item) => item.hasAttribute("data-active"));
  const geom = (index) => {
    const item = items[index];
    return { l: item.offsetLeft, r: item.offsetLeft + item.offsetWidth };
  };

  const cubicBezier = (x1, y1, x2, y2) => {
    const ax = 3 * x1 - 3 * x2 + 1;
    const bx = 3 * x2 - 6 * x1;
    const cx = 3 * x1;
    const ay = 3 * y1 - 3 * y2 + 1;
    const by = 3 * y2 - 6 * y1;
    const cy = 3 * y1;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const distance = sampleX(t) - x;
        if (Math.abs(distance) < 1e-5) break;
        const slope = sampleDX(t);
        if (Math.abs(slope) < 1e-6) break;
        t -= distance / slope;
      }
      return sampleY(t);
    };
  };

  const springFor = (from, to) => {
    const dampingRatio = Math.max(1 - TRAIL.bounce, 0.05);
    const undamped = (2 * Math.PI) / (1.2 * TRAIL.visualDuration);
    const stiffness = undamped * undamped;
    const damping = 2 * dampingRatio * Math.sqrt(stiffness);
    const mass = 1;
    const w0 = Math.sqrt(stiffness / mass);
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    const delta = to - from;
    if (zeta >= 1) {
      const decay = w0;
      return (t) => to - Math.exp(-decay * t) * (delta + decay * delta * t);
    }
    const decay = zeta * w0;
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const A = (decay * delta) / wd;
    const sinC = decay * A + delta * wd;
    const cosC = decay * delta - A * wd;
    const value = (t) => {
      const env = Math.exp(-decay * t);
      return to - env * (A * Math.sin(wd * t) + delta * Math.cos(wd * t));
    };
    value.velocity = (t) => {
      const env = Math.exp(-decay * t);
      return env * (sinC * Math.sin(wd * t) + cosC * Math.cos(wd * t));
    };
    return value;
  };

  let left = 0;
  let right = 0;
  let frame = 0;
  let softFrom = null;
  let morphUntil = 0;

  const render = () => {
    pill.style.transform = `translateX(${left}px)`;
    pill.style.width = `${Math.max(0, right - left)}px`;
  };

  const stop = () => {
    if (frame) {
      win.cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const snap = (index) => {
    stop();
    if (index < 0) {
      pill.style.opacity = "0";
      return;
    }
    const target = geom(index);
    left = target.l;
    right = target.r;
    pill.style.opacity = "1";
    render();
  };

  const animate = (fromLeft, fromRight, index) => {
    const target = geom(index);
    stop();
    left = fromLeft;
    right = fromRight;
    pill.style.opacity = "1";
    render();
    const forward = target.l >= fromLeft;
    const ease = cubicBezier(...LEAD.ease);
    const leadFrom = forward ? fromRight : fromLeft;
    const leadTo = forward ? target.r : target.l;
    const trailFrom = forward ? fromLeft : fromRight;
    const trailTo = forward ? target.l : target.r;
    const spring = springFor(trailFrom, trailTo);
    const width = Math.abs(target.r - target.l);
    const restSpeed = width < 5 ? 0.01 : 2;
    const restDelta = width < 5 ? 0.005 : 0.5;
    const start = win.performance.now();
    const step = (now) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / LEAD.duration);
      const lead = leadFrom + (leadTo - leadFrom) * ease(progress);
      const springTime = Math.max(0, elapsed - TRAIL.delay) / 1000;
      const trail = spring(springTime);
      if (forward) {
        left = trail;
        right = lead;
      } else {
        left = lead;
        right = trail;
      }
      render();
      const leadDone = progress >= 1;
      const trailDone =
        elapsed >= TRAIL.delay &&
        Math.abs(spring.velocity(springTime)) <= restSpeed &&
        Math.abs(trailTo - trail) <= restDelta;
      if (leadDone && trailDone) {
        left = target.l;
        right = target.r;
        render();
        frame = 0;
        return;
      }
      frame = win.requestAnimationFrame(step);
    };
    frame = win.requestAnimationFrame(step);
  };

  const previous = (() => {
    try {
      const raw = win.sessionStorage.getItem(STORE_KEY);
      if (raw === null) return null;
      win.sessionStorage.removeItem(STORE_KEY);
      const parts = raw.split(":").map(Number);
      if (parts.length !== 2 || !parts.every(Number.isFinite)) return null;
      return { l: parts[0], r: parts[1] };
    } catch (error) {
      return null;
    }
  })();

  list.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!link || !list.contains(link)) return;
    if (link.target && link.target !== "_self") return;
    const index = activeIndex();
    if (index < 0) return;
    const current = geom(index);
    try {
      win.sessionStorage.setItem(STORE_KEY, `${current.l}:${current.r}`);
    } catch (error) {}
  });

  const current = activeIndex();
  if (current < 0) {
    snap(-1);
  } else {
    const target = geom(current);
    const jumps = previous !== null && (Math.abs(previous.l - target.l) > 0.5 || Math.abs(previous.r - target.r) > 0.5);
    if (!reduced && jumps) {
      left = previous.l;
      right = previous.r;
      pill.style.opacity = "1";
      render();
      win.requestAnimationFrame(() => {
        animate(previous.l, previous.r, current);
        const item = items[current];
        if (item && item.animate) {
          item.animate(
            [{ filter: "blur(4px)" }, { filter: "blur(0px)" }],
            {
              duration: 350,
              delay: 100,
              easing: "cubic-bezier(0.16, 1, 0.3, 1)",
              fill: "backwards",
            },
          );
        }
      });
    } else {
      snap(current);
    }
  }

  const geometryKey = () => items.map((item) => `${item.offsetLeft}:${item.offsetWidth}`).join("|");
  let lastKey = geometryKey();
  win.__atlasNavPill = {
    remember() {
      const index = activeIndex();
      if (index >= 0) softFrom = geom(index);
      try {
        win.sessionStorage.removeItem(STORE_KEY);
      } catch (error) {}
    },
    refresh() {
      const index = activeIndex();
      if (index < 0) {
        softFrom = null;
        morphUntil = 0;
        pill.style.opacity = "0";
        return;
      }
      if (!reduced && softFrom) {
        const from = softFrom;
        softFrom = null;
        morphUntil = win.performance.now() + 900;
        left = from.l;
        right = from.r;
        pill.style.opacity = "1";
        render();
        win.requestAnimationFrame(() => {
          animate(from.l, from.r, index);
          const item = items[index];
          if (item && item.animate) {
            item.animate(
              [{ filter: "blur(4px)" }, { filter: "blur(0px)" }],
              {
                duration: 350,
                delay: 100,
                easing: "cubic-bezier(0.16, 1, 0.3, 1)",
                fill: "backwards",
              },
            );
          }
        });
      } else {
        softFrom = null;
        morphUntil = 0;
        snap(index);
      }
      lastKey = geometryKey();
    },
  };
  const observer = new ResizeObserver(() => {
    const key = geometryKey();
    if (key === lastKey) return;
    lastKey = key;
    if (win.performance.now() < morphUntil) return;
    snap(activeIndex());
  });
  observer.observe(list);
  items.forEach((item) => observer.observe(item));

  win.addEventListener(
    "pagehide",
    () => {
      observer.disconnect();
      stop();
    },
    { once: true },
  );
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const media = win.matchMedia("(prefers-reduced-motion: reduce)");
  const isReduced = () => media.matches;
  const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
  const cache = new Map();
  let navigating = false;
  let renderedPath = win.location.pathname + win.location.search;

  const main = doc.querySelector("main#main") || doc.querySelector("main");
  if (!main) return;

  const frameOf = () => main.querySelector(":scope > div") || main.firstElementChild;
  const localeOf = (pathname) => {
    const match = pathname.match(/^\/([a-z]{2})(?=\/|$)/);
    return match ? match[1] : "en";
  };
  const locale = localeOf(win.location.pathname);

  try {
    if ("scrollRestoration" in win.history) win.history.scrollRestoration = "manual";
  } catch (error) {}

  Array.from(doc.querySelectorAll("a[href]")).forEach((link) => {
    if (link.closest("main")) return;
    const raw = link.getAttribute("href");
    if (!raw || raw.charAt(0) === "#" || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) return;
    try {
      const url = new win.URL(raw, win.location.href);
      if (url.origin !== win.location.origin) return;
      link.setAttribute("href", url.pathname + url.search + url.hash);
    } catch (error) {}
  });

  const resolve = (href) => {
    try {
      return new win.URL(href, win.location.href);
    } catch (error) {
      return null;
    }
  };

  const fetchPage = (url) => {
    const key = url.pathname + url.search;
    if (cache.has(key)) return cache.get(key);
    const request = win.fetch(url.href, { credentials: "same-origin", cache: "no-cache" }).then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.text();
    });
    cache.set(key, request);
    request.catch(() => cache.delete(key));
    return request;
  };

  const setFrame = (frame, opacity) => {
    if (!frame) return;
    frame.style.transition = "none";
    frame.style.opacity = String(opacity);
  };

  const scrollTop = () => {
    if (win.__atlasScroll && typeof win.__atlasScroll.toTop === "function") win.__atlasScroll.toTop();
    else win.scrollTo({ top: 0, left: 0, behavior: "instant" });
  };
  const scrollHash = () => {
    if (win.__atlasScroll && typeof win.__atlasScroll.toHash === "function") win.__atlasScroll.toHash();
    else {
      const id = decodeURIComponent(win.location.hash.slice(1));
      const target = id ? doc.getElementById(id) : null;
      if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
      else win.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  };

  const syncHeader = (nextDoc) => {
    const selector = '.site-nav nav [role="list"][aria-label="Pages"] > [role="listitem"]';
    const nextItems = Array.from(nextDoc.querySelectorAll(selector));
    const items = Array.from(doc.querySelectorAll(selector));
    if (!nextItems.length || nextItems.length !== items.length) return;
    items.forEach((item, index) => {
      const source = nextItems[index];
      if (source.hasAttribute("data-active")) item.setAttribute("data-active", "");
      else item.removeAttribute("data-active");
      const targetLink = item.querySelector(":scope > a");
      const sourceLink = source.querySelector(":scope > a");
      if (!targetLink || !sourceLink) return;
      targetLink.setAttribute("class", sourceLink.getAttribute("class") || "");
      const current = sourceLink.getAttribute("aria-current");
      if (current) targetLink.setAttribute("aria-current", current);
      else targetLink.removeAttribute("aria-current");
      targetLink.innerHTML = sourceLink.innerHTML;
    });
    if (win.__atlasNavPill && typeof win.__atlasNavPill.refresh === "function") win.__atlasNavPill.refresh();
  };

  const swap = (html, url, options) => {
    const opts = options || {};
    const nextDoc = new win.DOMParser().parseFromString(html, "text/html");
    const nextMain = nextDoc.querySelector("main#main") || nextDoc.querySelector("main");
    if (!nextMain) {
      win.location.assign(url.href);
      return;
    }
    if (opts.history !== false) win.history.pushState({ atlas: 1 }, "", url.href);
    renderedPath = url.pathname + url.search;
    if (nextDoc.title) doc.title = nextDoc.title;
    const nextDescription = nextDoc.querySelector('meta[name="description"]');
    const currentDescription = doc.querySelector('meta[name="description"]');
    if (nextDescription && currentDescription) {
      currentDescription.setAttribute("content", nextDescription.getAttribute("content") || "");
    }
    const nextCanonical = nextDoc.querySelector('link[rel="canonical"]');
    const currentCanonical = doc.querySelector('link[rel="canonical"]');
    if (nextCanonical && currentCanonical) {
      currentCanonical.setAttribute("href", nextCanonical.getAttribute("href") || "");
    }
    win.dispatchEvent(new Event("atlas:pagehide"));
    main.className = nextMain.className;
    main.innerHTML = nextMain.innerHTML;
    syncHeader(nextDoc);
    const frame = frameOf();
    setFrame(frame, 1);
    if (url.hash) scrollHash();
    else scrollTop();
    const inits = win.__atlasPageInits || [];
    for (let i = 0; i < inits.length; i += 1) {
      try {
        inits[i]();
      } catch (error) {}
    }
    const inner = frame && frame.firstElementChild;
    if (!isReduced() && !opts.noIn && inner && inner.animate) {
      inner.animate(
        [
          { opacity: 0, transform: "translateY(16px)" },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { duration: 350, easing: EASE, fill: "backwards" },
      );
    }
    navigating = false;
  };

  const go = (url, options) => {
    const opts = options || {};
    if (navigating) return;
    navigating = true;
    if (win.__atlasNavPill && typeof win.__atlasNavPill.remember === "function") win.__atlasNavPill.remember();
    const frame = frameOf();
    const request = fetchPage(url).catch(() => null);
    const commit = (html) => {
      if (html === null) {
        win.location.assign(url.href);
        return;
      }
      swap(html, url, opts);
    };
    if (!isReduced() && frame && !opts.instant) {
      frame.style.transition = "opacity 150ms ease-out";
      frame.style.opacity = "0";
      win.setTimeout(() => request.then(commit), 280);
    } else {
      request.then(commit);
    }
  };

  try {
    win.history.replaceState({ atlas: 1 }, "", win.location.href);
  } catch (error) {}

  win.addEventListener("popstate", () => {
    navigating = false;
    const url = new win.URL(win.location.href);
    if (url.pathname + url.search === renderedPath) {
      if (url.hash) scrollHash();
      else scrollTop();
      return;
    }
    go(url, { instant: true, history: false });
  });

  win.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    navigating = false;
    setFrame(frameOf(), 1);
  });

  doc.addEventListener("click", (event) => {
    if (navigating || event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!link) return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;
    const url = resolve(link.getAttribute("href") || "");
    if (!url) return;
    if (url.origin !== win.location.origin) return;
    if (!/\.html?$/i.test(url.pathname)) return;
    if (localeOf(url.pathname) !== locale) return;
    if (url.pathname === win.location.pathname) {
      if (!url.hash) {
        event.preventDefault();
        scrollTop();
      }
      return;
    }
    event.preventDefault();
    go(url);
  });
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const button = doc.querySelector('.site-nav button[aria-controls="lang-list"]');
  if (!button) return;
  const wrap = button.parentElement;
  const chevron = button.querySelector("svg:last-of-type");
  const languages = [
    ["en", "English"],
    ["hi", "\u0939\u093f\u0928\u094d\u0926\u0940"],
  ];
  const nameOf = (code) => (languages.find(([key]) => key === code) || languages[0])[1];
  const path = win.location.pathname;
  const match = path.match(/^\/([a-z]{2})(?=\/|$)/);
  const locale = match && languages.some(([code]) => code === match[1]) ? match[1] : "en";
  const rest = () => win.location.pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
  const label = button.querySelector(":scope > span");
  let open = false;
  let menu = null;

  if (label) label.textContent = locale.toUpperCase();
  button.setAttribute("aria-label", `Change language: ${nameOf(locale)}`);

  const checkIcon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="text-atlas-lime"><path d="M20 6 9 17l-5-5"></path></svg>';

  const buildMenu = () => {
    const ul = doc.createElement("ul");
    ul.id = "lang-list";
    ul.className =
      "lang-menu on-dark absolute end-0 top-[calc(100%+14px)] z-10 m-0 w-56 list-none rounded-m border border-paper/10 bg-ink p-1.5 shadow-[0_24px_48px_-16px_rgba(0,0,0,.45)] [--focus:#E7FF25]";
    languages.forEach(([code, name]) => {
      const li = doc.createElement("li");
      const a = doc.createElement("a");
      const current = code === locale;
      a.dataset.langItem = "";
      a.href = `/${code}${rest()}`;
      a.lang = code;
      a.className =
        "flex min-h-11 items-center justify-between rounded-btn px-3 text-sm text-paper no-underline transition-colors duration-150 hover:bg-paper/8 focus-visible:outline-offset-0";
      if (current) a.setAttribute("aria-current", "true");
      const text = doc.createElement("span");
      text.textContent = name;
      a.append(text);
      if (current) a.insertAdjacentHTML("beforeend", checkIcon);
      li.append(a);
      ul.append(li);
    });
    return ul;
  };

  const close = (focusButton) => {
    if (!open) return;
    open = false;
    button.setAttribute("aria-expanded", "false");
    if (chevron) chevron.classList.remove("rotate-180");
    if (menu) {
      menu.remove();
      menu = null;
    }
    if (focusButton) button.focus();
  };

  const openMenu = (focusIndex) => {
    if (open) return;
    open = true;
    menu = buildMenu();
    wrap.append(menu);
    button.setAttribute("aria-expanded", "true");
    if (chevron) chevron.classList.add("rotate-180");
    if (typeof focusIndex === "number") {
      const entries = Array.from(menu.querySelectorAll("[data-lang-item]"));
      if (entries.length) entries[(focusIndex + entries.length) % entries.length].focus();
    }
  };

  const step = (from, delta) => {
    if (!menu) return;
    const entries = Array.from(menu.querySelectorAll("[data-lang-item]"));
    if (!entries.length) return;
    const index = Math.max(0, entries.indexOf(from));
    entries[(index + delta + entries.length) % entries.length].focus();
  };

  const currentIndex = Math.max(
    0,
    languages.findIndex(([code]) => code === locale),
  );

  button.addEventListener("click", () => {
    if (open) close(false);
    else openMenu();
  });
  button.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (open) {
        const entries = Array.from(menu.querySelectorAll("[data-lang-item]"));
        if (entries.length) entries[currentIndex % entries.length].focus();
      } else {
        openMenu(currentIndex);
      }
    } else if (event.key === "Escape") {
      close(false);
    }
  });
  doc.addEventListener("click", (event) => {
    if (open && !wrap.contains(event.target)) close(false);
  });
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) close(true);
  });
  wrap.addEventListener("focusout", (event) => {
    if (open && !wrap.contains(event.relatedTarget)) close(false);
  });
  wrap.addEventListener("keydown", (event) => {
    if (!open || !menu) return;
    const entries = Array.from(menu.querySelectorAll("[data-lang-item]"));
    if (!entries.length) return;
    const index = entries.indexOf(doc.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      step(doc.activeElement, 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      step(doc.activeElement, -1);
    } else if (event.key === "Home") {
      event.preventDefault();
      entries[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      entries[entries.length - 1].focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab" && !menu.contains(event.relatedTarget)) {
      close(false);
    }
  });
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const header = doc.querySelector(".site-nav");
  if (!header) return;
  const nav = header.querySelector("nav");
  const button = header.querySelector('button[aria-controls="mobile-menu"]');
  if (!nav || !button) return;
  const list = nav.querySelector('[role="list"][aria-label="Pages"]');
  if (!list) return;
  const items = Array.from(list.querySelectorAll(":scope > [role='listitem']"));
  const path = win.location.pathname;
  const match = path.match(/^\/([a-z]{2})(?=\/|$)/);
  const locale = match ? match[1] : "en";
  const rest = () => win.location.pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
  const languages = [
    ["en", "English", "EN"],
    ["hi", "\u0939\u093f\u0928\u094d\u0926\u0940", "HI"],
  ];
  const menuIcon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg>';
  const closeIcon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>';
  const globe = nav.querySelector('button[aria-controls="lang-list"] svg');
  let open = false;
  let menu = null;

  const setButton = (expanded) => {
    button.setAttribute("aria-expanded", String(expanded));
    button.setAttribute("aria-label", expanded ? "Close menu" : "Open menu");
    button.innerHTML = `<span aria-hidden="true">Menu</span>${expanded ? closeIcon : menuIcon}`;
  };

  const buildMenu = () => {
    const panel = doc.createElement("div");
    panel.id = "mobile-menu";
    panel.className =
      "on-dark fade-up pointer-events-auto mt-2 w-full max-w-[420px] rounded-[28px] bg-ink p-3 shadow-[0_12px_32px_rgba(0,0,0,.18)] [--focus:#E7FF25] min-[1024px]:hidden";
    panel.style.animationDuration = "400ms";
    const ul = doc.createElement("ul");
    ul.className = "m-0 flex list-none flex-col gap-1 p-0";
    items.forEach((item) => {
      const source = item.querySelector("a");
      if (!source) return;
      const active = item.hasAttribute("data-active");
      const label = source.querySelector(":scope > span:last-child")?.textContent.trim() || "";
      const li = doc.createElement("li");
      const a = doc.createElement("a");
      a.href = source.getAttribute("href");
      a.className = `flex min-h-14 items-center gap-3 rounded-full px-4 font-display text-xl font-medium tracking-[-.02em] no-underline transition-colors duration-200 ${
        active ? "bg-paper text-ink" : "text-paper/70 hover:bg-paper/6 hover:text-paper"
      }`;
      if (active) {
        a.setAttribute("aria-current", "page");
        const icon = source.querySelector(":scope > span[aria-hidden='true'] svg");
        if (icon) {
          const clone = icon.cloneNode(true);
          clone.setAttribute("width", "20");
          clone.setAttribute("height", "20");
          clone.setAttribute("class", "shrink-0 text-ink");
          a.append(clone);
        }
      }
      a.append(doc.createTextNode(label));
      a.addEventListener("click", () => close(false));
      li.append(a);
      ul.append(li);
    });
    panel.append(ul);
    const motion = doc.createElement("div");
    motion.className = "mm-motion";
    const motionLabel = doc.createElement("span");
    motionLabel.className = "mm-motion-label";
    motionLabel.textContent = "Animations";
    const motionGroup = doc.createElement("div");
    motionGroup.className = "mm-motion-group";
    motionGroup.setAttribute("role", "radiogroup");
    motionGroup.setAttribute("aria-label", "Animation mode");
    const liteOn = doc.documentElement.classList.contains("perf-lite");
    [
      ["lite", "Normal"],
      ["full", "Animation"],
    ].forEach(([key, text]) => {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.dataset.motion = key;
      btn.className = "mm-motion-btn";
      btn.setAttribute("role", "radio");
      const isOn = (key === "lite") === liteOn;
      btn.setAttribute("aria-checked", String(isOn));
      btn.textContent = text;
      btn.addEventListener("click", () => {
        if ((key === "lite") === doc.documentElement.classList.contains("perf-lite")) return;
        try {
          localStorage.setItem("atlas:motion", key === "lite" ? "lite" : "full");
        } catch {}
        doc.documentElement.classList.toggle("perf-lite", key === "lite");
        win.location.reload();
      });
      motionGroup.append(btn);
    });
    motion.append(motionLabel, motionGroup);
    panel.append(motion);
    const footer = doc.createElement("div");
    footer.className =
      "mt-3 flex flex-wrap items-center gap-2 border-t border-paper/14 px-3 pt-4";
    if (globe) {
      const clone = globe.cloneNode(true);
      clone.setAttribute("class", "text-paper/60");
      clone.setAttribute("width", "16");
      clone.setAttribute("height", "16");
      footer.append(clone);
    }
    languages.forEach(([code, name, short]) => {
      const a = doc.createElement("a");
      a.href = `/${code}${rest()}`;
      a.className = "inline-flex min-h-11 items-center rounded-s px-2 text-sm font-semibold text-paper no-underline";
      a.textContent = short;
      a.setAttribute("aria-label", name);
      if (code === locale) a.setAttribute("aria-current", "true");
      footer.append(a);
    });
    panel.append(footer);
    return panel;
  };

  const close = (focusButton) => {
    if (!open) return;
    open = false;
    setButton(false);
    if (menu) {
      menu.remove();
      menu = null;
    }
    if (focusButton) button.focus();
  };

  const openMenu = () => {
    if (open) return;
    open = true;
    setButton(true);
    menu = buildMenu();
    nav.insertAdjacentElement("afterend", menu);
  };

  button.addEventListener("click", () => {
    if (open) close(false);
    else openMenu();
  });
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) close(true);
  });
  const desktop = win.matchMedia("(min-width: 1024px)");
  const onChange = (event) => {
    if (event.matches) close(false);
  };
  if (desktop.addEventListener) desktop.addEventListener("change", onChange);
  else desktop.addListener(onChange);
  win.addEventListener(
    "pagehide",
    () => {
      if (desktop.removeEventListener) desktop.removeEventListener("change", onChange);
      else desktop.removeListener(onChange);
    },
    { once: true },
  );
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const shell = doc.querySelector(".ft-shell");
  const inner = shell ? shell.querySelector(".ft-inner") : null;
  if (!shell || !inner) return;
  const root = doc.documentElement;
  const liteOrReduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let top = 0;
  let length = 1;
  let amount = 0;
  let frame = 0;
  let inFooter = false;

  const paint = () => {
    frame = 0;
    const viewport = win.innerHeight;
    const next = top - win.scrollY < 0.3 * viewport;
    if (next !== inFooter) {
      inFooter = next;
      root.toggleAttribute("data-in-footer", next);
    }
    if (liteOrReduced()) {
      inner.style.transform = "";
      return;
    }
    const progress = Math.min(1, Math.max(0, (win.scrollY + viewport - top) / length));
    inner.style.transform = `translate3d(0, ${(-amount * (1 - progress)).toFixed(1)}px, 0)`;
  };
  const schedule = () => {
    if (!frame) frame = win.requestAnimationFrame(paint);
  };
  const measure = () => {
    const rect = shell.getBoundingClientRect();
    top = rect.top + win.scrollY;
    length = Math.max(1, Math.min(rect.height, win.innerHeight));
    amount = (win.innerWidth < 640 ? 0.3 : 0.45) * inner.offsetHeight;
    schedule();
  };
  const observer = new ResizeObserver(measure);
  observer.observe(shell);
  const main = doc.getElementById("main");
  if (main) observer.observe(main);
  win.addEventListener("resize", measure);
  win.addEventListener("scroll", schedule, { passive: true });
  measure();
  win.addEventListener(
    "pagehide",
    () => {
      observer.disconnect();
      win.cancelAnimationFrame(frame);
      win.removeEventListener("resize", measure);
      win.removeEventListener("scroll", schedule);
      inner.style.transform = "";
      root.removeAttribute("data-in-footer");
    },
    { once: true },
  );
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const bar = doc.querySelector(".mb-bar");
  if (!bar) return;
  const hero = doc.querySelector("main [data-hero-cta]") || doc.querySelector("main section");
  const menuButton = doc.querySelector('[aria-controls="mobile-menu"]');
  const zones = new Set();
  let pastHero = !hero;
  let menuOpen = menuButton?.getAttribute("aria-expanded") === "true";

  const update = () => {
    const show = pastHero && zones.size === 0 && !menuOpen;
    bar.toggleAttribute("data-show", show);
    bar.inert = !show;
  };

  let heroObserver = null;
  if (hero) {
    heroObserver = new IntersectionObserver(([entry]) => {
      pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      update();
    });
    heroObserver.observe(hero);
  }

  const zoneObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) zones.add(entry.target);
      else zones.delete(entry.target);
    });
    update();
  });
  doc.querySelectorAll("[data-cta-zone]").forEach((zone) => zoneObserver.observe(zone));

  const menuObserver = new MutationObserver(() => {
    menuOpen = menuButton?.getAttribute("aria-expanded") === "true";
    update();
  });
  if (menuButton) {
    menuObserver.observe(menuButton, {
      attributes: true,
      attributeFilter: ["aria-expanded"],
    });
  }
  update();

  __atlasOnHidden("pagehide",
    () => {
      if (heroObserver) heroObserver.disconnect();
      zoneObserver.disconnect();
      menuObserver.disconnect();
    },
    { once: true },
  );
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const button = doc.querySelector(".cl-btn");
  if (!button) return;
  const tip = doc.querySelector("p.cl-hide-m");
  const nav = doc.querySelector(".site-nav nav");
  const contactLink = Array.from(nav?.querySelectorAll("a[href]") || []).find((link) =>
    (link.getAttribute("href") || "").includes("contact/"),
  );
  const bookLink = nav?.querySelector('a[data-cta="book-call"]');
  const contactBase = (contactLink?.getAttribute("href") || "contact/index.html").split("#")[0];
  const bookHref = bookLink?.getAttribute("href") || `${contactBase}#contact-options`;
  const messageHref = `${contactBase}#contact-form`;
  const mark = doc.querySelector('img[src*="atlas-mark-lime"]') || doc.querySelector('img[src*="atlas-mark"]');
  const markSrc = mark?.getAttribute("src") || "";
  let open = false;
  let panel = null;
  let closeButton = null;
  let tipTimer = 0;

  const hideTip = () => {
    if (tip) tip.hidden = true;
    if (tipTimer) {
      win.clearTimeout(tipTimer);
      tipTimer = 0;
    }
  };

  if (tip) {
    tipTimer = win.setTimeout(() => {
      if (!open) hideTip();
    }, 9000);
  }

  const close = (restore) => {
    if (!open) return;
    open = false;
    button.removeAttribute("data-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open chat");
    if (panel) {
      panel.remove();
      panel = null;
      closeButton = null;
    }
    if (restore) button.focus();
  };

  const build = () => {
    const element = doc.createElement("div");
    element.id = "chat-panel";
    element.dataset.chat = "";
    element.setAttribute("role", "dialog");
    element.setAttribute("aria-modal", "false");
    element.setAttribute("aria-labelledby", "chat-title");
    element.className =
      "cl-hide-m fade-up fixed end-3 z-[61] w-[min(380px,calc(100vw-24px))] rounded-card border border-line-soft bg-white p-5 shadow-l sm:bottom-24! sm:end-6";
    element.style.bottom = "calc(148px + env(safe-area-inset-bottom))";
    element.style.animationDuration = "400ms";
    const icon = markSrc
      ? `<img src="${markSrc}" alt="" width="20" height="20" class="size-5">`
      : '<span class="font-display text-xl font-semibold text-atlas-lime">A</span>';
    element.innerHTML = `
      <div class="mb-4 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <span class="flex size-9 items-center justify-center rounded-btn bg-atlas-green">${icon}</span>
          <h2 id="chat-title" class="m-0 text-lg tracking-[-.01em]">Chat with Atlas</h2>
        </div>
        <button type="button" aria-label="Close chat" class="flex size-11 cursor-pointer items-center justify-center rounded-btn border border-line bg-white text-ink">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
        </button>
      </div>
      <p class="m-0 rounded-btn bg-mist px-3.5 py-3 text-sm leading-relaxed text-ink">Live chat is coming soon. Book a free call or send us a message and we'll reply within 24 hours.</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <a href="${bookHref}" class="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-atlas-lime px-4 text-sm font-semibold text-ink no-underline">Book a free call</a>
        <a href="${messageHref}" class="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink no-underline">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
          Send a message
        </a>
      </div>`;
    closeButton = element.querySelector("button");
    closeButton.addEventListener("click", () => close(true));
    return element;
  };

  const openPanel = () => {
    if (open) return;
    open = true;
    hideTip();
    panel = build();
    doc.body.append(panel);
    button.setAttribute("data-open", "");
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-label", "Close chat");
    closeButton?.focus();
  };

  button.setAttribute("aria-controls", "chat-panel");
  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", () => {
    if (open) close(false);
    else openPanel();
  });
  doc.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) close(true);
  });
  win.addEventListener("pagehide", () => close(false), { once: true });
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  let lenis = null;
  const reduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const set = (instance) => {
    lenis = instance;
  };
  const toTop = () => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    win.scrollTo({ top: 0, left: 0, behavior: "instant" });
  };
  const toHash = () => {
    const id = decodeURIComponent(win.location.hash.slice(1));
    const target = id ? doc.getElementById(id) : null;
    if (!target) return toTop();
    if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
    else target.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const instant = (y) => {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else win.scrollTo({ top: y, left: 0, behavior: "instant" });
  };
  const smooth = (y) => {
    if (lenis) lenis.scrollTo(y, { duration: 1 });
    else win.scrollTo({ top: y, left: 0, behavior: reduced() ? "instant" : "smooth" });
  };
  win.__atlasScroll = { set, toTop, toHash, instant, smooth };

  const script = doc.currentScript || doc.querySelector('script[src*="site.js"]');
  const src =
    script && script.src
      ? new URL("lenis-1.3.27.js", script.src).href
      : "../assets/js/lenis-1.3.27.js";
  let loading = null;
  win.__atlasLoadLenis = () => {
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const element = doc.createElement("script");
      element.src = src;
      element.onload = () => {
        const chunk = (win.webpackChunk_N_E || []).find(
          (entry) => Array.isArray(entry) && entry[0] && entry[0][0] === 5792,
        );
        const factory = chunk && chunk[1] && chunk[1][65792];
        if (typeof factory !== "function") {
          reject(new Error("Lenis chunk not found"));
          return;
        }
        const exported = {};
        factory({}, exported, {
          r() {},
          d(target, definition) {
            Object.keys(definition).forEach((key) => {
              Object.defineProperty(target, key, { enumerable: true, get: definition[key] });
            });
          },
        });
        resolve(exported.default);
      };
      element.onerror = () => reject(new Error("Lenis failed to load"));
      doc.head.appendChild(element);
    });
    return loading;
  };
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const button = doc.querySelector(".ft-top-btn");
  if (!button) return;
  button.addEventListener("click", () => {
    win.__atlasScroll.smooth(0);
    const main = doc.getElementById("main");
    if (main && typeof main.focus === "function") main.focus({ preventScroll: true });
  });
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const reduced = doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let readyTimer = 0;
  let idleId = 0;
  let stopped = false;

  const markReady = () => {
    if (stopped) return;
    if (doc.documentElement.classList.contains("splash-active")) {
      win.addEventListener("atlas:splash-end", markReady, { once: true });
      return;
    }
    doc.documentElement.classList.add("motion-ready");
    if (!reduced) {
      win.__atlasLoadLenis()
        .then((Lenis) => {
          if (stopped) return;
          win.__atlasScroll.set(
            new Lenis({ autoRaf: true, lerp: 0.12, anchors: { duration: 1 } }),
          );
        })
        .catch(() => {});
    }
  };
  const queueReady = () => {
    readyTimer = win.setTimeout(() => {
      if (stopped) return;
      if ("requestIdleCallback" in win) {
        idleId = win.requestIdleCallback(markReady, { timeout: 2000 });
      } else {
        markReady();
      }
    }, 600);
  };
  if (doc.readyState === "complete") queueReady();
  else win.addEventListener("load", queueReady, { once: true });

  const offObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.toggleAttribute("data-off", !entry.isIntersecting);
    });
  });
  const fadeObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute("data-in", "");
        fadeObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.15 },
  );
  const seen = new WeakSet();
  let scanFrame = 0;
  const scan = () => {
    scanFrame = 0;
    doc.querySelectorAll(".marquee, [data-fade-m]").forEach((element) => {
      if (seen.has(element)) return;
      seen.add(element);
      if (element.hasAttribute("data-fade-m")) fadeObserver.observe(element);
      else offObserver.observe(element);
    });
  };
  const mutationObserver = new MutationObserver((mutations) => {
    if (scanFrame) return;
    const relevant = mutations.some((mutation) =>
      Array.from(mutation.addedNodes).some(
        (node) =>
          node instanceof Element &&
          (node.matches(".marquee, [data-fade-m]") ||
            node.querySelector(".marquee, [data-fade-m]")),
      ),
    );
    if (relevant) scanFrame = win.requestAnimationFrame(scan);
  });
  scan();
  mutationObserver.observe(doc.body, { childList: true, subtree: true });

  const hoverFine = win.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let pointerFrame = 0;
  let lastEvent = null;
  let removePointer = () => {};

  if (!reduced && hoverFine) {
    const paint = () => {
      pointerFrame = 0;
      const event = lastEvent;
      if (!event) return;
      const target = event.target;
      if (!target || typeof target.closest !== "function") return;
      const magnetic = target.closest("[data-magnetic]");
      if (magnetic) {
        const rect = magnetic.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        magnetic.style.transform = `translate3d(${(6 * x).toFixed(1)}px, ${(6 * y).toFixed(1)}px, 0)`;
      }
      const tilt = target.closest("[data-tilt]");
      if (tilt) {
        const rect = tilt.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        tilt.style.setProperty("--rx", `${(-(2 * y * 4)).toFixed(2)}deg`);
        tilt.style.setProperty("--ry", `${(2 * x * 4).toFixed(2)}deg`);
      }
      const glow = target.closest("[data-glow]");
      if (glow) {
        const rect = glow.getBoundingClientRect();
        glow.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        glow.style.setProperty("--my", `${event.clientY - rect.top}px`);
      }
      const parallax = target.closest("[data-parallax]");
      if (parallax) {
        const rect = parallax.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        parallax.querySelectorAll("[data-depth]").forEach((layer) => {
          const depth = Number(layer.dataset.depth) || 0;
          layer.style.transform = `translate3d(${(x * depth * 10).toFixed(1)}px, ${(y * depth * 10).toFixed(1)}px, 0)`;
        });
      }
    };
    const onMove = (event) => {
      lastEvent = event;
      if (!pointerFrame) pointerFrame = win.requestAnimationFrame(paint);
    };
    const onOut = (event) => {
      const target = event.target;
      if (!target || typeof target.closest !== "function") return;
      const related = event.relatedTarget;
      const leaving = (selector) => {
        const element = target.closest(selector);
        return element && !(related && element.contains(related)) ? element : null;
      };
      const magnetic = leaving("[data-magnetic]");
      if (magnetic) magnetic.style.transform = "";
      const tilt = leaving("[data-tilt]");
      if (tilt) {
        tilt.style.removeProperty("--rx");
        tilt.style.removeProperty("--ry");
      }
      const parallax = leaving("[data-parallax]");
      if (parallax) {
        parallax.querySelectorAll("[data-depth]").forEach((layer) => {
          layer.style.transform = "";
        });
      }
    };
    doc.addEventListener("pointermove", onMove, { passive: true });
    doc.addEventListener("pointerout", onOut, { passive: true });
    removePointer = () => {
      doc.removeEventListener("pointermove", onMove);
      doc.removeEventListener("pointerout", onOut);
      if (pointerFrame) win.cancelAnimationFrame(pointerFrame);
    };
  }

  win.addEventListener(
    "pagehide",
    () => {
      stopped = true;
      win.clearTimeout(readyTimer);
      if (idleId && "cancelIdleCallback" in win) win.cancelIdleCallback(idleId);
      win.removeEventListener("load", queueReady);
      win.removeEventListener("atlas:splash-end", markReady);
      offObserver.disconnect();
      fadeObserver.disconnect();
      mutationObserver.disconnect();
      if (scanFrame) win.cancelAnimationFrame(scanFrame);
      removePointer();
    },
    { once: true },
  );
})();

(() => {
  "use strict";
  const win = window;
  const doc = document;
  const wrapper = doc.querySelector(".ft-word");
  const canvas = wrapper ? wrapper.querySelector(".ft-word-canvas") : null;
  if (!wrapper || !canvas) return;
  const context = canvas.getContext("2d");
  if (!context) return;
  const footer = wrapper.closest("footer") || wrapper;
  const liteOrReduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stops = [
    [0, [249, 249, 249]],
    [0.2, [87, 173, 21]],
    [0.6, [165, 238, 16]],
    [1, [231, 255, 37]],
  ];
  const palette = Array.from({ length: 17 }, (_, index) => {
    const value = index / 16;
    for (let stop = 1; stop < stops.length; stop++) {
      const [end, endColor] = stops[stop];
      const [start, startColor] = stops[stop - 1];
      if (value <= end) {
        const amount = (value - start) / (end - start);
        return `rgb(${startColor
          .map((channel, channelIndex) =>
            Math.round(channel + (endColor[channelIndex] - channel) * amount),
          )
          .join(",")})`;
      }
    }
    return "rgb(231,255,37)";
  });
  const base = doc.createElement("canvas");
  const baseContext = base.getContext("2d", { willReadFrequently: true });
  const font =
    win.getComputedStyle(doc.documentElement).getPropertyValue("--font-geist").trim() ||
    "sans-serif";
  let width = 0;
  let height = 0;
  let ratio = 1;
  let step = 7;
  let radius = 3;
  let count = 0;
  let baseX = new Float32Array(0);
  let baseY = new Float32Array(0);
  let displacementX = new Float32Array(0);
  let displacementY = new Float32Array(0);
  let forceX = new Float32Array(0);
  let forceY = new Float32Array(0);
  let lastKey = "";
  let frame = 0;
  let visible = true;
  let destroyed = false;
  let resizeTimer = 0;
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, time: 0, active: false };

  const draw = () => {
    if (destroyed) return;
    const nextWidth = wrapper.clientWidth;
    const key = `${nextWidth}x${wrapper.clientHeight}`;
    if (!nextWidth || key === lastKey) return;
    lastKey = key;
    ratio = Math.min(1.5, win.devicePixelRatio || 1);
    step = nextWidth < 640 ? 5 : 7;
    radius = 0.45 * step;
    const measure = doc.createElement("canvas").getContext("2d");
    measure.font = `800 100px ${font}`;
    const metrics = measure.measureText("Atlas");
    const textWidth =
      metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
    const textHeight =
      metrics.actualBoundingBoxAscent + Math.max(0, metrics.actualBoundingBoxDescent);
    const scale = nextWidth / textWidth;
    if (nextWidth < 640) wrapper.style.minHeight = `${Math.ceil(scale * textHeight + 12)}px`;
    else wrapper.style.minHeight = "";
    const nextHeight = wrapper.clientHeight;
    if (nextHeight < 20) return;
    const fontSize = Math.min(scale, (nextHeight - 12) / textHeight);
    const descent = Math.max(0, metrics.actualBoundingBoxDescent * fontSize);
    const scratch = doc.createElement("canvas");
    scratch.width = nextWidth;
    scratch.height = nextHeight;
    const scratchContext = scratch.getContext("2d", { willReadFrequently: true });
    scratchContext.font = `800 ${100 * fontSize}px ${font}`;
    scratchContext.textBaseline = "alphabetic";
    scratchContext.fillStyle = "#000";
    scratchContext.fillText(
      "Atlas",
      (nextWidth - textWidth * fontSize) / 2 + metrics.actualBoundingBoxLeft * fontSize,
      nextHeight - descent,
    );
    const pixels = scratchContext.getImageData(0, 0, nextWidth, nextHeight).data;
    const columns = Math.floor(nextWidth / step);
    const startX = (nextWidth - columns * step) / 2 + step / 2;
    const pointsX = [];
    const pointsY = [];
    for (let y = nextHeight - step / 2; y > 0; y -= step) {
      for (let column = 0; column < columns; column++) {
        const x = startX + column * step;
        if (pixels[(Math.floor(y) * nextWidth + Math.floor(x)) * 4 + 3] > 110) {
          pointsX.push(x);
          pointsY.push(y);
        }
      }
    }
    width = nextWidth;
    height = nextHeight;
    count = pointsX.length;
    baseX = Float32Array.from(pointsX);
    baseY = Float32Array.from(pointsY);
    displacementX = new Float32Array(count);
    displacementY = new Float32Array(count);
    forceX = new Float32Array(count);
    forceY = new Float32Array(count);
    base.width = Math.round(width * ratio);
    base.height = Math.round(height * ratio);
    baseContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    baseContext.clearRect(0, 0, width, height);
    baseContext.fillStyle = palette[0];
    baseContext.beginPath();
    for (let index = 0; index < count; index++) {
      baseContext.moveTo(baseX[index] + radius, baseY[index]);
      baseContext.arc(baseX[index], baseY[index], radius, 0, Math.PI * 2);
    }
    baseContext.fill();
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(base, 0, 0);
  };

  const render = () => {
    frame = 0;
    if (destroyed || !visible || !count) return;
    const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
    const moved = [];
    const colors = new Uint8Array(count);
    for (let index = 0; index < count; index++) {
      let addX = 0;
      let addY = 0;
      if (pointer.active) {
        const dx = baseX[index] + displacementX[index] - pointer.x;
        const dy = baseY[index] + displacementY[index] - pointer.y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < 19600 && distanceSquared > 0.01) {
          const distance = Math.sqrt(distanceSquared);
          const falloff = 1 - distance / 140;
          const strength = falloff * falloff;
          const force = strength * (1.6 + 0.22 * Math.min(pointerSpeed, 40));
          const nx = dx / distance;
          const ny = dy / distance;
          const swirl = pointer.vx * ny - pointer.vy * nx > 0 ? 0.35 : -0.35;
          addX += nx * force - ny * force * swirl + pointer.vx * strength * 0.12;
          addY += ny * force + nx * force * swirl + pointer.vy * strength * 0.12;
        }
      }
      const nextForceX = (forceX[index] + addX - 0.07 * displacementX[index]) * 0.78;
      const nextForceY = (forceY[index] + addY - 0.07 * displacementY[index]) * 0.78;
      let nextX = displacementX[index] + nextForceX;
      let nextY = displacementY[index] + nextForceY;
      if (
        Math.abs(nextX) < 0.05 &&
        Math.abs(nextY) < 0.05 &&
        Math.abs(nextForceX) < 0.05 &&
        Math.abs(nextForceY) < 0.05
      ) {
        nextX = 0;
        nextY = 0;
      }
      forceX[index] = nextForceX;
      forceY[index] = nextForceY;
      displacementX[index] = nextX;
      displacementY[index] = nextY;
      if (nextX || nextY) {
        moved.push(index);
        colors[index] = Math.max(
          1,
          Math.min(16, Math.round((Math.hypot(nextX, nextY) / 36) * 16)),
        );
      }
    }
    pointer.vx *= 0.85;
    pointer.vy *= 0.85;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(base, 0, 0);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const clearRadius = step / 2;
    moved.forEach((index) => {
      context.clearRect(
        baseX[index] - clearRadius,
        baseY[index] - clearRadius,
        step,
        step,
      );
    });
    for (let color = 1; color <= 16; color++) {
      context.beginPath();
      let painted = false;
      for (const index of moved) {
        if (colors[index] !== color) continue;
        const x = baseX[index] + displacementX[index];
        const y = baseY[index] + displacementY[index];
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
        painted = true;
      }
      if (painted) {
        context.fillStyle = palette[color];
        context.fill();
      }
    }
    if (moved.length || pointer.active) frame = win.requestAnimationFrame(render);
  };

  const movePointer = (clientX, clientY) => {
    if (!visible || destroyed || doc.hidden) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const now = win.performance.now();
    if (pointer.active) {
      const factor = 16.7 / Math.max(8, now - pointer.time);
      pointer.vx = 0.5 * pointer.vx + (x - pointer.x) * factor * 0.5;
      pointer.vy = 0.5 * pointer.vy + (y - pointer.y) * factor * 0.5;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.time = now;
    pointer.active = true;
    if (!frame) frame = win.requestAnimationFrame(render);
  };
  const leavePointer = () => {
    pointer.active = false;
    pointer.vx = 0;
    pointer.vy = 0;
  };
  const onPointer = (event) => {
    if (event.pointerType !== "touch") movePointer(event.clientX, event.clientY);
  };
  const onTouch = (event) => {
    const touch = event.touches[0];
    if (touch) movePointer(touch.clientX, touch.clientY);
  };

  draw();
  const resizeObserver = new ResizeObserver(() => {
    win.clearTimeout(resizeTimer);
    resizeTimer = win.setTimeout(() => {
      lastKey = "";
      draw();
    }, 150);
  });
  resizeObserver.observe(wrapper);
  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (!visible && frame) {
        win.cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    { rootMargin: "100% 0px" },
  );
  intersectionObserver.observe(canvas);
  if (doc.fonts && doc.fonts.load) {
    doc.fonts.load(`800 100px ${font}`, "Atlas").then(() => {
      lastKey = "";
      draw();
    });
  }
  if (!liteOrReduced()) {
    footer.addEventListener("pointermove", onPointer);
    footer.addEventListener("pointerleave", leavePointer);
    footer.addEventListener("touchstart", onTouch, { passive: true });
    footer.addEventListener("touchmove", onTouch, { passive: true });
    footer.addEventListener("touchend", leavePointer, { passive: true });
    footer.addEventListener("touchcancel", leavePointer, { passive: true });
  }
  win.addEventListener(
    "pagehide",
    () => {
      destroyed = true;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      if (frame) win.cancelAnimationFrame(frame);
      win.clearTimeout(resizeTimer);
      footer.removeEventListener("pointermove", onPointer);
      footer.removeEventListener("pointerleave", leavePointer);
      footer.removeEventListener("touchstart", onTouch);
      footer.removeEventListener("touchmove", onTouch);
      footer.removeEventListener("touchend", leavePointer);
      footer.removeEventListener("touchcancel", leavePointer);
    },
    { once: true },
  );
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const doc = document;
  const section = doc.querySelector('section[aria-label="Filter articles"]');
  if (!section) return;
  const buttons = Array.from(section.querySelectorAll('[role="group"] button'));
  const list = section.querySelector("ul");
  if (!buttons.length || !list) return;
  const items = Array.from(list.children);
  const activeClasses = ["border-ink", "bg-ink", "text-paper"];
  const idleClasses = [
    "border-line",
    "bg-white",
    "text-ink-soft",
    "hover:border-ink",
    "hover:text-ink",
  ];
  const apply = (filter) => {
    buttons.forEach((button) => {
      const active = button.textContent.trim() === filter;
      button.setAttribute("aria-pressed", String(active));
      activeClasses.forEach((name) => button.classList.toggle(name, active));
      idleClasses.forEach((name) => button.classList.toggle(name, !active));
    });
    items.forEach((item) => {
      const category =
        item.querySelector(".mono-label")?.textContent.trim() ||
        item.querySelector(".ac-cat")?.textContent.trim() ||
        "";
      item.hidden = filter !== "All" && category !== filter;
    });
  };
  buttons.forEach((button) => {
    button.addEventListener("click", () => apply(button.textContent.trim()));
  });
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const doc = document;
  const section = doc.getElementById("mark");
  if (!section) return;
  const pieces = Array.from(section.querySelectorAll(".mk-big .mk-piece"));
  const items = Array.from(section.querySelectorAll(".mk-item"));
  if (pieces.length !== 4 || items.length !== 5) return;
  const mapping = [0, 2, 1, 3, -1];
  const select = (itemIndex) => {
    const target = mapping[itemIndex];
    pieces.forEach((piece, index) => {
      piece.dataset.state =
        target < 0 || index === target ? "on" : "dim";
    });
    items.forEach((item, index) => {
      item.toggleAttribute("data-on", target < 0 || index === itemIndex);
    });
  };
  const reset = () => {
    pieces.forEach((piece) => {
      piece.dataset.state = "rest";
    });
    items.forEach((item) => item.removeAttribute("data-on"));
  };
  const hoverFine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  items.forEach((item, index) => {
    if (hoverFine) {
      item.addEventListener("pointerenter", () => select(index));
      item.addEventListener("pointerleave", reset);
    }
    item.addEventListener("focus", () => select(index));
    item.addEventListener("blur", (event) => {
      if (!item.contains(event.relatedTarget)) reset();
    });
  });
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const form = doc.getElementById("contact-form");
  if (!form) return;
  const name = doc.getElementById("cf-name");
  const email = doc.getElementById("cf-email");
  const company = doc.getElementById("cf-company");
  const projectType = doc.getElementById("cf-projectType");
  const message = doc.getElementById("cf-message");
  const consent = doc.getElementById("cf-consent");
  const website = doc.getElementById("cf-website");
  const counter = doc.getElementById("message-count");
  const submit = form.querySelector('button[type="submit"]');
  if (!name || !email || !company || !projectType || !message || !consent || !submit) return;

  const status = doc.createElement("p");
  status.id = "form-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.hidden = true;
  form.insertBefore(status, submit);

  const originalDescribedBy = new WeakMap();
  [name, email, company, projectType, message, consent].forEach((field) => {
    originalDescribedBy.set(field, field.getAttribute("aria-describedby") || "");
  });
  let submitted = false;

  const errorFor = (field) => doc.getElementById(`${field.id}-error`);
  const clearError = (field) => {
    const error = errorFor(field);
    if (error) error.remove();
    field.removeAttribute("aria-invalid");
    const original = originalDescribedBy.get(field) || "";
    if (original) field.setAttribute("aria-describedby", original);
    else field.removeAttribute("aria-describedby");
  };
  const setError = (field, text) => {
    let error = errorFor(field);
    if (!error) {
      error = doc.createElement("p");
      error.id = `${field.id}-error`;
      error.className = "m-0 mt-1.5 text-sm text-[#b42318]";
      const anchor = field.type === "checkbox" ? field.closest("label") || field : field;
      anchor.insertAdjacentElement("afterend", error);
    }
    error.textContent = text;
    field.setAttribute("aria-invalid", "true");
    const ids = new Set(
      (originalDescribedBy.get(field) || "").split(/\s+/).filter(Boolean),
    );
    ids.add(error.id);
    field.setAttribute("aria-describedby", Array.from(ids).join(" "));
  };

  const validate = (field) => {
    if (!field) return true;
    const value = field.type === "checkbox" ? field.checked : field.value;
    let error = "";
    if (field === name || field === company) {
      if (String(value).trim().length < 2) error = "Please enter at least 2 characters.";
    } else if (field === email) {
      if (!String(value).trim()) error = "Please enter your email.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim()))
        error = "Please enter a valid email address.";
    } else if (field === projectType) {
      if (!String(value)) error = "Please choose a project type.";
    } else if (field === message) {
      const length = String(value).trim().length;
      const minimum = Number(field.minLength) || 30;
      if (length < minimum)
        error = `Please add ${minimum - length} more character${minimum - length === 1 ? "" : "s"}.`;
    } else if (field === consent) {
      if (!value) error = "Please agree before sending.";
    }
    if (error) {
      setError(field, error);
      return false;
    }
    clearError(field);
    return true;
  };

  const updateCount = () => {
    if (!counter) return;
    const minimum = Number(message.minLength) || 30;
    const length = message.value.length;
    counter.textContent = `${length} / ${minimum} min`;
    const enough = length >= minimum;
    counter.classList.toggle("text-atlas-green", enough);
    counter.classList.toggle("text-muted", !enough);
  };
  message.addEventListener("input", updateCount);
  updateCount();

  [name, email, company, projectType, message, consent].forEach((field) => {
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") clearError(field);
    });
    field.addEventListener("change", () => {
      if (field.getAttribute("aria-invalid") === "true") clearError(field);
    });
    field.addEventListener("blur", () => {
      if (submitted || (field.type !== "checkbox" && field.value)) validate(field);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted = true;
    const fields = [name, email, company, projectType, message, consent];
    const valid = fields.map((field) => validate(field)).every(Boolean);
    if (!valid) {
      status.hidden = false;
      status.className = "m-0 rounded-btn bg-[#fef3f2] px-4 py-3 text-sm text-[#b42318]";
      status.textContent = "Please check the highlighted fields and try again.";
      fields.find((field) => field.getAttribute("aria-invalid") === "true")?.focus();
      return;
    }
    if (website && website.value) {
      status.hidden = false;
      status.className = "m-0 rounded-btn bg-mist px-4 py-3 text-sm text-ink";
      status.textContent = "Thanks! Your message has been received.";
      form.reset();
      updateCount();
      return;
    }

    const preference =
      form.querySelector('input[name="contactPref"]:checked')?.value || "Email";
    const details = [
      `Name: ${name.value.trim()}`,
      `Email: ${email.value.trim()}`,
      `Company / project: ${company.value.trim()}`,
      `Project type: ${projectType.value}`,
      `Preferred contact: ${preference}`,
      "",
      message.value.trim(),
    ].join("\n");
    const subject = `Project inquiry from ${company.value.trim()}`;
    const whatsapp = `https://wa.me/212658447588?text=${encodeURIComponent(
      `Hi Atlas, I'd like to talk about a project.\n\n${details}`,
    )}`;
    const mailto = `mailto:hello@atlasuiuxdesign.com?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(details)}`;

    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    status.hidden = false;
    status.className = "m-0 rounded-btn bg-mist px-4 py-3 text-sm text-ink";
    status.textContent =
      preference === "WhatsApp"
        ? "Opening WhatsApp with your project details."
        : "Opening your email app with your project details.";
    if (preference === "WhatsApp") win.open(whatsapp, "_blank", "noopener");
    else win.location.href = mailto;
    win.setTimeout(() => {
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
    }, 1200);
  });
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();

(() => {
  "use strict";
  const __pageInit = () => {
    "use strict";
  const win = window;
  const doc = document;
  const supports = (value) => {
    try {
      return typeof win.CSS?.supports === "function" && win.CSS.supports(value);
    } catch (error) {
      return false;
    }
  };
  const isReduced = () => doc.documentElement.classList.contains("perf-lite") || win.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!supports("animation-timeline: view()") && !isReduced() && "IntersectionObserver" in win) {
    const targets = Array.from(doc.querySelectorAll(".reveal")).filter((el) => {
      return el.getBoundingClientRect().top > win.innerHeight * 0.9;
    });

    targets.forEach((el) => {
      el.style.opacity = "0";
      el.style.filter = "blur(6px)";
      el.style.transform = "translateY(40px)";
      el.style.willChange = "opacity, transform, filter";
    });

    const io = new win.IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, index) => {
            const el = entry.target;
            io.unobserve(el);
            const anim = el.animate(
              [
                { opacity: 0, filter: "blur(6px)", transform: "translateY(40px)" },
                { opacity: 1, filter: "blur(0px)", transform: "translateY(0px)" },
              ],
              {
                duration: 650,
                delay: Math.min(index * 60, 180),
                easing: "cubic-bezier(0.16, 1, 0.3, 1)",
                fill: "both",
              },
            );
            const clear = () => {
              el.style.opacity = "";
              el.style.filter = "";
              el.style.transform = "";
              el.style.willChange = "";
            };
            anim.onfinish = clear;
            anim.oncancel = clear;
          });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
    );

    targets.forEach((el) => io.observe(el));
    __atlasOnHidden("pagehide", () => io.disconnect(), { once: true });
  }

  const bars = Array.from(doc.querySelectorAll(".scroll-progress"));
  if (!supports("animation-timeline: scroll()") && bars.length) {
    let frame = 0;
    const paint = () => {
      frame = 0;
      const root = doc.documentElement;
      const max = Math.max(1, root.scrollHeight - win.innerHeight);
      const progress = Math.min(1, Math.max(0, (win.scrollY || root.scrollTop) / max));
      bars.forEach((bar) => {
        bar.style.transform = `scaleX(${progress})`;
      });
    };
    const schedule = () => {
      if (!frame) frame = win.requestAnimationFrame(paint);
    };
    win.addEventListener("scroll", schedule, { passive: true });
    win.addEventListener("resize", schedule, { passive: true });
    win.addEventListener("load", schedule, { once: true });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(schedule).catch(() => {});
    schedule();
    __atlasOnHidden("pagehide",
      () => {
        win.removeEventListener("scroll", schedule);
        win.removeEventListener("resize", schedule);
        if (frame) win.cancelAnimationFrame(frame);
      },
      { once: true },
    );
  }
  };
  window.__atlasPageInits.push(__pageInit);
  __pageInit();
})();