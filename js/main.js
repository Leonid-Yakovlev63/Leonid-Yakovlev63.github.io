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
    { name: "nvim", description: "My LazyVim dotfiles", language: "Lua", stars: 0 },
    { name: "fallout-gb", description: "Игра для Game Boy", language: "C", stars: 0 },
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
            .slice(0, 6)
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

function initScrollSpy() {
    const sections = document.querySelectorAll("section[id]");
    const navLinks = document.querySelectorAll(".nav-links a");

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                navLinks.forEach((link) => {
                    link.classList.toggle(
                        "active",
                        link.getAttribute("href") === `#${entry.target.id}`
                    );
                });
            });
        },
        { rootMargin: "-40% 0px -50% 0px" }
    );

    sections.forEach((s) => observer.observe(s));
}

document.addEventListener("DOMContentLoaded", () => {
    initTyping();
    initMobileMenu();
    initScrollSpy();
    loadGitHubStats();
    loadProjects();
});
