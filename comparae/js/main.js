(() => {
  const menuToggle = document.querySelector(".menu-toggle");
  const mainNav = document.querySelector("#main-nav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Abrir menu" : "Fechar menu");
      mainNav.classList.toggle("is-open", !isOpen);
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Abrir menu");
        mainNav.classList.remove("is-open");
      });
    });
  }

  const liquidArts = document.querySelectorAll("[data-liquid-reveal]");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if ("IntersectionObserver" in window) {
    const entrances = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("entered-view");
        entrances.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    document.querySelectorAll(".section-heading h2, .product-photo-art, .snack-photo-link")
      .forEach(element => entrances.observe(element));
  }

  const heroArt = document.querySelector(".hero-art");
  if (heroArt && finePointer.matches && !reducedMotion.matches) {
    heroArt.addEventListener("pointermove", (event) => {
      const bounds = heroArt.getBoundingClientRect();
      const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
      const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
      heroArt.style.setProperty("--hero-rotate-y", `${offsetX * 3.5}deg`);
      heroArt.style.setProperty("--hero-rotate-x", `${offsetY * -2.5}deg`);
    });

    heroArt.addEventListener("pointerleave", () => {
      heroArt.style.setProperty("--hero-rotate-x", "0deg");
      heroArt.style.setProperty("--hero-rotate-y", "0deg");
    });
  }

  if (finePointer.matches && !reducedMotion.matches) {
    document.querySelectorAll(".product-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const bounds = card.getBoundingClientRect();
        const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
        const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
        card.style.setProperty("--card-rotate-y", `${offsetX * 4.5}deg`);
        card.style.setProperty("--card-rotate-x", `${offsetY * -3.5}deg`);
        card.style.setProperty("--card-light-x", `${event.clientX - bounds.left}px`);
        card.style.setProperty("--card-light-y", `${event.clientY - bounds.top}px`);
        card.classList.add("is-tilting");
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--card-rotate-x", "0deg");
        card.style.setProperty("--card-rotate-y", "0deg");
        card.classList.remove("is-tilting");
      });
    });
  }

  if (reducedMotion.matches) return;

  liquidArts.forEach((liquidArt) => {
    let revealLayer = liquidArt.querySelector(":scope > .liquid-reveal-layer");
    if (!revealLayer) {
      const sourceImage = liquidArt.querySelector(":scope > img");
      if (!sourceImage) return;

      revealLayer = document.createElement("span");
      revealLayer.className = "liquid-reveal-layer";
      revealLayer.setAttribute("aria-hidden", "true");

      const revealImage = sourceImage.cloneNode(false);
      revealImage.className = "liquid-reveal-photo";
      revealImage.alt = "";
      revealImage.removeAttribute("srcset");
      revealImage.removeAttribute("sizes");
      revealImage.loading = sourceImage.loading;
      revealImage.decoding = "async";
      revealImage.src = sourceImage.currentSrc || sourceImage.src;
      const imageStyle = window.getComputedStyle(sourceImage);
      revealImage.style.objectFit = imageStyle.objectFit;
      revealImage.style.objectPosition = imageStyle.objectPosition;
      revealImage.style.padding = imageStyle.padding;
      revealLayer.append(revealImage);

      const lens = document.createElement("span");
      lens.className = "liquid-lens";
      revealLayer.append(lens);
      liquidArt.append(revealLayer);
    }

    let frame = 0;
    let latestEvent = null;
    let touchTimer = 0;

    const moveLens = (event) => {
      const bounds = liquidArt.getBoundingClientRect();
      liquidArt.style.setProperty("--cursor-x", `${event.clientX - bounds.left}px`);
      liquidArt.style.setProperty("--cursor-y", `${event.clientY - bounds.top}px`);
    };

    if (finePointer.matches) {
      liquidArt.addEventListener("pointermove", (event) => {
        latestEvent = event;
        liquidArt.classList.add("is-revealing");
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          if (latestEvent) moveLens(latestEvent);
          frame = 0;
        });
      });

      liquidArt.addEventListener("pointerleave", () => {
        liquidArt.classList.remove("is-revealing");
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
      });
    } else {
      liquidArt.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "touch") return;
        moveLens(event);
        liquidArt.classList.add("is-revealing");
        window.clearTimeout(touchTimer);
        touchTimer = window.setTimeout(() => liquidArt.classList.remove("is-revealing"), 900);
      });
    }
  });
})();
