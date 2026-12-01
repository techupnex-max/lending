/**
 * UPNEX — Основной скрипт (Buzzworthy Studio /services/ Edition):
 * 0. Кинематографическая анимация входа (Wildcatter LA + TheQuake)
 * 1. Telegram-ссылки и форма заявок
 * 2. Шапка при скролле + прогресс-бар + мобильное меню
 * 3. 3D-сфера / орбитальная сетка на Canvas в Hero (реакция на курсор и скролл)
 * 4. По-буквенный 3D-ротатор слов (как Results-driven / Compelling на buzzworthystudio.com/services/)
 * 5. Кинетическая бегущая строка (Velocity Marquee с реакцией на скорость/направление скролла)
 * 6. Buzzworthy Split-Roll hover, пословный reveal заголовков, draw-line, scroll-scrub текста и этапов
 * 7. 3D-tilt + Spotlight-блик карточек + Scroll-velocity Skew
 * 8. Анимация счётчиков, параллакс, плавный FAQ, кастомный курсор с метками, AI-виджет
 */

(function () {
  "use strict";

  /* =========================================================================
     НАСТРОЙКИ (удобно менять в одном месте)
     ========================================================================= */
  var TG_USERNAME = "husq52";
  var ENABLE_INTRO = true;             // false — отключить прелоадер входа
  var INTRO_DURATION_FULL = 1650;      // Длительность входа на главной (мс)
  var INTRO_DURATION_FAST = 520;       // Длительность перехода на внутренних страницах (мс)
  var KINETIC_WORD_INTERVAL = 2700;    // Смена слов в 3D-ротаторе Hero (мс)

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isFinePointer = window.matchMedia("(pointer: fine)").matches;

  if (!prefersReducedMotion) {
    document.documentElement.classList.add("js-ready");
  }

  /* =========================================================================
     0. КИНЕМАТОГРАФИЧЕСКАЯ АНИМАЦИЯ ВХОДА (WILDCATTER LA + THEQUAKE)
     ========================================================================= */
  function runIntroLoader(onRevealReady) {
    var loader = document.getElementById("introLoader");

    if (!loader || !ENABLE_INTRO || prefersReducedMotion) {
      document.documentElement.classList.remove("intro-pending");
      if (loader) loader.classList.add("is-done");
      onRevealReady();
      return;
    }

    var mode = loader.getAttribute("data-intro-mode") || "full";
    var duration = mode === "fast" ? INTRO_DURATION_FAST : INTRO_DURATION_FULL;

    var counterEl = document.getElementById("introCounter");
    var counterGhostEl = document.getElementById("introCounterGhost");
    var progressFill = document.getElementById("introProgressFill");
    var statusEl = document.getElementById("introStatus");
    var skipBtn = document.getElementById("introSkip");
    var canvas = document.getElementById("introQuakeCanvas");

    var statuses = [
      "ЗАГРУЗКА ИНТЕРФЕЙСА...",
      "СИНХРОНИЗАЦИЯ МОДУЛЕЙ...",
      "ИНИЦИАЛИЗАЦИЯ GEMINI AI...",
      "СИСТЕМА ГОТОВА // 100%"
    ];

    var finished = false;
    var rafId = null;
    var quakeAmp = mode === "fast" ? 10 : 7;
    var targetAmp = quakeAmp;
    var phase = 0;

    requestAnimationFrame(function () {
      loader.classList.add("is-ready");
    });

    var ctx = canvas ? canvas.getContext("2d") : null;
    function resizeCanvas() {
      if (!canvas || !ctx) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = 160 * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    function drawQuakeLine(progressVal) {
      if (!canvas || !ctx) return;
      var w = window.innerWidth;
      var h = 160;
      var mid = h / 2;

      ctx.clearRect(0, 0, w, h);
      quakeAmp += (targetAmp - quakeAmp) * 0.14;
      phase += 0.22;

      var grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, "rgba(182, 255, 101, 0)");
      grad.addColorStop(0.2, "rgba(182, 255, 101, 0.55)");
      grad.addColorStop(0.5, "rgba(0, 255, 170, 0.95)");
      grad.addColorStop(0.8, "rgba(0, 229, 255, 0.55)");
      grad.addColorStop(1, "rgba(0, 229, 255, 0)");

      ctx.beginPath();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = grad;

      var steps = 90;
      for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        var x = t * w;
        var envelope = Math.sin(t * Math.PI);
        var centerSpike = Math.exp(-Math.pow((t - 0.5) * 6.5, 2));
        var wave =
          Math.sin(t * 28 + phase) * 0.55 +
          Math.sin(t * 62 - phase * 1.7) * 0.35 +
          Math.cos(t * 110 + phase * 2.4) * 0.2;

        var y = mid + wave * quakeAmp * (0.28 * envelope + 0.95 * centerSpike) * (0.35 + progressVal * 0.9);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    function finishIntro(immediate) {
      if (finished) return;
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);

      if (counterEl) counterEl.textContent = "100";
      if (counterGhostEl) counterGhostEl.textContent = "100";
      if (progressFill) progressFill.style.width = "100%";
      if (statusEl && mode === "full") statusEl.textContent = statuses[3];

      var impactDelay = immediate ? 0 : (mode === "fast" ? 90 : 210);
      if (!immediate) loader.classList.add("is-impact");

      setTimeout(function () {
        loader.classList.add("is-leaving");
        document.documentElement.classList.remove("intro-pending");

        setTimeout(onRevealReady, immediate ? 0 : 220);

        setTimeout(function () {
          loader.classList.add("is-done");
        }, 980);
      }, impactDelay);
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", function () {
        finishIntro(true);
      });
    }

    var startTime = performance.now();
    function frame(now) {
      if (finished) return;
      var raw = Math.min((now - startTime) / duration, 1);
      var eased = raw < 0.7
        ? (raw / 0.7) * 0.78
        : 0.78 + Math.pow((raw - 0.7) / 0.3, 0.72) * 0.22;

      var pct = Math.min(100, Math.round(eased * 100));
      var formatted = pct < 10 ? "0" + pct : String(pct);

      if (counterEl) counterEl.textContent = formatted;
      if (counterGhostEl) counterGhostEl.textContent = formatted;
      if (progressFill) progressFill.style.width = pct + "%";

      if (statusEl && mode === "full") {
        if (pct < 34) statusEl.textContent = statuses[0];
        else if (pct < 68) statusEl.textContent = statuses[1];
        else if (pct < 98) statusEl.textContent = statuses[2];
        else statusEl.textContent = statuses[3];
      }

      targetAmp = raw > 0.82 ? 32 : (8 + raw * 12);
      drawQuakeLine(eased);

      if (raw < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        finishIntro(false);
      }
    }

    rafId = requestAnimationFrame(frame);

    setTimeout(function () {
      finishIntro(true);
    }, duration + 1800);
  }

  /* =========================================================================
     1. TELEGRAM-ССЫЛКИ И ФОРМА ЗАЯВОК
     ========================================================================= */
  document.querySelectorAll(".tg-service-link").forEach(function (link) {
    var serviceName = link.getAttribute("data-service") || "Разработка проекта";
    var text = "Здравствуйте, заинтересовала данная услуга: " + serviceName + ", расскажите поподробнее по деталям и срокам";
    link.href = "https://t.me/" + TG_USERNAME + "?text=" + encodeURIComponent(text);
  });

  var form = document.getElementById("leadForm");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = document.getElementById("name").value.trim();
      var contactWay = document.getElementById("contactWay").value.trim();
      var task = document.getElementById("task").value.trim();

      var formMessage = "Здравствуйте! Заявка с сайта UPNEX:\n\n" +
        "Имя: " + name + "\n" +
        "Контакт: " + contactWay + "\n" +
        "Задача: " + task;

      var tgUrl = "https://t.me/" + TG_USERNAME + "?text=" + encodeURIComponent(formMessage);
      window.open(tgUrl, "_blank");
    });
  }

  /* =========================================================================
     2. ШАПКА, ПРОГРЕСС-БАР СКРОЛЛА И МОБИЛЬНОЕ МЕНЮ
     ========================================================================= */
  var header = document.getElementById("siteHeader");
  var burger = document.getElementById("navBurger");
  var mobileMenu = document.getElementById("mobileMenu");
  var scrollBar = document.getElementById("scrollProgressBar");

  function updateHeaderAndProgress() {
    var y = window.scrollY || window.pageYOffset;
    if (header) {
      header.classList.toggle("header--scrolled", y > 24);
    }
    if (scrollBar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var progress = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
      scrollBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    }
  }
  updateHeaderAndProgress();
  window.addEventListener("scroll", updateHeaderAndProgress, { passive: true });

  if (burger && mobileMenu) {
    burger.addEventListener("click", function () {
      var isOpen = mobileMenu.classList.toggle("is-open");
      burger.classList.toggle("is-open", isOpen);
      burger.setAttribute("aria-expanded", String(isOpen));
    });

  mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setTimeout(function () {
          mobileMenu.classList.remove("is-open");
          burger.classList.remove("is-open");
          burger.setAttribute("aria-expanded", "false");
        }, 120);
      });
    });
  }

  /* =========================================================================
     3. 3D ИНТЕРАКТИВНАЯ ОРБИТАЛЬНАЯ СФЕРА НА CANVAS В HERO (BUZZWORTHY FEEL)
     Лёгкий 3D-рендер точек Фибоначчи + орбитальных колец без WebGL-библиотек
     ========================================================================= */
  function initHeroOrb() {
    var canvas = document.getElementById("heroOrbCanvas");
    if (!canvas || prefersReducedMotion) return;

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var hero = canvas.closest(".hero");
    var width = 0, height = 0;
    var pointerX = 0, pointerY = 0;
    var smoothX = 0, smoothY = 0;
    var isVisible = true;

    // Генерируем 140 точек на сфере (спираль Фибоначчи)
    var points = [];
    var count = window.innerWidth < 768 ? 85 : 145;
    var goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < count; i++) {
      var y = 1 - (i / (count - 1)) * 2;
      var radiusAtY = Math.sqrt(1 - y * y);
      var theta = goldenAngle * i;
      points.push({
        x: Math.cos(theta) * radiusAtY,
        y: y,
        z: Math.sin(theta) * radiusAtY,
        isNeon: i % 4 === 0,
        phase: i * 0.17
      });
    }

    function resize() {
      if (!hero) return;
      var rect = hero.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    if ("IntersectionObserver" in window && hero) {
      var obs = new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
      }, { threshold: 0 });
      obs.observe(hero);
    }

    if (isFinePointer) {
      window.addEventListener("mousemove", function (e) {
        pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
        pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    var rotY = 0;
    var rotX = 0.25;

    function render(time) {
      requestAnimationFrame(render);
      if (!isVisible || width < 10) return;

      ctx.clearRect(0, 0, width, height);

      var t = time * 0.001;
      var scrollFactor = Math.min(window.scrollY / 600, 1.5);

      smoothX += (pointerX - smoothX) * 0.045;
      smoothY += (pointerY - smoothY) * 0.045;

      rotY = t * 0.24 + smoothX * 0.55 + scrollFactor * 0.85;
      rotX = 0.22 + smoothY * 0.35 + scrollFactor * 0.2;

      var cx = width > 800 ? width * 0.76 : width * 0.52;
      var cy = width > 800 ? height * 0.48 : height * 0.38;
      var baseR = Math.min(width, height) * (width > 800 ? 0.34 : 0.36);

      var cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      var cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      // Тонкие орбитальные кольца
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotY * 0.25);
      ctx.strokeStyle = "rgba(182, 255, 101, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 1.18, baseR * 0.44, 0.35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(0, 255, 170, 0.14)";
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 1.05, baseR * 0.36, -0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      var projected = [];
      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        // Лёгкое органическое «дыхание» поверхности сферы
        var morph = 1 + Math.sin(t * 1.6 + p.phase) * 0.065;
        var px = p.x * morph;
        var py = p.y * morph;
        var pz = p.z * morph;

        // Поворот по Y
        var x1 = px * cosY - pz * sinY;
        var z1 = pz * cosY + px * sinY;
        // Поворот по X
        var y2 = py * cosX - z1 * sinX;
        var z2 = z1 * cosX + py * sinX;

        var perspective = 3.2 / (3.2 - z2);
        var sx = cx + x1 * baseR * perspective;
        var sy = cy + y2 * baseR * perspective;
        var alpha = Math.max(0.08, Math.min(0.95, (z2 + 1.25) / 2.2));

        projected.push({ x: sx, y: sy, z: z2, alpha: alpha, isNeon: p.isNeon, scale: perspective });
      }

      // Соединяем ближайшие точки передней полусферы тонкими гранями
      var maxDist = baseR * 0.36;
      var maxDistSq = maxDist * maxDist;
      ctx.lineWidth = 0.7;

      for (var a = 0; a < projected.length; a++) {
        var pa = projected[a];
        if (pa.z < -0.25) continue;
        for (var b = a + 1; b < projected.length; b++) {
          var pb = projected[b];
          if (pb.z < -0.25) continue;
          var dx = pa.x - pb.x;
          var dy = pa.y - pb.y;
          var dSq = dx * dx + dy * dy;
          if (dSq < maxDistSq) {
            var lineAlpha = (1 - Math.sqrt(dSq) / maxDist) * 0.22 * pa.alpha;
            ctx.strokeStyle = (pa.isNeon || pb.isNeon)
              ? "rgba(0, 255, 170, " + lineAlpha.toFixed(3) + ")"
              : "rgba(182, 255, 101, " + lineAlpha.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.stroke();
          }
        }
      }

      // Рисуем сами узлы сферы
      for (var k = 0; k < projected.length; k++) {
        var pt = projected[k];
        var dotR = (pt.isNeon ? 2.1 : 1.55) * pt.scale;
        ctx.fillStyle = pt.isNeon
          ? "rgba(0, 255, 170, " + (pt.alpha * 0.9).toFixed(3) + ")"
          : "rgba(182, 255, 101, " + (pt.alpha * 0.75).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    requestAnimationFrame(render);
  }
  initHeroOrb();

  /* =========================================================================
     4. ПО-БУКВЕННЫЙ 3D-РОТАТОР СЛОВ (BUZZWORTHY SERVICES HERO SIGNATURE)
     ========================================================================= */
  function initKineticRotator() {
    var container = document.getElementById("bzKineticRotator");
    var indexEl = document.getElementById("bzKineticIndex");
    if (!container) return;

    var rawWords = (container.getAttribute("data-words") || "").split("|").filter(Boolean);
    if (rawWords.length < 2 || prefersReducedMotion) return;

    container.innerHTML = "";
    var wordEls = rawWords.map(function (word, wIdx) {
      var wordSpan = document.createElement("span");
      wordSpan.className = "bz-kinetic-word " + (wIdx === 0 ? "is-active" : "is-enter");

      Array.from(word).forEach(function (ch, cIdx) {
        var charSpan = document.createElement("span");
        charSpan.className = "bz-char";
        charSpan.style.setProperty("--char-delay", (cIdx * 26) + "ms");
        charSpan.textContent = ch === " " ? "\u00A0" : ch;
        wordSpan.appendChild(charSpan);
      });

      container.appendChild(wordSpan);
      return wordSpan;
    });

    var current = 0;
    var totalStr = rawWords.length < 10 ? "0" + rawWords.length : String(rawWords.length);

    function updateIndex(idx) {
      if (!indexEl) return;
      var num = idx + 1;
      indexEl.textContent = (num < 10 ? "0" + num : num) + " / " + totalStr;
    }
    updateIndex(0);

    setInterval(function () {
      var prevEl = wordEls[current];
      current = (current + 1) % wordEls.length;
      var nextEl = wordEls[current];

      // Подготавливаем следующее слово снизу без перехода
      nextEl.classList.remove("is-leave", "is-active");
      nextEl.classList.add("is-enter");
      void nextEl.offsetWidth;

      // Запускаем синхронный 3D-переворот букв
      prevEl.classList.remove("is-active");
      prevEl.classList.add("is-leave");

      nextEl.classList.remove("is-enter");
      nextEl.classList.add("is-active");
      updateIndex(current);

      // Возвращаем ушедшее слово в исходное состояние после завершения анимации
      setTimeout(function () {
        prevEl.classList.remove("is-leave");
        prevEl.classList.add("is-enter");
      }, 950);
    }, KINETIC_WORD_INTERVAL);
  }
  initKineticRotator();

  /* =========================================================================
     5. КИНЕТИЧЕСКАЯ БЕГУЩАЯ СТРОКА (VELOCITY MARQUEE) + SCROLL-VELOCITY SKEW
     ========================================================================= */
  var scrollVelocity = 0;
  var lastScrollY = window.scrollY || 0;
  var lastScrollTime = performance.now();

  if (!prefersReducedMotion) {
    window.addEventListener("scroll", function () {
      var now = performance.now();
      var y = window.scrollY || 0;
      var dt = Math.max(now - lastScrollTime, 16);
      var instantVel = (y - lastScrollY) / dt; // px/ms
      scrollVelocity = Math.max(-4.5, Math.min(4.5, instantVel * 1.8));
      lastScrollY = y;
      lastScrollTime = now;
    }, { passive: true });
  }

  function initVelocityEffects() {
    if (prefersReducedMotion) return;

    var marqueeTrack = document.querySelector("[data-marquee] .bz-marquee-track");
    var skewEls = document.querySelectorAll("[data-skew]");

    var marqueeOffset = 0;
    var baseSpeed = 0.65;
    var direction = 1;
    var currentSkew = 0;
    var smoothVel = 0;

    function loop() {
      requestAnimationFrame(loop);

      // Плавное затухание скорости скролла
      scrollVelocity *= 0.9;
      smoothVel += (scrollVelocity - smoothVel) * 0.14;

      if (Math.abs(smoothVel) > 0.04) {
        direction = smoothVel >= 0 ? 1 : -1;
      }

      // Бегущая строка: ускоряется от скролла и меняет направление
      if (marqueeTrack) {
        var halfWidth = marqueeTrack.scrollWidth / 2;
        if (halfWidth > 0) {
          marqueeOffset -= (baseSpeed * direction + smoothVel * 6.5);
          if (marqueeOffset <= -halfWidth) marqueeOffset += halfWidth;
          if (marqueeOffset > 0) marqueeOffset -= halfWidth;
          marqueeTrack.style.transform = "translate3d(" + marqueeOffset.toFixed(1) + "px, 0, 0)";
        }
      }

      // Микро-наклон (Skew) карточек при быстром скролле
      if (skewEls.length) {
        var targetSkew = Math.max(-3.2, Math.min(3.2, smoothVel * 1.4));
        currentSkew += (targetSkew - currentSkew) * 0.16;
        var skewVal = Math.abs(currentSkew) < 0.02 ? 0 : currentSkew;
        skewEls.forEach(function (el) {
          el.style.transform = skewVal === 0 ? "" : "skewY(" + skewVal.toFixed(2) + "deg)";
        });
      }
    }

    requestAnimationFrame(loop);
  }
  initVelocityEffects();

  /* =========================================================================
     6. SPLIT-ROLL HOVER НА ССЫЛКАХ, ПОСЛОВНЫЙ REVEAL И SCROLL-SCRUB ТЕКСТА
     ========================================================================= */
  // Двойной вертикальный выезд текста при ховере (data-roll)
  if (!prefersReducedMotion) {
    document.querySelectorAll("[data-roll]").forEach(function (link) {
      var label = link.textContent.trim();
      if (!label) return;
      link.classList.add("roll-link");
      link.innerHTML =
        '<span class="roll-track">' +
          '<span class="roll-text">' + label + '</span>' +
          '<span class="roll-text roll-text--clone" aria-hidden="true">' + label + '</span>' +
        '</span>';
    });
  }

  // Пословное раскрытие заголовков
  function splitTextReveal(el) {
    var wordIndex = 0;

    function processNode(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        var parts = node.textContent.split(/(\s+)/);
        var frag = document.createDocumentFragment();

        parts.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            var mask = document.createElement("span");
            mask.className = "word-mask";
            var inner = document.createElement("span");
            inner.className = "word-inner";
            inner.style.setProperty("--word-delay", (wordIndex * 55) + "ms");
            inner.textContent = part;
            mask.appendChild(inner);
            frag.appendChild(mask);
            wordIndex++;
          }
        });
        return frag;
      }

      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === "BR") return node.cloneNode(false);
        var clone = node.cloneNode(false);
        Array.from(node.childNodes).forEach(function (child) {
          clone.appendChild(processNode(child));
        });
        return clone;
      }
      return node.cloneNode(true);
    }

    var children = Array.from(el.childNodes);
    el.innerHTML = "";
    children.forEach(function (child) {
      el.appendChild(processNode(child));
    });
  }

  var textRevealEls = document.querySelectorAll("[data-text-reveal]");
  if (!prefersReducedMotion) {
    textRevealEls.forEach(splitTextReveal);
  }

  // Scroll-Scrubbing подсветка слов по скроллу (секция 02 / Подход)
  var scrubContainers = [];
  if (!prefersReducedMotion) {
    document.querySelectorAll("[data-scroll-scrub]").forEach(function (el) {
      var words = [];

      function wrapWords(node) {
        if (node.nodeType === Node.TEXT_NODE) {
          var parts = node.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              var span = document.createElement("span");
              span.className = "scrub-word";
              span.textContent = part;
              words.push(span);
              frag.appendChild(span);
            }
          });
          return frag;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          var clone = node.cloneNode(false);
          Array.from(node.childNodes).forEach(function (child) {
            clone.appendChild(wrapWords(child));
          });
          return clone;
        }
        return node.cloneNode(true);
      }

      var children = Array.from(el.childNodes);
      el.innerHTML = "";
      children.forEach(function (child) {
        el.appendChild(wrapWords(child));
      });
      scrubContainers.push({ el: el, words: words });
    });
  }

  // Живая полоса прогресса для секции «03 / Как работаем»
  var stepsGrid = document.getElementById("stepsGrid");
  var stepsRailFill = document.getElementById("stepsRailFill");
  var stepItems = stepsGrid ? Array.from(stepsGrid.querySelectorAll(".step")) : [];

  function updateScrollScrubs() {
    var vh = window.innerHeight;

    // 1. Пословная подсветка statement-copy
    scrubContainers.forEach(function (item) {
      var rect = item.el.getBoundingClientRect();
      var start = vh * 0.88;
      var end = vh * 0.28;
      var progress = (start - rect.top) / (start - end);
      progress = Math.max(0, Math.min(1, progress));

      var litCount = Math.floor(progress * item.words.length);
      for (var i = 0; i < item.words.length; i++) {
        item.words[i].classList.toggle("is-lit", i <= litCount && progress > 0.02);
      }
    });

    // 2. Прогресс-рейл этапов работы (01 -> 04)
    if (stepsGrid && stepsRailFill) {
      var sRect = stepsGrid.getBoundingClientRect();
      var sProgress = (vh * 0.82 - sRect.top) / (vh * 0.52);
      sProgress = Math.max(0, Math.min(1, sProgress));
      stepsRailFill.style.transform = "scaleX(" + sProgress.toFixed(3) + ")";

      var activeIdx = Math.min(stepItems.length - 1, Math.floor(sProgress * stepItems.length));
      stepItems.forEach(function (step, idx) {
        step.classList.toggle("is-step-active", sProgress > 0.05 && idx <= activeIdx);
      });
    }
  }

  if (!prefersReducedMotion) {
    window.addEventListener("scroll", updateScrollScrubs, { passive: true });
    updateScrollScrubs();
  }

  /* =========================================================================
     7. SCROLL REVEAL + STAGGER + DRAW-LINE ЧЕРЕЗ INTERSECTION OBSERVER
     ========================================================================= */
  document.querySelectorAll("[data-stagger]").forEach(function (group) {
    var items = group.querySelectorAll("[data-reveal]");
    items.forEach(function (item, idx) {
      if (!item.hasAttribute("data-delay")) {
        item.style.setProperty("--reveal-delay", (idx * 95) + "ms");
      }
    });
  });

  document.querySelectorAll("[data-delay]").forEach(function (el) {
    el.style.setProperty("--reveal-delay", el.getAttribute("data-delay") + "ms");
  });

  function initScrollReveals() {
    var revealTargets = document.querySelectorAll("[data-reveal], [data-text-reveal]");
    var drawLineTargets = document.querySelectorAll("[data-draw-line]");

    if (!prefersReducedMotion && "IntersectionObserver" in window) {
      var revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      });

      revealTargets.forEach(function (el) {
        revealObserver.observe(el);
      });

      var lineObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-drawn");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1 });

      drawLineTargets.forEach(function (el) {
        lineObserver.observe(el);
      });
    } else {
      revealTargets.forEach(function (el) { el.classList.add("is-visible"); });
      drawLineTargets.forEach(function (el) { el.classList.add("is-drawn"); });
    }

    initCounters();
  }

  /* =========================================================================
     8. АНИМАЦИЯ СЧЁТЧИКОВ ПРИ ПОПАДАНИИ ВО ВЬЮПОРТ
     ========================================================================= */
  function formatCountValue(val, format, pad) {
    var rounded = Math.round(val);
    var str = String(rounded);
    if (pad > 0) str = str.padStart(pad, "0");
    if (format === "space") str = str.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return str;
  }

  function animateCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;

    var format = el.getAttribute("data-format") || "";
    var pad = parseInt(el.getAttribute("data-pad") || "0", 10);
    var duration = target > 100 ? 1100 : 700;
    var startTime = performance.now();

    function tick(now) {
      var progress = Math.min((now - startTime) / duration, 1);
      var eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      el.textContent = formatCountValue(target * eased, format, pad);
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = formatCountValue(target, format, pad);
    }

    requestAnimationFrame(tick);
  }

  function initCounters() {
    var counters = document.querySelectorAll("[data-count]");
    if (!prefersReducedMotion && "IntersectionObserver" in window && counters.length) {
      var counterObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });

      counters.forEach(function (el) {
        counterObserver.observe(el);
      });
    }
  }

  /* =========================================================================
     9. ПАРАЛЛАКС ФОНОВЫХ ЭЛЕМЕНТОВ + 3D-TILT & SPOTLIGHT НА КАРТОЧКАХ
     ========================================================================= */
  var parallaxEls = document.querySelectorAll("[data-parallax]");
  if (!prefersReducedMotion && parallaxEls.length) {
    var parallaxTicking = false;

    function updateParallax() {
      var viewH = window.innerHeight;
      parallaxEls.forEach(function (el) {
        var speed = parseFloat(el.getAttribute("data-parallax")) || 0.1;
        var rect = el.getBoundingClientRect();
        var centerOffset = rect.top + rect.height * 0.5 - viewH * 0.5;
        var shift = Math.max(-120, Math.min(120, centerOffset * speed));
        el.style.transform = "translate3d(0, " + shift.toFixed(1) + "px, 0)";
      });
      parallaxTicking = false;
    }

    window.addEventListener("scroll", function () {
      if (!parallaxTicking) {
        parallaxTicking = true;
        requestAnimationFrame(updateParallax);
      }
    }, { passive: true });

    updateParallax();
  }

  // 3D-наклон и курсорный Spotlight-блик для карточек (только на ПК с мышью)
  if (isFinePointer && !prefersReducedMotion) {
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var normX = (x / rect.width - 0.5) * 2;
        var normY = (y / rect.height - 0.5) * 2;

        card.style.setProperty("--spot-x", x.toFixed(1) + "px");
        card.style.setProperty("--spot-y", y.toFixed(1) + "px");
        card.style.setProperty("--spot-opacity", "1");

        var rotY = (normX * 4.5).toFixed(2);
        var rotX = (-normY * 4.5).toFixed(2);
        card.style.transform = "perspective(900px) translateY(-7px) rotateX(" + rotX + "deg) rotateY(" + rotY + "deg)";
      });

      card.addEventListener("mouseleave", function () {
        card.style.setProperty("--spot-opacity", "0");
        card.style.transform = "";
      });
    });
  }

  /* =========================================================================
     10. ПЛАВНЫЙ FAQ-АККОРДЕОН
     ========================================================================= */
  document.querySelectorAll(".faq-q").forEach(function (button) {
    button.addEventListener("click", function () {
      var item = button.parentElement;
      var isOpen = item.classList.toggle("open");
      button.setAttribute("aria-expanded", String(isOpen));
    });
  });

  /* =========================================================================
     11. КАСТОМНЫЙ КУРСОР С КОНТЕКСТНЫМИ МЕТКАМИ + МАГНИТНЫЕ КНОПКИ
     ========================================================================= */
  if (isFinePointer && !prefersReducedMotion) {
    var dot = document.querySelector(".cursor-dot");
    var ring = document.querySelector(".cursor-ring");
    var labelEl = document.getElementById("cursorLabel");

    if (dot && ring) {
      document.body.classList.add("has-custom-cursor");

      var mouseX = -100, mouseY = -100;
      var ringX = -100, ringY = -100;

      window.addEventListener("mousemove", function (e) {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.transform = "translate3d(" + mouseX + "px, " + mouseY + "px, 0) translate(-50%, -50%)";
      }, { passive: true });

      function animateRing() {
        ringX += (mouseX - ringX) * 0.16;
        ringY += (mouseY - ringY) * 0.16;
        ring.style.transform = "translate3d(" + ringX.toFixed(1) + "px, " + ringY.toFixed(1) + "px, 0) translate(-50%, -50%)";
        requestAnimationFrame(animateRing);
      }
      requestAnimationFrame(animateRing);

      document.addEventListener("mouseover", function (e) {
        var aiZone = e.target.closest("[data-cursor='ai']");
        var labelZone = e.target.closest("[data-cursor-text]");
        var interactive = e.target.closest("a, button, input, textarea");

        var text = labelZone ? labelZone.getAttribute("data-cursor-text") : "";
        if (labelEl) labelEl.textContent = text;

        document.body.classList.toggle("cursor-ai", Boolean(aiZone));
        document.body.classList.toggle("cursor-has-label", Boolean(text));
        document.body.classList.toggle("cursor-hover", Boolean(interactive && !aiZone && !text));
      });
    }

    document.querySelectorAll(".magnetic").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        var rect = btn.getBoundingClientRect();
        var relX = e.clientX - rect.left - rect.width / 2;
        var relY = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = "translate3d(" + (relX * 0.18).toFixed(1) + "px, " + (relY * 0.22).toFixed(1) + "px, 0)";
      });

      btn.addEventListener("mouseleave", function () {
        btn.style.transform = "";
      });
    });
  }

  /* =========================================================================
     12. ВИДЖЕТ AI-ЧАТА (ТОЛЬКО UI — ЗАГОТОВКА ПОД GEMINI API)
     ========================================================================= */
  var aiToggle = document.getElementById("aiChatToggle");
  var aiClose = document.getElementById("aiChatClose");
  var aiPanel = document.getElementById("aiChatPanel");

  function setAiPanelState(open) {
    if (!aiPanel || !aiToggle) return;
    aiPanel.classList.toggle("is-open", open);
    aiPanel.setAttribute("aria-hidden", String(!open));
    aiToggle.setAttribute("aria-expanded", String(open));
  }

  if (aiToggle && aiPanel) {
    aiToggle.addEventListener("click", function () {
      var isOpen = aiPanel.classList.contains("is-open");
      setAiPanelState(!isOpen);
    });
  }

  if (aiClose) {
    aiClose.addEventListener("click", function () {
      setAiPanelState(false);
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && aiPanel && aiPanel.classList.contains("is-open")) {
      setAiPanelState(false);
    }
  });

  // Запуск анимации входа -> синхронное раскрытие Hero и секций
  runIntroLoader(initScrollReveals);
})();
