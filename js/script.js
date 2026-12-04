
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
      return Array.from(document.querySelectorAll(".gallery-item:not(.is-hidden) .gallery-trigger"));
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
})();
