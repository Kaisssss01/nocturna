const defaults = {
    theme: "library",
    layout: "auto",
    font: "Georgia",
    fontSize: 20,
    spacing: 32,
    particles: true,
    animations: true
};

export const themes = [
    {
        id: "library",
        name: "Готическая библиотека",
        description: "Старинное золото и тёплый свет"
    },
    {
        id: "cathedral",
        name: "Тёмный собор",
        description: "Серебро, туман и лунный свет"
    },
    {
        id: "book",
        name: "Древняя книга",
        description: "Пергамент и чернила"
    },
    {
        id: "minimal",
        name: "Мрачный минимализм",
        description: "Тишина и темнота"
    }
];

export const fonts = {
    Georgia: 'Georgia, "Times New Roman", serif',
    Times: '"Times New Roman", serif',
    Serif: 'serif',
    Sans: 'system-ui, sans-serif',
    Mono: 'monospace'
};

function loadSettings() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("archive-settings") || "{}"
        );

        return {
            ...defaults,
            ...saved
        };
    } catch {
        return { ...defaults };
    }
}

export const settings = loadSettings();

export function applySettings() {
    const root = document.documentElement;

    const isMobile =
        settings.layout === "mobile" ||
        (
            settings.layout === "auto" &&
            window.innerWidth <= 900
        );

    root.dataset.theme = settings.theme;
    root.dataset.layout = settings.layout;

    root.dataset.device = isMobile
        ? "mobile"
        : "desktop";

    root.dataset.animations = String(settings.animations);
    root.dataset.particles = String(settings.particles);

    root.style.setProperty(
        "--font-size",
        `${settings.fontSize}px`
    );

    root.style.setProperty(
        "--spacing",
        `${settings.spacing}px`
    );

    root.style.setProperty(
        "--font-body",
        fonts[settings.font] || fonts.Georgia
    );

    root.style.setProperty(
        "--font-title",
        fonts[settings.font] || fonts.Georgia
    );

    const themeColor = getComputedStyle(root)
        .getPropertyValue("--bg")
        .trim();

    document
        .querySelector('meta[name="theme-color"]')
        .setAttribute("content", themeColor);
}

export function saveSettings() {
    localStorage.setItem(
        "archive-settings",
        JSON.stringify(settings)
    );

    applySettings();
}

export function resetSettings() {
    Object.assign(settings, defaults);
    saveSettings();
}

export function initializeParticles() {
    const container = document.getElementById("particles");

    container.replaceChildren();

    const count = window.innerWidth < 768 ? 20 : 50;

    for (let i = 0; i < count; i++) {
        const particle = document.createElement("div");

        particle.className = "particle";

        particle.style.setProperty(
            "--x",
            `${Math.random() * 100}%`
        );

        particle.style.setProperty(
            "--size",
            `${Math.random() * 2.5 + 1}px`
        );

        particle.style.setProperty(
            "--duration",
            `${Math.random() * 22 + 14}s`
        );

        particle.style.setProperty(
            "--delay",
            `${-Math.random() * 35}s`
        );

        particle.style.setProperty(
            "--drift",
            `${Math.random() * 160 - 80}px`
        );

        container.append(particle);
    }
}

window.addEventListener("resize", applySettings);
