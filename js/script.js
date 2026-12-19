
(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* 1. FOOTER YEAR
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* 2. HEADER SCROLL STATE & BACK-TO-TOP BUTTON
     ------------------------------------------------------------------------ */
  const header = document.getElementById("site-header");
  const backToTopBtn = document.getElementById("back-to-top");

  function handleScroll() {
    const scrollY = window.scrollY || window.pageYOffset;
    if (header) {
      header.classList.toggle("is-scrolled", scrollY > 16);
    }
    if (backToTopBtn) {
      backToTopBtn.classList.toggle("is-visible", scrollY > 300);
    }
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth"
      });
    });
  }

  /* 3. MOBILE NAVIGATION MENU
     ------------------------------------------------------------------------ */
  const navToggle = document.getElementById("nav-toggle");
  const primaryNav = document.getElementById("primary-nav");

  function closeMobileNav() {
    if (!navToggle || !primaryNav) return;
    navToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", function () {
      const isExpanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isExpanded));
      primaryNav.classList.toggle("is-open", !isExpanded);
    });

    // Close menu when a link is clicked
    primaryNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMobileNav);
    });

    // Close menu on Escape key
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
        closeMobileNav();
        navToggle.focus();
      }
    });

    // Close menu on outside click
    document.addEventListener("click", function (event) {
      if (
        primaryNav.classList.contains("is-open") &&
        !primaryNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        closeMobileNav();
      }
    });

    // Reset menu when resizing to desktop width
    window.addEventListener("resize", function () {
      if (window.innerWidth > 820) {
        closeMobileNav();
      }
    });
  }

  /* 4. SUBTLE FLOATING GOLDEN PARTICLES (RESPECTS REDUCED MOTION)
     ------------------------------------------------------------------------ */
  function initArcaneParticles() {
    const canvas = document.getElementById("arcane-particles");
    if (!canvas || prefersReducedMotion.matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles = [];
    let animationId = null;

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const count = Math.min(34, Math.max(14, Math.floor((width * height) / 48000)));
      particles = Array.from({ length: count }, function () {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.6 + 0.6,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -(Math.random() * 0.22 + 0.06),
          alpha: Math.random() * 0.45 + 0.12
        };
      });
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(212, 175, 55, " + p.alpha.toFixed(2) + ")";
        ctx.fill();
      }
      animationId = window.requestAnimationFrame(draw);
    }

    resize();
    draw();

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && animationId) {
        window.cancelAnimationFrame(animationId);
        animationId = null;
      } else if (!document.hidden && !animationId && !prefersReducedMotion.matches) {
        draw();
      }
    });
  }

  initArcaneParticles();

  /* 5. GALLERY FILTERING & ACCESSIBLE LIGHTBOX
     ------------------------------------------------------------------------ */
  const filterButtons = document.querySelectorAll(".filter-btn");
  const galleryItems = document.querySelectorAll(".gallery-item");
  const galleryStatus = document.getElementById("gallery-status");

  if (filterButtons.length > 0 && galleryItems.length > 0) {
    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const filter = btn.getAttribute("data-filter") || "all";

        filterButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === btn));
        });

        let visibleCount = 0;
        galleryItems.forEach(function (item) {
          const category = item.getAttribute("data-category");
          const shouldShow = filter === "all" || category === filter;
          item.classList.toggle("is-hidden", !shouldShow);
          if (shouldShow) visibleCount++;
        });

        if (galleryStatus) {
          galleryStatus.textContent =
            "Showing " + visibleCount + " of " + galleryItems.length + " items";
        }
      });
    });
  }

  // Lightbox Modal
  const lightbox = document.getElementById("lightbox");
  if (lightbox) {
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxTitle = document.getElementById("lightbox-title");
    const lightboxCategory = document.getElementById("lightbox-category");
    const lightboxDesc = document.getElementById("lightbox-desc");
    const lightboxClose = document.getElementById("lightbox-close");
    const lightboxPrev = document.getElementById("lightbox-prev");
    const lightboxNext = document.getElementById("lightbox-next");

    let activeTriggers = [];
    let currentIndex = 0;
    let lastFocusedElement = null;

    function getVisibleTriggers() {
      return Array.from(document.querySelectorAll(".gallery-item:not(.is-hidden) .gallery-trigger")).filter(function (el) {
        return !el.closest(".project-card.is-hidden");
      });
    }

    function renderLightbox(index) {
      if (!activeTriggers.length) return;
      currentIndex = (index + activeTriggers.length) % activeTriggers.length;
      const trigger = activeTriggers[currentIndex];
      const src = trigger.getAttribute("data-lightbox-src") || "";
      const title = trigger.getAttribute("data-lightbox-title") || "Image Preview";
      const category = trigger.getAttribute("data-lightbox-category") || "";
      const desc = trigger.getAttribute("data-lightbox-desc") || "";

      if (lightboxImg) {
        lightboxImg.src = src;
        lightboxImg.alt = title;
      }
      if (lightboxTitle) lightboxTitle.textContent = title;
      if (lightboxCategory) lightboxCategory.textContent = category;
      if (lightboxDesc) lightboxDesc.textContent = desc;
    }

    function openLightbox(triggerEl) {
      activeTriggers = getVisibleTriggers();
      const idx = activeTriggers.indexOf(triggerEl);
      if (idx === -1) return;

      lastFocusedElement = triggerEl;
      renderLightbox(idx);
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (lightboxClose) lightboxClose.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocusedElement) {
        lastFocusedElement.focus();
        lastFocusedElement = null;
      }
    }

    document.querySelectorAll(".gallery-trigger").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openLightbox(trigger);
      });
    });

    if (lightboxClose) {
      lightboxClose.addEventListener("click", closeLightbox);
    }
    if (lightboxPrev) {
      lightboxPrev.addEventListener("click", function () {
        renderLightbox(currentIndex - 1);
      });
    }
    if (lightboxNext) {
      lightboxNext.addEventListener("click", function () {
        renderLightbox(currentIndex + 1);
      });
    }

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!lightbox.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === "ArrowLeft") {
        renderLightbox(currentIndex - 1);
      } else if (event.key === "ArrowRight") {
        renderLightbox(currentIndex + 1);
      }
    });
  }

  /* 6. CONTACT PAGE — COPY EMAIL & FRONTEND FORM VALIDATION
     ------------------------------------------------------------------------ */
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyEmailStatus = document.getElementById("copy-email-status");

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", function () {
      const email = copyEmailBtn.getAttribute("data-email") || "dzulwanadhaaa@gmail.com";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          copyEmailBtn.textContent = "Email Copied!";
          if (copyEmailStatus) copyEmailStatus.textContent = "Email address copied to clipboard.";
          window.setTimeout(function () {
            copyEmailBtn.textContent = "Copy Email Address";
          }, 2500);
        });
      } else {
        copyEmailBtn.textContent = email;
      }
    });
  }

  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    const nameInput = document.getElementById("contact-name");
    const emailInput = document.getElementById("contact-email");
    const subjectInput = document.getElementById("contact-subject");
    const messageInput = document.getElementById("contact-message");
    const feedbackEl = document.getElementById("form-feedback");
    const resetBtn = document.getElementById("form-reset-btn");

    const fields = [
      {
        input: nameInput,
        errorEl: document.getElementById("name-error"),
        validate: function (val) {
          if (!val) return "Please enter your full name.";
          if (val.length < 2) return "Name must be at least 2 characters.";
          return "";
        }
      },
      {
        input: emailInput,
        errorEl: document.getElementById("email-error"),
        validate: function (val) {
          if (!val) return "Please enter your email address.";
          const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailPattern.test(val)) return "Please enter a valid email address (e.g., name@example.com).";
          return "";
        }
      },
      {
        input: subjectInput,
        errorEl: document.getElementById("subject-error"),
        validate: function (val) {
          if (!val) return "Please enter a subject.";
          if (val.length < 3) return "Subject must be at least 3 characters.";
          return "";
        }
      },
      {
        input: messageInput,
        errorEl: document.getElementById("message-error"),
        validate: function (val) {
          if (!val) return "Please enter your message.";
          if (val.length < 10) return "Message must be at least 10 characters.";
          return "";
        }
      }
    ];

    function validateField(field) {
      if (!field.input) return true;
      const value = field.input.value.trim();
      const errorMessage = field.validate(value);

      if (errorMessage) {
        field.input.setAttribute("aria-invalid", "true");
        field.input.classList.remove("is-valid");
        if (field.errorEl) field.errorEl.textContent = errorMessage;
        return false;
      }

      field.input.setAttribute("aria-invalid", "false");
      field.input.classList.add("is-valid");
      if (field.errorEl) field.errorEl.textContent = "";
      return true;
    }

    fields.forEach(function (field) {
      if (!field.input) return;
      field.input.addEventListener("blur", function () {
        validateField(field);
      });
      field.input.addEventListener("input", function () {
        if (field.input.getAttribute("aria-invalid") === "true") {
          validateField(field);
        }
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        fields.forEach(function (field) {
          if (field.input) {
            field.input.removeAttribute("aria-invalid");
            field.input.classList.remove("is-valid");
          }
          if (field.errorEl) field.errorEl.textContent = "";
        });
        if (feedbackEl) {
          feedbackEl.className = "form-feedback";
          feedbackEl.textContent = "";
        }
      });
    }

    contactForm.addEventListener("submit", function (event) {
      event.preventDefault();

      let firstInvalid = null;
      let isFormValid = true;

      fields.forEach(function (field) {
        const valid = validateField(field);
        if (!valid) {
          isFormValid = false;
          if (!firstInvalid) firstInvalid = field.input;
        }
      });

      if (!isFormValid) {
        if (feedbackEl) {
          feedbackEl.className = "form-feedback form-feedback--error is-visible";
          feedbackEl.textContent =
            "Please review and correct the highlighted fields before continuing.";
        }
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const name = nameInput.value.trim();
      const email = emailInput.value.trim();
      const subject = subjectInput.value.trim();
      const message = messageInput.value.trim();

      const bodyText =
        "Hello Dzul Wan Adha,\n\n" +
        message +
        "\n\n---\nFrom: " +
        name +
        " (" +
        email +
        ")";

      const mailtoHref =
        "mailto:dzulwanadhaaa@gmail.com?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(bodyText);

      if (feedbackEl) {
        feedbackEl.className = "form-feedback form-feedback--success is-visible";
        feedbackEl.innerHTML = "";

        const statusText = document.createElement("p");
        statusText.style.marginBottom = "0.5rem";
        statusText.style.color = "inherit";
        statusText.textContent =
          "Your message details have been validated. Because this is a static website without a backend server, no email has been sent automatically. Use the button below to open this draft in your email client.";

        const actionsWrap = document.createElement("div");
        actionsWrap.className = "form-feedback__actions";

        const mailtoLink = document.createElement("a");
        mailtoLink.href = mailtoHref;
        mailtoLink.className = "btn btn--primary";
        mailtoLink.textContent = "Open Draft in Email Client";

        actionsWrap.appendChild(mailtoLink);
        feedbackEl.appendChild(statusText);
        feedbackEl.appendChild(actionsWrap);
      }
    });
  }

  /* 7. PROJECTS PAGE — CATEGORY FILTERING & ACCESSIBLE DETAIL MODAL
     ------------------------------------------------------------------------ */
  const projectFilterButtons = document.querySelectorAll(".project-filter-btn");
  const projectCards = document.querySelectorAll(".project-card[data-categories]");
  const projectFilterStatus = document.getElementById("project-filter-status");

  if (projectFilterButtons.length > 0 && projectCards.length > 0) {
    projectFilterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const filter = btn.getAttribute("data-project-filter") || "all";

        projectFilterButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === btn));
        });

        let visibleCount = 0;
        projectCards.forEach(function (card) {
          const cats = (card.getAttribute("data-categories") || "").split(/\s+/).filter(Boolean);
          const shouldShow = filter === "all" || cats.indexOf(filter) !== -1;
          card.classList.toggle("is-hidden", !shouldShow);
          if (shouldShow) visibleCount++;
        });

        if (projectFilterStatus) {
          projectFilterStatus.textContent =
            "Showing " + visibleCount + " of " + projectCards.length + " projects";
        }
      });
    });
  }

  const projectModal = document.getElementById("project-modal");
  if (projectModal) {
    const projectDetails = {
      "barber-booking-system": {
        title: "Barber Booking System",
        category: "Academic & Web Project · Diploma FYP",
        status: "Completed · DICE 2024 Gold Award",
        statusClass: "badge badge--gold",
        image: "assets/images/barber-landing.jpg",
        imageAlt: "Azmir Barbershop landing page for Smart Barber Booking System",
        containImage: false,
        description:
          "A web-based Smart Barber Booking system developed for Azmir Barbershop as my Diploma Final Year Project at Politeknik Muadzam Shah (DFT 50114). It replaces manual appointment handling with online and walk-in WhatsApp booking, staff profile management, and transparent customer service ratings.",
        meta: [
          { label: "Role", value: "Back-End Developer" },
          { label: "Platform", value: "Web Browser (Desktop & Mobile)" },
          { label: "Recognition", value: "DICE 2024 Gold, INIIC Silver, MyIPO (LY2024C07058)" }
        ],
        tags: ["PHP", "MySQL", "Bootstrap", "JavaScript", "HTML5", "CSS3", "PHPMailer"],
        features: [
          "Online and walk-in appointment booking linked to WhatsApp.",
          "Barber employee and profile management dashboard.",
          "Customer service rating and review system.",
          "Responsive interface for mobile and desktop customers.",
          "Awarded Gold Medal & Best Booth at DICE 2024 and registered with MyIPO."
        ],
        links: [
          { label: "View Exhibition Gallery", href: "gallery.html", primary: true, external: false }
        ]
      },
      "eclipse-rpg": {
        title: "ECLIPSE — Dark Fantasy Text RPG",
        category: "Game Development",
        status: "Completed · v1.0",
        statusClass: "badge badge--gold",
        image: "assets/images/eclipse-logo.jpg",
        imageAlt: "Official logo for ECLIPSE — Dark Fantasy Text RPG",
        containImage: true,
        description:
          "ECLIPSE is a dark fantasy text-based RPG developed using Godot Engine. The project explores character progression, fantasy elements, turn-based combat logs, and RPG systems packaged for Android.",
        meta: [
          { label: "Developer", value: "Solo Developer" },
          { label: "Engine", value: "Godot Engine" },
          { label: "Platform", value: "Android" },
          { label: "Release", value: "Completed (v1.0)" }
        ],
        tags: ["Godot Engine", "GDScript", "JSON Data", "Android"],
        features: [
          "Dark fantasy text-based exploration and realm progression.",
          "Character classes, bloodlines, passive traits, and core attribute allocation.",
          "Ashen Hamlet safe-haven hub with resting and world calendar progression.",
          "Turn-based dungeon encounters, combat victory logs, and loot drops.",
          "Persistent save-slot system designed for Android devices."
        ],
        links: [
          { label: "View on itch.io ↗", href: "https://contz1004.itch.io/eclipse", primary: true, external: true }
        ]
      },
      "lifepull": {
        title: "LifePull",
        category: "Android Game Development",
        status: "In Development",
        statusClass: "badge badge--violet",
        image: "assets/images/project-lifepull-placeholder.svg",
        imageAlt: "Mystical purple and gold artwork placeholder for LifePull Android game",
        containImage: false,
        description:
          "LifePull is a mobile gacha and collection game developed using Godot Engine. Players can explore a collection of unique items through summoning mechanics, progression systems and additional gameplay activities.",
        meta: [
          { label: "Engine", value: "Godot Engine 4.6" },
          { label: "Language", value: "GDScript" },
          { label: "Platform", value: "Android" },
          { label: "Status", value: "In Development" }
        ],
        tags: ["Godot Engine 4.6", "GDScript", "Android"],
        features: [
          "Gacha and summoning system.",
          "Item collection system.",
          "Item database.",
          "Portal Rush mini-game.",
          "Daily login rewards.",
          "Collection and progression mechanics."
        ],
        links: [
          { label: "View on itch.io ↗", href: "https://contz1004.itch.io/lifepull", primary: true, external: true }
        ]
      },
      "main-askar-online": {
        title: "MAIN ASKAR ONLINE",
        category: "Web Game Development",
        status: "Development Milestone Completed · v1.0.0",
        statusClass: "badge badge--emerald",
        image: "assets/images/project-main-askar-placeholder.svg",
        imageAlt: "Emerald and pixel-art arcade artwork placeholder for MAIN ASKAR ONLINE",
        containImage: false,
        description:
          "MAIN ASKAR ONLINE is an online multiplayer game inspired by traditional Malaysian childhood hand-sign games. It brings a familiar childhood experience into a digital environment through competitive online gameplay.",
        meta: [
          { label: "Developer", value: "Solo Developer — Starless Studio" },
          { label: "Version", value: "1.0.0" },
          { label: "Platform", value: "Web Browser, Android, Desktop" },
          { label: "Status", value: "Development milestone completed" }
        ],
        tags: ["HTML5", "CSS3", "JavaScript", "HTML5 Canvas", "Firebase Realtime Database"],
        features: [
          "Online 1v1 multiplayer gameplay.",
          "Multiplayer room system.",
          "Real-time match synchronisation.",
          "Pixel-art visual style.",
          "Responsive interface."
        ],
        links: [
          { label: "Play Online ↗", href: "https://contz104.github.io/Main-Askar-Web/", primary: true, external: true },
          { label: "View on GitHub ↗", href: "https://github.com/Contz104/Main-Askar-Web", primary: false, external: true }
        ]
      },
      "the-last-semester": {
        title: "The Last Semester",
        category: "Visual Novel / Game Development",
        status: "In Development",
        statusClass: "badge badge--sunset",
        image: "assets/images/project-last-semester-placeholder.svg",
        imageAlt: "Warm Malaysian campus sunset artwork placeholder for The Last Semester visual novel",
        containImage: false,
        description:
          "The Last Semester is a visual novel set in a fictional Malaysian university. It combines romantic comedy, university slice-of-life storytelling, drama and tragedy through four independent heroine routes. Player choices influence relationships, story progression and possible endings.",
        snapshot: {
          label: "Historical Development Snapshot (as of 17 December 2026)",
          value: "14 of 18 planned development phases completed (historical record, not a live tracker)."
        },
        meta: [
          { label: "Developer", value: "Solo Developer" },
          { label: "Engine", value: "Godot Engine 4 · GDScript" },
          { label: "Platform", value: "Windows PC, Android" },
          { label: "Status", value: "In Development" }
        ],
        tags: ["Godot Engine 4", "GDScript", "Windows PC", "Android"],
        features: [
          "Branching dialogue system.",
          "Choice-based storytelling.",
          "Affection and relationship mechanics.",
          "Four independent heroine routes.",
          "Multiple endings.",
          "Save and load system."
        ],
        links: [
          { label: "View on itch.io ↗", href: "https://contz1004.itch.io/the-last-semester", primary: true, external: true }
        ]
      }
    };

    const modalTitle = document.getElementById("project-modal-title");
    const modalCategory = document.getElementById("project-modal-category");
    const modalStatus = document.getElementById("project-modal-status");
    const modalArtwork = projectModal.querySelector(".project-modal__artwork");
    const modalImg = document.getElementById("project-modal-img");
    const modalDesc = document.getElementById("project-modal-desc");
    const modalSnapshot = document.getElementById("project-modal-snapshot");
    const modalMeta = document.getElementById("project-modal-meta");
    const modalTags = document.getElementById("project-modal-tags");
    const modalFeatures = document.getElementById("project-modal-features");
    const modalLinks = document.getElementById("project-modal-links");
    const modalClose = document.getElementById("project-modal-close");

    let lastModalTrigger = null;

    function openProjectModal(projectId, triggerEl) {
      const data = projectDetails[projectId];
      if (!data) return;

      lastModalTrigger = triggerEl || null;

      if (modalTitle) modalTitle.textContent = data.title;
      if (modalCategory) modalCategory.textContent = data.category;
      if (modalStatus) {
        modalStatus.textContent = data.status;
        modalStatus.className = data.statusClass;
      }
      if (modalImg) {
        modalImg.src = data.image;
        modalImg.alt = data.imageAlt;
      }
      if (modalArtwork) {
        modalArtwork.classList.toggle("project-modal__artwork--contain", Boolean(data.containImage));
      }
      if (modalDesc) modalDesc.textContent = data.description;

      if (modalSnapshot) {
        if (data.snapshot) {
          modalSnapshot.style.display = "flex";
          modalSnapshot.innerHTML = "";
          const snapLabel = document.createElement("span");
          snapLabel.className = "progress-snapshot__label";
          snapLabel.textContent = data.snapshot.label;
          const snapVal = document.createElement("span");
          snapVal.className = "progress-snapshot__value";
          snapVal.textContent = data.snapshot.value;
          modalSnapshot.appendChild(snapLabel);
          modalSnapshot.appendChild(snapVal);
        } else {
          modalSnapshot.style.display = "none";
          modalSnapshot.innerHTML = "";
        }
      }

      if (modalMeta) {
        modalMeta.innerHTML = "";
        data.meta.forEach(function (item) {
          const cell = document.createElement("div");
          const lbl = document.createElement("span");
          lbl.className = "project-meta__label";
          lbl.textContent = item.label;
          const val = document.createElement("span");
          val.className = "project-meta__value";
          val.textContent = item.value;
          cell.appendChild(lbl);
          cell.appendChild(val);
          modalMeta.appendChild(cell);
        });
      }

      if (modalTags) {
        modalTags.innerHTML = "";
        data.tags.forEach(function (tag) {
          const li = document.createElement("li");
          li.className = "tech-tag";
          li.textContent = tag;
          modalTags.appendChild(li);
        });
      }

      if (modalFeatures) {
        modalFeatures.innerHTML = "";
        data.features.forEach(function (feat) {
          const li = document.createElement("li");
          const marker = document.createElement("span");
          marker.className = "info-list__marker";
          marker.setAttribute("aria-hidden", "true");
          const text = document.createElement("span");
          text.textContent = feat;
          li.appendChild(marker);
          li.appendChild(text);
          modalFeatures.appendChild(li);
        });
      }

      if (modalLinks) {
        modalLinks.innerHTML = "";
        data.links.forEach(function (link) {
          const a = document.createElement("a");
          a.href = link.href;
          a.className = link.primary ? "btn btn--primary" : "btn btn--secondary";
          a.textContent = link.label;
          if (link.external) {
            a.target = "_blank";
            a.rel = "noopener noreferrer";
          }
          modalLinks.appendChild(a);
        });
        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "btn btn--ghost";
        closeBtn.textContent = "Close";
        closeBtn.addEventListener("click", closeProjectModal);
        modalLinks.appendChild(closeBtn);
      }

      projectModal.classList.add("is-open");
      projectModal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (modalClose) modalClose.focus();
    }

    function closeProjectModal() {
      projectModal.classList.remove("is-open");
      projectModal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastModalTrigger) {
        lastModalTrigger.focus();
        lastModalTrigger = null;
      }
    }

    document.querySelectorAll("[data-project-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const projectId = btn.getAttribute("data-project-modal");
        openProjectModal(projectId, btn);
      });
    });

    if (modalClose) {
      modalClose.addEventListener("click", closeProjectModal);
    }

    projectModal.addEventListener("click", function (event) {
      if (event.target === projectModal) {
        closeProjectModal();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && projectModal.classList.contains("is-open")) {
        closeProjectModal();
      }
    });
  }
})();
