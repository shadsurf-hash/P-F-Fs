(function () {
  "use strict";

  var config = window.PURPLE_FLIRT_CONFIG || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function storeUrl(key) {
    var value = (config[key] || "").trim();
    return /^https:\/\//.test(value) ? value : null;
  }

  var stores = {
    apple: storeUrl("APPLE_APP_STORE_URL"),
    google: storeUrl("GOOGLE_PLAY_STORE_URL"),
  };

  function initStoreLinks() {
    document.querySelectorAll("[data-store]").forEach(function (link) {
      var url = stores[link.getAttribute("data-store")];
      if (url) {
        link.href = url;
        link.rel = "noopener";
        return;
      }
      link.setAttribute("aria-disabled", "true");
      link.title = "Coming soon";
      link.addEventListener("click", function (event) {
        event.preventDefault();
      });
    });

    var ua = navigator.userAgent || "";
    var isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    var isAndroid = /Android/i.test(ua);
    var deviceUrl = isIOS ? stores.apple : isAndroid ? stores.google : null;
    if (deviceUrl) {
      document.querySelectorAll("[data-download-cta]").forEach(function (link) {
        link.href = deviceUrl;
        link.rel = "noopener";
      });
    }
  }

  function initStructuredData() {
    var installUrls = [stores.apple, stores.google].filter(Boolean);
    var data = {
      "@context": "https://schema.org",
      "@type": "MobileApplication",
      name: "Lava Lamp Love",
      alternateName: "Purple Flirt",
      description: "Flirt without words. Tap a signal and your screen glows with its colour and meaning. No swiping, no messages.",
      operatingSystem: "iOS, Android",
      applicationCategory: "SocialNetworkingApplication",
      contentRating: "18+",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    };
    if (installUrls.length) {
      data.installUrl = installUrls[0];
      data.sameAs = installUrls;
    }
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  function initHeader() {
    var header = document.querySelector("[data-header]");
    var toggle = document.querySelector("[data-nav-toggle]");
    var menu = document.querySelector("[data-nav-menu]");
    if (!header || !toggle || !menu) return;

    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.classList.toggle("is-open", open);
      header.classList.toggle("is-open", open);
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menu.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (menu.classList.contains("is-open") && !header.contains(event.target)) setOpen(false);
    });

    window.matchMedia("(min-width: 960px)").addEventListener("change", function (event) {
      if (event.matches) setOpen(false);
    });
  }

  function initActiveSection() {
    var links = Array.prototype.slice.call(document.querySelectorAll("[data-nav-link]"));
    if (!links.length || !("IntersectionObserver" in window)) return;

    var byId = {};
    links.forEach(function (link) {
      byId[link.hash.slice(1)] = link;
    });

    var visible = {};
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          visible[entry.target.id] = entry.isIntersecting;
        });
        var current = Object.keys(byId).filter(function (id) {
          return visible[id];
        })[0];
        links.forEach(function (link) {
          if (link.hash.slice(1) === current) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) observer.observe(section);
    });
  }

  function initReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window) || reduceMotion.matches) {
      items.forEach(function (item) {
        item.classList.add("is-visible");
      });
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  // Copy matches SIGNAL_DATA in app/signal/[type].tsx.
  var SIGNAL_MEANINGS = {
    go: "Let's get together!",
    maybe: "Show me what you got!",
    stop: "Not interested. Thanks Anyway!",
    flirt: "Hi there! I'm flirting with you.",
    lava: "Hot! You're on fire!",
    wink: "*WINK*",
  };

  function initSignalDemo() {
    var demo = document.querySelector("[data-signal-demo]");
    if (!demo) return;

    var buttons = Array.prototype.slice.call(demo.querySelectorAll("[data-signal]"));
    var screens = demo.querySelectorAll("[data-signal-screen]");
    var meaning = demo.querySelector("[data-signal-meaning]");
    var order = buttons.map(function (button) {
      return button.getAttribute("data-signal");
    });
    var current = order[0];
    var timer = null;
    var userTookOver = false;

    function show(type) {
      current = type;
      buttons.forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.getAttribute("data-signal") === type));
      });
      screens.forEach(function (screen) {
        screen.classList.toggle("is-active", screen.getAttribute("data-signal-screen") === type);
      });
      if (meaning) meaning.textContent = "\u201C" + SIGNAL_MEANINGS[type] + "\u201D";
    }

    function stop() {
      if (timer) window.clearInterval(timer);
      timer = null;
    }

    function start() {
      if (timer || userTookOver || reduceMotion.matches) return;
      timer = window.setInterval(function () {
        show(order[(order.indexOf(current) + 1) % order.length]);
      }, 3200);
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        userTookOver = true;
        stop();
        show(button.getAttribute("data-signal"));
      });
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) start();
          else stop();
        },
        { threshold: 0.35 }
      ).observe(demo);
    }
  }

  function initFlashDemo() {
    var card = document.querySelector("[data-flash-demo]");
    if (!card) return;

    function on(button) {
      card.style.setProperty("--flash-color", button.getAttribute("data-flash"));
      card.classList.add("is-flashing");
      button.classList.add("is-held");
    }

    function off(button) {
      card.classList.remove("is-flashing");
      button.classList.remove("is-held");
    }

    card.querySelectorAll("[data-flash]").forEach(function (button) {
      button.addEventListener("pointerdown", function (event) {
        if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
        on(button);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (type) {
        button.addEventListener(type, function () {
          off(button);
        });
      });
      button.addEventListener("keydown", function (event) {
        if ((event.key === " " || event.key === "Enter") && !event.repeat) {
          event.preventDefault();
          on(button);
        }
      });
      button.addEventListener("keyup", function (event) {
        if (event.key === " " || event.key === "Enter") off(button);
      });
      button.addEventListener("blur", function () {
        off(button);
      });
      button.addEventListener("contextmenu", function (event) {
        event.preventDefault();
      });
    });
  }

  function initCarousel() {
    var track = document.querySelector("[data-carousel-track]");
    var prev = document.querySelector("[data-carousel-prev]");
    var next = document.querySelector("[data-carousel-next]");
    if (!track || !prev || !next) return;

    function step() {
      var slide = track.querySelector(".shot");
      if (!slide) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var perView = Math.max(1, Math.floor((track.clientWidth + gap) / (slide.offsetWidth + gap)) - 1);
      return perView * (slide.offsetWidth + gap);
    }

    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    }

    prev.addEventListener("click", function () {
      track.scrollBy({ left: -step(), behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
    next.addEventListener("click", function () {
      track.scrollBy({ left: step(), behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function initYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach(function (node) {
      node.textContent = year;
    });
  }

  initStoreLinks();
  initStructuredData();
  initHeader();
  initActiveSection();
  initReveal();
  initSignalDemo();
  initFlashDemo();
  initCarousel();
  initYear();
})();
