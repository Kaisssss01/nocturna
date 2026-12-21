import {
    app,
    pageHeader,
    notify
} from "../core/ui.js";

import {
    settings,
    themes,
    fonts,
    saveSettings,
    resetSettings
} from "../settings/preferences.js";

export function renderSettings() {
    app.innerHTML = `
        <section class="page">

            ${pageHeader("Настройки")}

            <div class="preferences">

                <section class="settings-section">

                    <h2>Оформление</h2>

                    <div class="theme-grid">

                        ${themes.map(theme => `
                            <button
                                class="theme-card ${theme.id}
                                ${settings.theme === theme.id
                                    ? "active"
                                    : ""}"
                                data-theme-choice="${theme.id}"
                            >
                                <strong>${theme.name}</strong>
                                <small>${theme.description}</small>
                            </button>
                        `).join("")}

                    </div>

                </section>

                <section class="settings-section">

                    <h2>Режим интерфейса</h2>

                    <div class="layout-buttons">

                        ${[
                            ["auto", "Автоматически"],
                            ["desktop", "Компьютер"],
                            ["mobile", "Телефон"]
                        ].map(([id, label]) => `
                            <button
                                class="button
                                ${settings.layout === id
                                    ? "active"
                                    : ""}"
                                data-layout-choice="${id}"
                            >
                                ${label}
                            </button>
                        `).join("")}

                    </div>

                </section>

                <section class="settings-section">

                    <h2>Типографика и расстояния</h2>

                    <div class="setting-row">
                        <label for="font">
                            Шрифт интерфейса
                        </label>

                        <select id="font">
                            ${Object.keys(fonts).map(font => `
                                <option
                                    value="${font}"
                                    ${settings.font === font
                                        ? "selected"
                                        : ""}
                                >
                                    ${font}
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div class="setting-row">
                        <label for="font-size">
                            Размер текста:
                            <span id="font-size-value">
                                ${settings.fontSize}
                            </span> px
                        </label>

                        <input
                            id="font-size"
                            type="range"
                            min="14"
                            max="30"
                            value="${settings.fontSize}"
                        >
                    </div>

                    <div class="setting-row">
                        <label for="spacing">
                            Расстояние:
                            <span id="spacing-value">
                                ${settings.spacing}
                            </span> px
                        </label>

                        <input
                            id="spacing"
                            type="range"
                            min="12"
                            max="64"
                            value="${settings.spacing}"
                        >
                    </div>

                </section>

                <section class="settings-section">

                    <h2>Визуальные эффекты</h2>

                    <label class="setting-check">
                        <input
                            id="particles-toggle"
                            type="checkbox"
                            ${settings.particles ? "checked" : ""}
                        >
                        Частицы
                    </label>

                    <label class="setting-check">
                        <input
                            id="animations-toggle"
                            type="checkbox"
                            ${settings.animations ? "checked" : ""}
                        >
                        Анимации
                    </label>

                </section>

                <div class="button-row">

                    <button
                        class="button"
                        id="reset-settings"
                    >
                        Сбросить настройки
                    </button>

                    <button
                        class="button primary"
                        data-go="menu"
                    >
                        Вернуться в меню
                    </button>

                </div>

            </div>

        </section>
    `;

    app.querySelectorAll("[data-theme-choice]")
        .forEach(button => {
            button.onclick = () => {
                settings.theme = button.dataset.themeChoice;

                saveSettings();

                app.querySelectorAll("[data-theme-choice]")
                    .forEach(item => {
                        item.classList.toggle(
                            "active",
                            item === button
                        );
                    });

                notify("Оформление изменено");
            };
        });

    app.querySelectorAll("[data-layout-choice]")
        .forEach(button => {
            button.onclick = () => {
                settings.layout = button.dataset.layoutChoice;

                saveSettings();

                app.querySelectorAll("[data-layout-choice]")
                    .forEach(item => {
                        item.classList.toggle(
                            "active",
                            item === button
                        );
                    });
            };
        });

    document.getElementById("font").onchange = event => {
        settings.font = event.target.value;
        saveSettings();
    };

    document.getElementById("font-size").oninput = event => {
        settings.fontSize = Number(event.target.value);

        document.getElementById("font-size-value")
            .textContent = settings.fontSize;

        saveSettings();
    };

    document.getElementById("spacing").oninput = event => {
        settings.spacing = Number(event.target.value);

        document.getElementById("spacing-value")
            .textContent = settings.spacing;

        saveSettings();
    };

    document.getElementById("particles-toggle").onchange = event => {
        settings.particles = event.target.checked;
        saveSettings();
    };

    document.getElementById("animations-toggle").onchange = event => {
        settings.animations = event.target.checked;
        saveSettings();
    };

    document.getElementById("reset-settings").onclick = () => {
        resetSettings();
        renderSettings();
        notify("Настройки сброшены");
    };
}
