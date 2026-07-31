const GITHUB_USER = "Leonid-Yakovlev63";

const LANG_COLORS = {
    Python: "#3572A5",
    Go: "#00ADD8",
    C: "#555555",
    Assembly: "#6E4C13",
    Lua: "#000080",
    JavaScript: "#f1e05a",
    TypeScript: "#3178c6",
    Shell: "#89e051",
    Dockerfile: "#384d54",
    HTML: "#e34c26",
    CSS: "#563d7c",
    Rust: "#dea584",
    Smarty: "#ffcf00",
};

const ROLES = [
    "Backend разработчик",
    "DevOps-инженер"
];

const featuredProjects = [
    { name: "nginx-load-balancing", description: "Basic Nginx load balancing", language: "Python", stars: 0 },
    { name: "password-generator", description: "Простой генератор паролей", language: "Go", stars: 0 },
    { name: "devops", description: "Тестовое задание на позицию DevOps Engineer", language: "Smarty", stars: 0 },
    { name: "frontier-os", description: "ОС низкого уровня", language: "Assembly", stars: 0 },
];

const SKIP_REPOS = new Set([
    "Leonid-Yakovlev63.github.io",
    "Leonid-Yakovlev63",
    "Hello-World-",
]);

function langDot(language) {
    const color = LANG_COLORS[language] || "#8b9cb3";
    return `<span class="lang-dot" style="background:${color}"></span>`;
}

function renderProjects(projects) {
    const grid = document.getElementById("projects-grid");
    if (!grid) return;

    grid.innerHTML = projects
        .map(
            (p) => `
        <article class="project-card">
            <div class="project-header">
                <a href="https://github.com/${GITHUB_USER}/${p.name}" class="project-name" target="_blank" rel="noopener">${p.name}</a>
                ${p.language ? `<span class="project-lang">${langDot(p.language)}${p.language}</span>` : ""}
            </div>
            <p class="project-desc">${escapeHtml(p.description || "Open source project")}</p>
            <div class="project-meta">
                <span>★ ${p.stars ?? 0}</span>
            </div>
        </article>
    `
        )
        .join("");
}

function escapeHtml(text) {
    const el = document.createElement("span");
    el.textContent = text;
    return el.innerHTML;
}

async function loadGitHubStats() {
    try {
        const res = await fetch(`https://api.github.com/users/${GITHUB_USER}`);
        if (!res.ok) return;
        const user = await res.json();

        setText("stat-repos", user.public_repos);
        setText("stat-followers", user.followers);

        const year = new Date(user.created_at).getFullYear();
        setText("stat-since", `с ${year}`);
    } catch {
        /* static fallbacks */
    }
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

async function loadProjects() {
    try {
        const res = await fetch(
            `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=30`
        );
        if (!res.ok) {
            renderProjects(featuredProjects);
            return;
        }

        const repos = await res.json();
        const projects = repos
            .filter((r) => !SKIP_REPOS.has(r.name) && !r.fork)
            .slice(0, 4)
            .map((r) => ({
                name: r.name,
                description: r.description,
                language: r.language,
                stars: r.stargazers_count,
            }));

        renderProjects(projects.length ? projects : featuredProjects);
    } catch {
        renderProjects(featuredProjects);
    }
}

function initTyping() {
    const el = document.getElementById("typing-text");
    if (!el) return;

    let roleIdx = 0;
    let charIdx = 0;
    let deleting = false;

    function tick() {
        const current = ROLES[roleIdx];

        if (!deleting) {
            el.textContent = current.slice(0, charIdx + 1);
            charIdx++;
            if (charIdx === current.length) {
                deleting = true;
                setTimeout(tick, 1800);
                return;
            }
            setTimeout(tick, 80);
        } else {
            el.textContent = current.slice(0, charIdx - 1);
            charIdx--;
            if (charIdx === 0) {
                deleting = false;
                roleIdx = (roleIdx + 1) % ROLES.length;
                setTimeout(tick, 400);
                return;
            }
            setTimeout(tick, 40);
        }
    }

    tick();
}

function initMobileMenu() {
    const toggle = document.querySelector(".menu-toggle");
    const links = document.querySelector(".nav-links");
    if (!toggle || !links) return;

    toggle.addEventListener("click", () => {
        const open = links.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
    });

    links.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
            links.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
        });
    });
}

