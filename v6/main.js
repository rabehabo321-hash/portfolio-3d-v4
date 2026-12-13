const roleElement = document.querySelector(".home-content .text");

if (roleElement && typeof Typed === "function") {
    new Typed(roleElement, {
        strings: ["Frontend Developer", "Web Developer", "Full Stack Developer"],
        typeSpeed: 100,
        backSpeed: 100,
        backDelay: 1000,
        loop: true
    });
} else if (roleElement) {
    roleElement.textContent = "Frontend Developer";
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const revealTargets = document.querySelectorAll(
    ".about-img, .about-text, .services .sub-title, .services-list > div, body > .sub-title, .container1, .main-text h2, .portfolio-content .row, .contact-text, .contact-form"
);

if (!prefersReducedMotion.matches && "IntersectionObserver" in window) {
    const skillsSection = document.querySelector("#skills");

    revealTargets.forEach(element => {
        element.classList.add("reveal-on-scroll");

        const siblings = element.parentElement
            ? [...element.parentElement.children].filter(sibling => sibling.matches(".reveal-on-scroll"))
            : [];
        element.style.setProperty("--reveal-delay", `${Math.min(siblings.indexOf(element), 3) * 90}ms`);
    });

    document.body.classList.add("reveal-ready");

    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                if (entry.target.matches("#skills")) {
                    entry.target.classList.add("skills-visible");
                }
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.12,
        rootMargin: "0px 0px -36px 0px"
    });

    revealTargets.forEach(element => revealObserver.observe(element));

    if (skillsSection) {
        revealObserver.observe(skillsSection);
    }
}

const navigationLinks = [...document.querySelectorAll(".navbar a[href^='#']")];
const navigationSections = navigationLinks
    .map(link => document.querySelector(link.getAttribute("href")))
    .filter(section => section instanceof HTMLElement);

if ("IntersectionObserver" in window && navigationSections.length) {
    const navigationObserver = new IntersectionObserver(entries => {
        const activeEntry = entries
            .filter(entry => entry.isIntersecting)
            .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)[0];

        if (!activeEntry) {
            return;
        }

        navigationLinks.forEach(link => {
            const isActive = link.hash === `#${activeEntry.target.id}`;
            link.classList.toggle("active", isActive);

            if (isActive) {
                link.setAttribute("aria-current", "location");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    }, {
        rootMargin: "-20% 0px -60% 0px"
    });

    navigationSections.forEach(section => navigationObserver.observe(section));
}

const homeSection = document.querySelector(".home");
const canUseParallax = window.matchMedia("(pointer: fine)").matches && !prefersReducedMotion.matches;

if (homeSection && canUseParallax) {
    let pointerFrame = 0;

    homeSection.addEventListener("pointermove", event => {
        if (pointerFrame) {
            return;
        }

        pointerFrame = window.requestAnimationFrame(() => {
            const bounds = homeSection.getBoundingClientRect();
            const x = ((event.clientX - bounds.left) / bounds.width) * 100;
            const y = ((event.clientY - bounds.top) / bounds.height) * 100;

            homeSection.style.setProperty("--glow-x", `${x.toFixed(1)}%`);
            homeSection.style.setProperty("--glow-y", `${y.toFixed(1)}%`);
            pointerFrame = 0;
        });
    }, { passive: true });

    homeSection.addEventListener("pointerleave", () => {
        homeSection.style.removeProperty("--glow-x");
        homeSection.style.removeProperty("--glow-y");
    });
}
