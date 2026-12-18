/* =========================================================
   VISTAS ACM — MAIN WEBSITE JAVASCRIPT
========================================================= */

(() => {
  "use strict";

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  const LOGO = "assets/vistas-acm-blue-logo.jpg";

  const WORDS = [
    "Build", "Lead", "Create", "Connect", "Explore",
    "Design", "Code", "Share", "Learn", "Ship",
    "Test", "Inspire", "Solve", "Grow", "Imagine"
  ];

  const HUES = [
    210, 202, 216, 206, 220,
    198, 212, 205, 218, 200,
    214, 208, 222, 204, 216
  ];

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;


  /* =========================================
     OPENING LOADER
     ring + dot -> VISTAS logo -> letter-by-letter wordmark ->
     logo flies into the navbar -> page + hero headline reveal.
     Plays once per browser tab session.
  ========================================= */
  function showIntroLoader() {
    const introKey = "vistas-acm-intro-seen";
    // The original brand opening belongs to the homepage only. Inner-page
    // navigation is handled exclusively by the cinematic page transition.
    if (document.body.dataset.page !== "home") return;
    if (reducedMotion || window.__VISTAS_INTRO_STARTED__) return;
    try {
      if (sessionStorage.getItem(introKey) === "1") return;
      sessionStorage.setItem(introKey, "1");
    } catch (_) {
      // The in-memory guard still prevents duplicate execution on this page.
    }
    window.__VISTAS_INTRO_STARTED__ = true;

    const g = window.gsap;
    const root = document.documentElement;

    const loader = document.createElement("div");
    loader.id = "intro-loader";
    loader.setAttribute("role", "status");
    loader.setAttribute("aria-label", "Loading VISTAS ACM");
    loader.innerHTML = `
      <div class="il-bg"></div>
      <div class="il-glow"></div>
      <div class="il-stage" aria-hidden="true">
        <div class="il-mark">
          <svg class="il-ring" viewBox="0 0 120 120">
            <circle class="il-ring-c" cx="60" cy="60" r="52"></circle>
            <circle class="il-dot" cx="60" cy="60" r="22"></circle>
          </svg>
          <img class="il-logo" src="${LOGO}" alt="">
        </div>
        <div class="il-word"></div>
        <div class="il-sub">Student Chapter</div>
      </div>
      <div class="il-hint" aria-hidden="true">Click to skip</div>`;

    // split the wordmark into letters
    const word = $(".il-word", loader);
    "VISTAS ACM".split("").forEach(ch => {
      const s = document.createElement("span");
      s.textContent = ch;
      word.append(s);
    });

    document.body.prepend(loader);
    root.classList.add("il-lock");
    root.classList.remove("il-pending");

    let finished = false;
    let exiting = false;
    let tl = null;
    let onKey = () => {};

    const cleanup = () => {
      if (finished) return;
      finished = true;
      loader.classList.add("is-leaving");
      root.classList.add("il-run");
      root.classList.remove("il-lock");
      const nav = $("#nv");
      const brandImg = $(".brand img", nav || document);
      if (nav) nav.style.opacity = "";
      if (brandImg) brandImg.style.opacity = "";
      window.removeEventListener("keydown", onKey);
      loader.remove();
    };

    // No GSAP available: brief hold, then leave.
    if (!g) {
      window.setTimeout(cleanup, 900);
      return;
    }

    const nav = $("#nv");
    const brandImg = nav ? $(".brand img", nav) : null;
    if (nav) g.set(nav, { opacity: 0 });
    if (brandImg) g.set(brandImg, { opacity: 0 });

    const ring = $(".il-ring-c", loader);
    const dot = $(".il-dot", loader);
    const ringSvg = $(".il-ring", loader);
    const logo = $(".il-logo", loader);
    const letters = $$(".il-word span", loader);
    const sub = $(".il-sub", loader);
    const glow = $(".il-glow", loader);
    const bg = $(".il-bg", loader);
    const stage = $(".il-stage", loader);
    const hint = $(".il-hint", loader);

    const circ = 2 * Math.PI * 52;
    g.set(ring, { strokeDasharray: circ, strokeDashoffset: circ, rotation: -90, transformOrigin: "50% 50%" });
    g.set(dot, { scale: 0, transformOrigin: "50% 50%" });
    g.set(logo, { scale: 0.6, transformOrigin: "50% 50%" });
    g.set(letters, { y: 16, color: "#3a4a64" });

    // Flying the logo into the navbar brand mark
    const flyToNav = () => {
      const from = logo.getBoundingClientRect();
      const target = brandImg ? brandImg.getBoundingClientRect() : null;
      const out = g.timeline({ onComplete: cleanup });

      out.add(() => {
        loader.classList.add("is-leaving");
        root.classList.add("il-run");
      }, 0);
      out.to([letters, sub, hint], { opacity: 0, y: -10, duration: 0.35, ease: "power2.in", stagger: { each: 0.012, from: "end" } }, 0);

      if (target && target.width) {
        // the logo leaves the stage so it can fly freely over the page
        const dx = (target.left + target.width / 2) - (from.left + from.width / 2);
        const dy = (target.top + target.height / 2) - (from.top + from.height / 2);
        const sc = Math.min(target.width, target.height) / from.width;
        out.to(logo, { x: dx, y: dy, scale: sc, duration: 0.95, ease: "power3.inOut" }, 0.2);
      } else {
        out.to(logo, { opacity: 0, scale: 0.8, duration: 0.4 }, 0.2);
      }

      out.to(glow, { opacity: 0, duration: 0.6, ease: "power2.out" }, 0.35);
      out.to(bg, { opacity: 0, duration: 0.8, ease: "power2.inOut" }, 0.45);
      if (nav) out.to(nav, { opacity: 1, duration: 0.55, ease: "power2.out" }, 0.85);
      if (brandImg) out.set(brandImg, { opacity: 1 }, 1.12);
      out.set(logo, { opacity: 0 }, 1.14);
    };

    const exit = () => {
      if (exiting || finished) return;
      exiting = true;
      if (tl) tl.kill();
      // make sure the mark is the finished logo before flying
      g.set([ring, dot], { opacity: 0 });
      g.set(logo, { opacity: 1, scale: 1 });
      g.set(glow, { opacity: 1 });
      flyToNav();
    };

    tl = g.timeline({ defaults: { ease: "power3.out" }, onComplete: exit });
    tl.to(glow, { opacity: 1, duration: 1.2, ease: "power2.out" }, 0)
      // 1. ring draws, dot pops in
      .to(ring, { strokeDashoffset: 0, duration: 0.75, ease: "power2.inOut" }, 0.1)
      .to(dot, { scale: 1, duration: 0.45, ease: "back.out(2)" }, 0.4)
      // 2. ring + dot morph into the logo
      .to([ring, dot], { scale: 0.55, opacity: 0, duration: 0.5, ease: "power2.in", transformOrigin: "50% 50%" }, 1.0)
      .to(logo, { opacity: 1, scale: 1, duration: 0.65, ease: "back.out(1.6)" }, 1.1)
      // 3. wordmark, letter by letter (grey -> white)
      .to(letters, { opacity: 1, y: 0, duration: 0.5, stagger: 0.055 }, 1.45)
      .to(letters, { color: "#f2f7ff", duration: 0.4, stagger: 0.055 }, 1.6)
      .to(sub, { opacity: 1, duration: 0.5 }, 2.05)
      // hold a beat, then exit
      .to({}, { duration: 0.35 });

    loader.addEventListener("click", exit);
    onKey = e => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") exit();
    };
    window.addEventListener("keydown", onKey);

    // Never trap a visitor: hard stop.
    window.setTimeout(() => { exit(); window.setTimeout(cleanup, 1600); }, 7000);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cleanup();
    }, { once: true });
  }

  showIntroLoader();
  if (!document.getElementById("intro-loader")) {
    document.documentElement.classList.remove("il-pending");
  }

  // Thin reading-progress line for the homepage storytelling flow.
  if (!$("#page-progress")) {
    const progress = document.createElement("div");
    progress.id = "page-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.appendChild(progress);
  }

  const pageProgress = $("#page-progress");
  let progressTicking = false;
  function updatePageProgress() {
    if (!pageProgress) return;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const amount = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    pageProgress.style.width = `${Math.min(100, Math.max(0, amount))}%`;
    progressTicking = false;
  }
  window.addEventListener("scroll", () => {
    if (!progressTicking) {
      window.requestAnimationFrame(updatePageProgress);
      progressTicking = true;
    }
  }, { passive: true });
  window.addEventListener("resize", updatePageProgress, { passive: true });
  updatePageProgress();

  const nav = $("#nv");
  const wipe = $("#wipe");
  const cursor = $("#cur");
  const isSPA = Boolean($("#v-home"));

  const pad = n => String(n).padStart(2, "0");

  const setText = (element, value) => {
    if (element) element.textContent = value ?? "";
  };

  /* =========================================================
     YEAR
  ========================================================= */

  $$("[data-year]").forEach(element => {
    setText(element, new Date().getFullYear());
  });

  /* =========================================================
     NAVIGATION
  ========================================================= */

  function currentPage() {
    if (document.body.dataset.page) {
      return document.body.dataset.page.toLowerCase();
    }

    return (
      location.pathname.split("/").pop() || "index.html"
    )
      .replace(/\.html?$/i, "")
      .toLowerCase() || "home";
  }

  function setActiveNavigation(page) {
    $$(".nav .menu .l, .ft nav a[data-p]").forEach(link => {
      const active = link.dataset.p === page;

      link.classList.toggle("is-active", active);

      if (active) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  if (!isSPA) {
    setActiveNavigation(currentPage());
  }

  /* =========================================================
     NAVIGATION ACTIVE PILL
     ACM-VIT-inspired moving indicator, VISTAS styling.
  ========================================================= */

  const navMenu = $(".nav .menu");
  let navIndicator = null;

  function setupNavIndicator() {
    if (!navMenu) return;

    if (!navIndicator) {
      navIndicator = document.createElement("span");
      navIndicator.className = "nav-indicator";
      navIndicator.setAttribute("aria-hidden", "true");
      navMenu.appendChild(navIndicator);
    }

    const activeLink = $(".nav .menu .l.is-active");
    if (!activeLink || window.innerWidth <= 860) {
      navIndicator.classList.remove("is-visible");
      return;
    }

    const menuRect = navMenu.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();

    navIndicator.style.width = `${linkRect.width}px`;
    navIndicator.style.height = `${linkRect.height}px`;
    navIndicator.style.transform = `translate(${linkRect.left - menuRect.left}px, ${linkRect.top - menuRect.top}px)`;
    navIndicator.classList.add("is-visible");
  }

  setupNavIndicator();
  window.addEventListener("resize", setupNavIndicator, { passive: true });
  window.addEventListener("load", setupNavIndicator, { once: true });

  /* =========================================================
     MOBILE MENU
  ========================================================= */

  const menuToggle = $("#mt");

  function closeMenu() {
    if (!nav) return;

    nav.classList.remove("o");

    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open menu");
    }
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const opened = nav.classList.toggle("o");

      menuToggle.setAttribute(
        "aria-expanded",
        String(opened)
      );

      menuToggle.setAttribute(
        "aria-label",
        opened ? "Close menu" : "Open menu"
      );
    });

    $$(".nav .menu a").forEach(link => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("pointerdown", event => {
      if (
        nav.classList.contains("o") &&
        !nav.contains(event.target)
      ) {
        closeMenu();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860) closeMenu();
    });
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  /* =========================================================
     NAVBAR SCROLL
  ========================================================= */

  function updateNavbar() {
    if (nav) {
      nav.classList.toggle("s", window.scrollY > 40);
    }
  }

  /* =========================================================
     CARD POINTER EFFECT
  ========================================================= */

  $$(".card").forEach(card => {
    card.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;

      const rect = card.getBoundingClientRect();

      card.style.setProperty(
        "--mx",
        `${event.clientX - rect.left}px`
      );

      card.style.setProperty(
        "--my",
        `${event.clientY - rect.top}px`
      );
    });
  });

  /* =========================================================
     CUSTOM CURSOR
  ========================================================= */

  if (
    cursor &&
    window.matchMedia("(pointer: fine)").matches
  ) {
    window.addEventListener("pointermove", event => {
      cursor.style.opacity = "1";

      cursor.style.transform =
        `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    });

    document.addEventListener("pointerleave", () => {
      cursor.style.opacity = "0";
    });
  }

  /* =========================================================
     HERO PARALLAX
  ========================================================= */

  const hero = $(".hero");
  const canvas = $("#fx");

  if (hero && !reducedMotion) {
    hero.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;

      const rect = hero.getBoundingClientRect();

      hero.style.setProperty(
        "--px",
        ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3)
      );

      hero.style.setProperty(
        "--py",
        ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3)
      );
    });
  }

  /* =========================================================
     PARTICLE ANIMATION
  ========================================================= */

  if (hero && canvas && !reducedMotion) {
    const ctx = canvas.getContext("2d");

    if (ctx) {
      let width = 0;
      let height = 0;
      let animationFrame = 0;
      let time = 0;

      const particles = Array.from(
        {
          length: window.innerWidth < 600 ? 38 : 85
        },
        () => ({
          x: Math.random(),
          y: Math.random(),
          size: Math.random() * 1.8 + 0.5,
          speed: Math.random() * 0.00055 + 0.0002,
          phase: Math.random() * Math.PI * 2
        })
      );

      function resizeCanvas() {
        const rect = hero.getBoundingClientRect();

        const dpr = Math.min(
          window.devicePixelRatio || 1,
          2
        );

        width = rect.width;
        height = rect.height;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function drawParticles() {
        if (document.hidden) {
          animationFrame = 0;
          return;
        }

        ctx.clearRect(0, 0, width, height);

        time += 0.018;

        particles.forEach(particle => {
          particle.y -= particle.speed;

          if (particle.y < -0.02) {
            particle.y = 1.02;
            particle.x = Math.random();
          }

          ctx.beginPath();

          ctx.fillStyle =
            `rgba(30,160,255,${
              0.16 +
              0.42 * Math.abs(
                Math.sin(time + particle.phase)
              )
            })`;

          ctx.shadowColor = "#19a8ff";
          ctx.shadowBlur = 9;

          ctx.arc(
            particle.x * width +
              Math.sin(time + particle.phase) * 12,
            particle.y * height,
            particle.size,
            0,
            Math.PI * 2
          );

          ctx.fill();
        });

        ctx.shadowBlur = 0;

        animationFrame = requestAnimationFrame(drawParticles);
      }

      function startParticles() {
        if (!animationFrame && !document.hidden) {
          animationFrame = requestAnimationFrame(drawParticles);
        }
      }

      function stopParticles() {
        if (animationFrame) {
          cancelAnimationFrame(animationFrame);
        }

        animationFrame = 0;
      }

      resizeCanvas();

      if ("ResizeObserver" in window) {
        new ResizeObserver(resizeCanvas).observe(hero);
      } else {
        window.addEventListener("resize", resizeCanvas);
      }

      let heroVisible = true;

      document.addEventListener("visibilitychange", () => {
        document.hidden || !heroVisible
          ? stopParticles()
          : startParticles();
      });

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(entries => {
          heroVisible = entries[0].isIntersecting;
          heroVisible ? startParticles() : stopParticles();
        }).observe(hero);
      }

      startParticles();
    }
  }

  /* =========================================================
     FILTER CHIPS
  ========================================================= */

  $$("[data-chips]").forEach(box => {
    const grid = box.nextElementSibling;

    if (!grid) return;

    $$(".chip", box).forEach(button => {
      button.addEventListener("click", () => {
        $$(".chip", box).forEach(chip => {
          chip.setAttribute(
            "aria-pressed",
            String(chip === button)
          );
        });

        $$(".ev", grid).forEach(card => {
          card.hidden =
            button.dataset.f !== "All" &&
            card.dataset.c !== button.dataset.f;
        });
      });
    });
  });

  /* =========================================================
     TEAM CAROUSEL
  ========================================================= */

  const track = $("#tk");
  const teamTitle = $(".tt");
  const wordsContainer = $("#wds");
  const slidesContainer = $("#sls");

  const totalElement = $("#total-members");
  const hint = $("#hn");

  const nameElement = $("#nm");
  const roleElement = $("#rl");
  const domainElement = $("#tm");

  const counterElement = $("#ct");
  const indexElement = $("#in");

  let members = [];
  let wordElements = [];
  let portraitElements = [];

  let activeIndex = -1;
  let mobileTimer = null;

  let touchStartX = null;
  let touchStartY = null;

  function animateText(element, value) {
    if (!element || element.textContent === value) return;

    element.textContent = value ?? "";

    if (!reducedMotion && element.animate) {
      element.animate(
        [
          {
            opacity: 0,
            transform: "translateY(14px)"
          },
          {
            opacity: 1,
            transform: "translateY(0)"
          }
        ],
        {
          duration: 420,
          easing: "cubic-bezier(.2,.8,.2,1)"
        }
      );
    }
  }

  function isMobileTeam() {
    return window.matchMedia(
      "(max-width: 700px), (pointer: coarse)"
    ).matches;
  }

  function sizeTrack() {
    if (!track) return;

    const height = window.innerHeight;

    if (!members.length) {
      track.style.height = `${height}px`;
      return;
    }

    const mobile = window.matchMedia(
      "(max-width: 700px)"
    ).matches;

    const step = mobile
      ? Math.max(520, Math.round(height * 0.78))
      : Math.max(560, Math.round(height * 0.72));

    track.style.height =
      `${height + members.length * step}px`;
  }

  function showEmptyTeam(message) {
    if (wordsContainer) {
      wordsContainer.replaceChildren();

      const empty = document.createElement("div");
      empty.className = "team-empty";
      empty.textContent = message;

      wordsContainer.appendChild(empty);
    }

    if (slidesContainer) {
      slidesContainer.replaceChildren();
    }

    animateText(nameElement, "Coming Soon");
    animateText(roleElement, "Meet our team");
    animateText(domainElement, "VISTAS ACM");
    animateText(counterElement, "00");

    setText(totalElement, "/ 00");
    setText(indexElement, "00");

    if (hint) hint.style.opacity = "0";

    sizeTrack();
  }

  function setMember(index) {
    if (
      !members.length ||
      index < 0 ||
      index >= members.length ||
      index === activeIndex
    ) {
      return;
    }

    activeIndex = index;

    const member = members[index];

    wordElements.forEach((element, i) => {
      element.className =
        `wd${
          i === index
            ? " on"
            : i < index
              ? " up"
              : ""
        }`;
    });

    portraitElements.forEach((element, i) => {
      element.className =
        `sl${members[i].image ? "" : " ph"}${
          i === index
            ? " on"
            : i < index
              ? " up"
              : ""
        }`;
    });

    if (teamTitle) {
      teamTitle.style.setProperty("--h", member.hue);
    }

    animateText(nameElement, member.name);
    animateText(roleElement, member.role);
    animateText(domainElement, member.domain);

    animateText(counterElement, pad(index + 1));

    setText(indexElement, pad(index + 1));

    if (hint) {
      hint.style.opacity = index > 0 ? "0" : "1";
    }

    const bar = $(".bar");

    if (bar) {
      bar.style.setProperty(
        "--p",
        String((index + 1) / members.length)
      );
    }
  }

  function buildTeamSlides() {
    if (!track || !wordsContainer || !slidesContainer) return;

    wordsContainer.replaceChildren();
    slidesContainer.replaceChildren();

    if (!members.length) {
      showEmptyTeam("TEAM PROFILES WILL BE ANNOUNCED SOON.");
      return;
    }

    members.forEach((member, index) => {
      const word = document.createElement("div");

      word.className = "wd";
      word.textContent = member.word;
      word.setAttribute("aria-hidden", "true");

      wordsContainer.appendChild(word);

      const slide = document.createElement("div");

      slide.className = `sl${member.image ? "" : " ph"}`;

      const img = document.createElement("img");

      img.src = member.image || LOGO;

      img.alt = member.image
        ? `Portrait of ${member.name}`
        : "VISTAS ACM member";

      img.loading = index === 0 ? "eager" : "lazy";
      img.decoding = "async";

      img.addEventListener("error", () => {
        img.onerror = null;
        img.src = LOGO;
        slide.classList.add("ph");
      });

      slide.appendChild(img);
      slidesContainer.appendChild(slide);
    });

    wordElements = $$(".wd", wordsContainer);
    portraitElements = $$(".sl", slidesContainer);

    sizeTrack();
    activeIndex = -1;

    setText(totalElement, `/ ${pad(members.length)}`);

    setMember(0);

    setupMobileTeam();
  }

  async function loadTeam() {
    if (!track) return;

    try {
      const response = await fetch("/api/config", {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(
          `Configuration request failed: ${response.status}`
        );
      }

      const config = await response.json();

      if (!config.supabaseUrl || !config.supabaseKey) {
        throw new Error("Supabase configuration is incomplete.");
      }

      const { createClient } = await import(
        "https://esm.sh/@supabase/supabase-js@2"
      );

      const supabase = createClient(
        config.supabaseUrl,
        config.supabaseKey
      );

      const { data, error } = await supabase
        .from("team_members")
        .select(
          "id, name, designation, domain, image_url, display_order"
        )
        .eq("status", "published")
        .order("display_order", { ascending: true });

      if (error) throw error;

      members = (data || []).map((member, index) => ({
        id: member.id,
        word: WORDS[index % WORDS.length],
        hue: HUES[index % HUES.length],
        name: member.name || "VISTAS ACM Member",
        role: member.designation || "Team Member",
        domain: member.domain || "VISTAS ACM",
        image: member.image_url || ""
      }));

      console.info(
        `VISTAS ACM: Loaded ${members.length} team members.`
      );

      buildTeamSlides();

    } catch (error) {
      console.error("Team loading failed:", error);

      showEmptyTeam(
        "TEAM PROFILES COULD NOT BE LOADED."
      );
    }
  }

  if (track) {
    sizeTrack();
    loadTeam();
  }

  /* =========================================================
     MOBILE TEAM SLIDESHOW
  ========================================================= */

  function stopMobileTimer() {
    if (mobileTimer) {
      clearInterval(mobileTimer);
    }

    mobileTimer = null;
  }

  function startMobileTimer() {
    stopMobileTimer();

    if (
      !members.length ||
      members.length < 2 ||
      !isMobileTeam() ||
      reducedMotion
    ) {
      return;
    }

    mobileTimer = setInterval(() => {
      if (document.hidden) return;

      setMember(
        (activeIndex + 1) % members.length
      );
    }, 5000);
  }

  function setupMobileTeam() {
    startMobileTimer();

    const stage = $(".tstage");

    if (!stage || stage.dataset.swipeReady) return;

    stage.dataset.swipeReady = "true";

    stage.addEventListener("touchstart", event => {
      touchStartX = event.changedTouches[0].clientX;
      touchStartY = event.changedTouches[0].clientY;
    }, { passive: true });

    stage.addEventListener("touchend", event => {
      if (
        touchStartX === null ||
        touchStartY === null ||
        !members.length
      ) {
        return;
      }

      const dx =
        event.changedTouches[0].clientX - touchStartX;

      const dy =
        event.changedTouches[0].clientY - touchStartY;

      if (
        Math.abs(dx) > 42 &&
        Math.abs(dx) > Math.abs(dy) * 1.2
      ) {
        const next =
          (
            activeIndex +
            (dx < 0 ? 1 : -1) +
            members.length
          ) % members.length;

        setMember(next);
        startMobileTimer();
      }

      touchStartX = null;
      touchStartY = null;
    }, { passive: true });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopMobileTimer();
    } else {
      startMobileTimer();
    }
  });

  /* =========================================================
     SCROLL PROGRESS
  ========================================================= */

  function updateTeamScroll() {
    if (
      !track ||
      !members.length ||
      isMobileTeam()
    ) {
      return;
    }

    const rect = track.getBoundingClientRect();

    const span = Math.max(
      1,
      rect.height - window.innerHeight
    );

    const progress = Math.min(
      1,
      Math.max(0, -rect.top / span)
    );

    const index = Math.min(
      members.length - 1,
      Math.floor(progress * members.length)
    );

    setMember(index);
  }

  let scrollFrame = 0;

  function onScroll() {
    scrollFrame = 0;

    const max =
      document.documentElement.scrollHeight -
      window.innerHeight;

    const progress = max > 0
      ? window.scrollY / max
      : 0;

    const progressBar = $("#pg");

    if (progressBar) {
      progressBar.style.transform =
        `scaleX(${progress})`;
    }

    updateNavbar();
    updateTeamScroll();
  }

  function requestScroll() {
    if (!scrollFrame) {
      scrollFrame = requestAnimationFrame(onScroll);
    }
  }

  if (!$("#pg")) {
    const progressBar = document.createElement("div");

    progressBar.id = "pg";

    document.body.appendChild(progressBar);
  }

  window.addEventListener("scroll", requestScroll, {
    passive: true
  });

  window.addEventListener("resize", () => {
    sizeTrack();
    startMobileTimer();
    requestScroll();
  });

  updateNavbar();
  requestScroll();

  /* =========================================================
     REVEAL ANIMATIONS
  ========================================================= */

  function countUp(element) {
    if (element.dataset.counted === "true") return;

    const target = Number(element.dataset.n);

    if (!Number.isFinite(target)) return;

    element.dataset.counted = "true";

    if (reducedMotion) {
      element.textContent = String(target);
      return;
    }

    const start = performance.now();
    const duration = 1300;

    function animate(now) {
      const progress = Math.min(
        1,
        (now - start) / duration
      );

      const value = Math.round(
        target * (1 - Math.pow(1 - progress, 3))
      );

      element.textContent = String(value);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    }

    requestAnimationFrame(animate);
  }

  let revealObserver = null;

  const showNow = element => {
    element.classList.add("in");
    const counter = element.matches("[data-n]") ? element : $("[data-n]", element);
    if (counter) countUp(counter);
  };

  if ("IntersectionObserver" in window && !reducedMotion) {
    revealObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          showNow(entry.target);
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -4% 0px" }
    );
  }

  let revealIndex = 0;
  const watchReveal = element => {
    if (element.dataset.rvWatched) return;
    element.dataset.rvWatched = "1";
    if (!revealObserver) return showNow(element);
    element.style.transitionDelay = `${(revealIndex++ % 4) * 70}ms`;
    revealObserver.observe(element);
  };

  $$(".rv").forEach(watchReveal);

  // Cards rendered later by the data modules (events, projects, home feeds)
  // join the same reveal system instead of staying hidden.
  if ("MutationObserver" in window) {
    new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType !== 1) return;
        if (node.matches(".rv")) watchReveal(node);
        $$(".rv", node).forEach(watchReveal);
      }));
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (!revealObserver) $$("[data-n]").forEach(countUp);

  /* =========================================================
     GSAP ENHANCEMENTS
  ========================================================= */

  function initGSAP() {
  if (
    reducedMotion ||
    !window.gsap ||
    !window.ScrollTrigger
  ) {
    return;
  }

  const gsap = window.gsap;

  gsap.registerPlugin(window.ScrollTrigger);

  // Wait until intro loader disappears
  const whenIntroDone = callback => {
    const isBusy = () => {
      const loader = document.getElementById("intro-loader");
      if (document.documentElement.classList.contains("pt-arriving")) return true;
      return loader && !loader.classList.contains("is-leaving");
    };

    if (!isBusy()) return callback();

    const started = performance.now();

    const timer = window.setInterval(() => {
      if (!isBusy() || performance.now() - started > 9000) {
        window.clearInterval(timer);
        callback();
      }
    }, 60);
  };

  // Hero animation
  const heroItems = $$( 
    ".hero .mono, .hero .lead, .hero .acts"
  );

  if (heroItems.length) {
    whenIntroDone(() => {
      gsap.fromTo(
        heroItems,
        {
          y: 30,
          opacity: 0
        },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.12,
          ease: "power3.out",
          delay: 0.2,
          clearProps: "transform,opacity"
        }
      );
    });
  }

  // Scroll reveal
  $$(".gsap-reveal").forEach(element => {
    gsap.fromTo(
      element,
      {
        y: 34,
        opacity: 0
      },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: element,
          start: "top 86%",
          once: true,
          invalidateOnRefresh: true
        }
      }
    );
  });

  // Subtle depth on desktop only. gsap.matchMedia() reverts every tween and
  // ScrollTrigger it creates when the breakpoint changes or the page unloads.
  const motion = gsap.matchMedia();

  motion.add("(min-width: 861px) and (hover: hover)", () => {
    $$(".ph .num").forEach(element => {
      gsap.fromTo(
        element,
        { yPercent: -4 },
        {
          yPercent: 14,
          ease: "none",
          scrollTrigger: {
            trigger: element.closest(".ph") || element,
            start: "top top",
            end: "bottom top",
            scrub: 0.6
          }
        }
      );
    });

    const mark = $(".hero .mark");
    if (mark) {
      gsap.to(mark, {
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.6
        }
      });
    }

    const statement = $(".chapter-statement-copy");
    if (statement) {
      gsap.fromTo(
        statement,
        { xPercent: -1.5 },
        {
          xPercent: 1.5,
          ease: "none",
          scrollTrigger: {
            trigger: ".chapter-statement",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.8
          }
        }
      );
    }
  });

  window.addEventListener("pagehide", () => {
    motion.revert();
    window.ScrollTrigger.getAll().forEach(trigger => trigger.kill());
  }, { once: true });

  // Mobile layout refresh
  const refresh = () => {
    window.ScrollTrigger.refresh();
  };

  window.addEventListener("load", refresh, { once: true });

  window.addEventListener("resize", () => {
    clearTimeout(window._gsapRefreshTimer);

    window._gsapRefreshTimer = setTimeout(refresh, 250);
  });

  window.addEventListener("orientationchange", () => {
    setTimeout(refresh, 400);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refresh);
  }

  setTimeout(refresh, 500);
}

if (document.readyState === "complete") {
  initGSAP();
} else {
  window.addEventListener("load", initGSAP, { once: true });
}

  /* =========================================================
     CONTACT FORM
  ========================================================= */

  // Set the chapter's confirmed address here (or on <form data-email="...">).
  // While empty, the visitor's mail app opens without a recipient.
  const CONTACT_EMAIL = "";

  const contactForm = $("#f");

  if (contactForm) {
    contactForm.addEventListener("submit", event => {
      event.preventDefault();

      const data = new FormData(contactForm);

      const body = [
        `Name: ${data.get("name") || ""}`,
        `Email: ${data.get("email") || ""}`,
        `Branch/Year: ${data.get("by") || ""}`,
        `Interest: ${data.get("int") || ""}`,
        "",
        String(data.get("msg") || "")
      ].join("\n");

      const subject = encodeURIComponent(
        "VISTAS ACM membership request"
      );

      const recipient = (contactForm.dataset.email || CONTACT_EMAIL || "").trim();

      location.href =
        `mailto:${encodeURIComponent(recipient).replace(/%40/g, "@")}?subject=${subject}&body=${encodeURIComponent(body)}`;

      setText(
        $("#ok"),
        "Opening your email application."
      );
    });
  }

  /* =========================================================
     PAGE TRANSITIONS — cinematic framed reveal
     The opening intro above remains the one-time main loader.
     This separate transition is only used between inner pages.
  ========================================================= */

  const transitionKey = "vistas-acm-page-transition";
  const transitionLabels = {
    about: "ABOUT THE CHAPTER",
    domains: "EXPLORE OUR DOMAINS",
    events: "WHAT'S HAPPENING",
    projects: "BUILT BY OUR COMMUNITY",
    team: "MEET THE TEAM",
    gallery: "MOMENTS & MEMORIES",
    contact: "GET IN TOUCH"
  };

  if (wipe && !$(".pt-frame", wipe)) {
    wipe.innerHTML = `
      <div class="pt-aura"></div>
      <div class="pt-frame">
        <div class="pt-topline"><span>VISTAS ACM</span><span class="pt-status">STUDENT CHAPTER <i></i></span></div>
        <div class="pt-centre"><span class="pt-kicker">ACM STUDENT CHAPTER</span><strong class="pt-title">IDEAS INTO IMPACT</strong><span class="pt-loading"><i></i><i></i><i></i></span></div>
        <div class="pt-bottom"><img src="assets/vistas-acm-blue-logo.jpg" alt=""><span>COMPUTING · COMMUNITY · CREATIVITY</span></div>
      </div>`;
    wipe.setAttribute("aria-hidden", "true");
  }

  function wipeIn(callback, page = "") {
    if (!wipe || reducedMotion) {
      callback();
      return;
    }

    try { sessionStorage.setItem(transitionKey, page || "inner"); } catch (_) {}
    const title = $(".pt-title", wipe);
    if (title) title.textContent = transitionLabels[page] || "IDEAS INTO IMPACT";
    wipe.classList.remove("pt-out");
    wipe.classList.add("pt-in");
    // Let the frame, title and sweep finish before changing the document.
    window.setTimeout(callback, 980);
  }

  function wipeOut() {
    if (!wipe || reducedMotion) return;
    wipe.classList.remove("pt-in");
    // Force the browser to commit the covered state before starting the reveal.
    void wipe.offsetWidth;
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("pt-arriving");
      wipe.classList.add("pt-out");
      window.setTimeout(() => {
        wipe.classList.remove("pt-out");
      }, 1120);
    });
  }

  // A transition requested on the previous page is revealed away here.
  // Home intentionally never uses this transition loader.
  let incomingTransition = null;
  try {
    incomingTransition = sessionStorage.getItem(transitionKey);
    if (incomingTransition) sessionStorage.removeItem(transitionKey);
  } catch (_) {}
  if (incomingTransition && document.body.dataset.page !== "home") {
    const title = $(".pt-title", wipe || document);
    if (title) title.textContent = transitionLabels[document.body.dataset.page] || "IDEAS INTO IMPACT";
    if (wipe && !reducedMotion) {
      // The loader is already fully drawn by the html.pt-arriving CSS, so it
      // does not play a second time. Hold briefly for load + fonts, then reveal.
      let released = false;
      const releaseIncoming = () => {
        if (released) return;
        released = true;
        window.setTimeout(wipeOut, 450);
      };
      const afterPageReady = () => {
        const fontsReady = document.fonts && document.fonts.ready
          ? document.fonts.ready.catch(() => {})
          : Promise.resolve();
        fontsReady.then(releaseIncoming);
      };
      if (document.readyState === "complete") afterPageReady();
      else window.addEventListener("load", afterPageReady, { once: true });
      // Safety release for slow networks or a missed load event.
      window.setTimeout(releaseIncoming, 3500);
    } else {
      document.documentElement.classList.remove("pt-arriving");
    }
  }

  // Back/forward cache: never restore a page stuck under the loader.
  window.addEventListener("pageshow", event => {
    if (!event.persisted || !wipe) return;
    document.documentElement.classList.remove("pt-arriving", "il-pending");
    wipe.classList.remove("pt-in", "pt-out");
  });

  /* =========================================================
     SPA ROUTING
  ========================================================= */

  const TITLES = window.TITLES || {};

  function routeSPA(first = false) {
    let page = location.hash.slice(1);

    if (!TITLES[page]) {
      page = "home";
    }

    $$(".view").forEach(view => {
      view.hidden = view.id !== `v-${page}`;
    });

    if (TITLES[page]) {
      document.title = TITLES[page];
    }

    document.body.classList.toggle(
      "home",
      page === "home"
    );

    setActiveNavigation(page);

    window.scrollTo({
      top: 0,
      behavior: "instant"
    });

    sizeTrack();
    activeIndex = -1;

    setMember(0);
    updateNavbar();
    closeMenu();

    if (!first && page !== "home") {
      wipeOut();
    }
  }

  if (isSPA) {
    window.addEventListener("hashchange", () => {
      routeSPA(false);
    });

    routeSPA(true);
  }

  /* =========================================================
     INTERNAL PAGE NAVIGATION
  ========================================================= */

  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-p]");

    if (
      !link ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    if (
      link.target === "_blank" ||
      link.hasAttribute("download")
    ) {
      return;
    }

    const href = link.getAttribute("href");

    if (!href || href.startsWith("#")) return;

    let destination;

    try {
      destination = new URL(href, location.href);
    } catch {
      return;
    }

    if (destination.origin !== location.origin) return;

    const page = link.dataset.p;

    if (isSPA) {
      event.preventDefault();

      if (location.hash.slice(1) !== page) {
        if (page === "home") {
          location.hash = page;
        } else {
          wipeIn(() => {
            location.hash = page;
          }, page);
        }
      }

      return;
    }

    if (destination.pathname === location.pathname) return;

    event.preventDefault();

    closeMenu();

    // Home always returns through its normal experience; the cinematic
    // inner-page transition is reserved for non-home destinations.
    if (page === "home") {
      sessionStorage.removeItem(transitionKey);
      location.href = destination.href;
      return;
    }

    wipeIn(() => {
      location.href = destination.href;
    }, page);
  });

  /* =========================================================
     INITIALIZATION
  ========================================================= */

  console.info("VISTAS ACM website initialized.");

})();

/* =========================================================
   PHASE 8 — ACCESSIBLE BACK-TO-TOP CONTROL
========================================================= */
(() => {
  if (document.querySelector('.vistas-back-top')) return;

  const button = document.createElement('button');
  button.className = 'vistas-back-top';
  button.type = 'button';
  button.setAttribute('aria-label', 'Back to top');
  button.title = 'Back to top';
  button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(button);

  const update = () => {
    button.classList.toggle('is-visible', window.scrollY > 420);
  };

  button.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  });

  window.addEventListener('scroll', update, { passive: true });
  update();
})();


/* =========================================================
   PHASE 9 — LIGHTWEIGHT AMBIENT PARTICLE NETWORK
   Decorative only; disabled for reduced-motion preferences.
========================================================= */
(() => {
  const page = document.body?.dataset?.page;
  if (!page || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (window.matchMedia("(max-width: 860px), (pointer: coarse)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "vistas-atmosphere-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    canvas.remove();
    return;
  }

  const pointer = { x: -1000, y: -1000 };
  let points = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let running = !document.hidden;
  let lastFrame = 0;

  const isSmall = window.matchMedia("(max-width: 700px)").matches;
  const count = isSmall ? 24 : 48;
  const connectionDistance = isSmall ? 92 : 128;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    points = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - .5) * .20,
      vy: (Math.random() - .5) * .20,
      radius: Math.random() * 1.15 + .45,
      alpha: Math.random() * .28 + .12
    }));
  }

  function draw(timestamp) {
    if (!running) return;
    frame = requestAnimationFrame(draw);

    // Cap the decorative effect at roughly 30fps.
    if (timestamp - lastFrame < 32) return;
    lastFrame = timestamp;

    context.clearRect(0, 0, width, height);

    for (let i = 0; i < points.length; i++) {
      const point = points[i];

      point.x += point.vx;
      point.y += point.vy;

      if (point.x < -8 || point.x > width + 8) point.vx *= -1;
      if (point.y < -8 || point.y > height + 8) point.vy *= -1;

      const dx = pointer.x - point.x;
      const dy = pointer.y - point.y;
      const distanceToPointer = Math.hypot(dx, dy);

      if (distanceToPointer < 115) {
        point.x -= dx * .00045;
        point.y -= dy * .00045;
      }

      context.beginPath();
      context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(115, 190, 255, ${point.alpha})`;
      context.fill();

      for (let j = i + 1; j < points.length; j++) {
        const other = points[j];
        const distance = Math.hypot(point.x - other.x, point.y - other.y);

        if (distance < connectionDistance) {
          const opacity = (1 - distance / connectionDistance) * .105;
          context.beginPath();
          context.moveTo(point.x, point.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(65, 151, 235, ${opacity})`;
          context.lineWidth = .7;
          context.stroke();
        }
      }
    }
  }

  function start() {
    if (running) return;
    running = true;
    frame = requestAnimationFrame(draw);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  resize();
  frame = requestAnimationFrame(draw);
})();


/* =========================================================
   PHASE 9.1 — GLOBAL TOPOGRAPHIC BACKGROUND VIDEO
   Injected only on public pages (body[data-page]); the
   admin dashboard is intentionally left unchanged.
========================================================= */
(() => {
  const body = document.body;
  if (!body || !body.matches("[data-page]")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (window.matchMedia("(max-width: 860px), (pointer: coarse)").matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  if (document.getElementById("vistas-bg-motion")) return;

  const layer = document.createElement("div");
  layer.className = "vistas-bg-motion";
  layer.id = "vistas-bg-motion";
  layer.setAttribute("aria-hidden", "true");

  const video = document.createElement("video");
  video.src = "assets/vistas-topography.mp4";
  video.autoplay = true;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");

  // If the optional video file is not deployed, drop the layer quietly.
  video.addEventListener("error", () => layer.remove(), { once: true });

  layer.appendChild(video);
  body.prepend(layer);

  const playVideo = () => {
    if (!document.hidden) video.play().catch(() => {});
  };
  const pauseVideo = () => video.pause();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseVideo();
    else playVideo();
  });

  // Start after the page's first paint to avoid delaying content.
  if ("requestIdleCallback" in window) {
    requestIdleCallback(playVideo, { timeout: 1800 });
  } else {
    window.setTimeout(playVideo, 250);
  }
})();