function initSectionNav() {
    const SECTION_IDS = ["hero", "about", "stack", "projects", "contact"];
    const SECTION_LABELS = {
        hero: "Главная",
        about: "Обо мне",
        stack: "Стек",
        projects: "Проекты",
        contact: "Контакты",
    };
    const DURATION = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500;

    const track = document.querySelector(".slides-track");
    const indicator = document.getElementById("section-indicator");
    const viewport = document.querySelector(".slides-viewport");
    if (!track || !indicator || !viewport) return;

    let currentIndex = 0;
    let isAnimating = false;
    let touchStartY = 0;

    indicator.innerHTML = "";
    const dots = SECTION_IDS.map((id, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("aria-label", SECTION_LABELS[id]);
        btn.setAttribute("aria-current", i === 0 ? "true" : "false");
        btn.addEventListener("click", () => goTo(i));
        indicator.appendChild(btn);
        return btn;
    });

    function updateNavActive() {
        const currentId = SECTION_IDS[currentIndex];
        document.querySelectorAll(".nav-links a").forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
        });
        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === currentIndex);
            dot.setAttribute("aria-current", i === currentIndex ? "true" : "false");
        });
        if (currentId) {
            history.replaceState(null, "", `#${currentId}`);
        }
    }

    function viewportHeight() {
        return viewport.clientHeight || window.innerHeight;
    }

    function updatePosition() {
        track.style.transition = DURATION ? `transform ${DURATION}ms cubic-bezier(0.4, 0, 0.2, 1)` : "none";
        track.style.transform = `translateY(-${currentIndex * viewportHeight()}px)`;
        updateNavActive();
    }

    function goTo(index) {
        if (isAnimating || index === currentIndex || index < 0 || index >= SECTION_IDS.length) {
            return;
        }

        isAnimating = true;
        currentIndex = index;
        updatePosition();

        if (DURATION) {
            setTimeout(() => {
                isAnimating = false;
            }, DURATION);
        } else {
            isAnimating = false;
        }
    }

    function goNext() {
        goTo(currentIndex + 1);
    }

    function goPrev() {
        goTo(currentIndex - 1);
    }

    function isInteractiveTarget(target) {
        return target.closest("a, button, input, textarea, select, [contenteditable]");
    }

    window.addEventListener(
        "wheel",
        (e) => {
            e.preventDefault();
            if (isAnimating) return;
            if (e.deltaY > 0) goNext();
            else if (e.deltaY < 0) goPrev();
        },
        { passive: false }
    );

    window.addEventListener("keydown", (e) => {
        if (isAnimating) return;

        switch (e.key) {
            case "ArrowDown":
            case "PageDown":
                e.preventDefault();
                goNext();
                break;
            case "ArrowUp":
            case "PageUp":
                e.preventDefault();
                goPrev();
                break;
            case " ":
                if (isInteractiveTarget(e.target)) return;
                e.preventDefault();
                goNext();
                break;
        }
    });

    window.addEventListener(
        "touchstart",
        (e) => {
            touchStartY = e.touches[0].clientY;
        },
        { passive: true }
    );

    window.addEventListener(
        "touchend",
        (e) => {
            if (isAnimating) return;
            const deltaY = touchStartY - e.changedTouches[0].clientY;
            if (Math.abs(deltaY) < 50) return;
            if (deltaY > 0) goNext();
            else goPrev();
        },
        { passive: true }
    );

    document.querySelectorAll('a[href^="#"]').forEach((a) => {
        a.addEventListener("click", (e) => {
            const id = a.getAttribute("href").slice(1);
            const idx = SECTION_IDS.indexOf(id);
            if (idx >= 0) {
                e.preventDefault();
                goTo(idx);
            }
        });
    });

    document.querySelector(".logo")?.addEventListener("click", (e) => {
        e.preventDefault();
        goTo(0);
    });

    const hashIdx = SECTION_IDS.indexOf(location.hash.slice(1));
    if (hashIdx >= 0) currentIndex = hashIdx;
    updatePosition();

    function syncPosition() {
        track.style.transition = "none";
        track.style.transform = `translateY(-${currentIndex * viewportHeight()}px)`;
    }

    window.addEventListener("resize", syncPosition);
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", syncPosition);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initTyping();
    initSectionNav();
    initMobileMenu();
    loadGitHubStats();
    loadProjects();
});
