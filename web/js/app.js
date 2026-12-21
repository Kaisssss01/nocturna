import {
    renderAccount
} from "./pages/account.js";

import {
    renderCloud,
    renderPublished
} from "./pages/cloud.js";
import {
    app,
    pageHeader,
    notify
} from "./core/ui.js";

import {
    applySettings,
    initializeParticles
} from "./settings/preferences.js";

import {
    openDatabase
} from "./storage/database.js";

import {
    renderMenu
} from "./pages/menu.js";

import {
    renderSettings
} from "./pages/settings.js";

import {
    renderCreate
} from "./pages/create.js";

import {
    renderLibrary
} from "./pages/library.js";

import {
    renderEditor
} from "./pages/editor.js";

import {
    renderReader
} from "./pages/reader.js";

let cleanup = null;
let rendering = false;
let pending = false;

function navigate(page, id = "") {
    const target = id
        ? `#${page}/${encodeURIComponent(id)}`
        : `#${page}`;

    if (location.hash === target) {
        renderRoute();
    } else {
        location.hash = target;
    }
}

function renderAbout() {
    app.innerHTML = `
        <section class="page">

            ${pageHeader("Об архиве")}

            <div class="preferences">

                <section class="panel">

                    <h2>Архив Личностей</h2>

                    <br>

                    <p>
                        Пространство для создания, написания
                        и хранения историй ваших личностей.
                    </p>

                    <br>

                    <p>Версия: 0.1.0</p>

                    <p>Режим: локальное хранилище</p>

                    <br>

                    <p class="muted">
                        На данном этапе все записи хранятся
                        только в браузере на этом устройстве.
                        Используйте экспорт JSON для резервного
                        копирования важных личностей.
                    </p>

                </section>

            </div>

        </section>
    `;
}

async function renderRoute() {
    if (rendering) {
        pending = true;
        return;
    }

    rendering = true;

    try {
        if (cleanup) {
            await cleanup();
            cleanup = null;
        }

        const [page, rawId] = location.hash
            .slice(1)
            .split("/");

        const id = rawId
            ? decodeURIComponent(rawId)
            : "";

        window.scrollTo(0, 0);

        switch (page) {
            case "account":
                await renderAccount();
            break;

            case "cloud":
                 await renderCloud(navigate);
            break;

            case "published":
                 await renderPublished(navigate, id);
             break;
            case "library":
                await renderLibrary(navigate);
                break;

            case "drafts":
                await renderLibrary(navigate, true);
                break;

            case "create":
                renderCreate(navigate);
                break;

            case "editor":
                cleanup = await renderEditor(navigate, id);
                break;

            case "reader":
                await renderReader(navigate, id);
                break;

            case "settings":
                renderSettings();
                break;

            case "about":
                renderAbout();
                break;

            default:
                await renderMenu();
        }
    } catch (error) {
        console.error(error);

        console.error("[Archive] Ошибка приложения");

console.error("Сообщение:", error.message);
console.error("Код:", error.code);
console.error("Описание:", error.details);
console.error("Подсказка:", error.hint);

notify(
    error.message ||
    "Неизвестная ошибка приложения",
    "error"
);
    } finally {
        rendering = false;

        if (pending) {
            pending = false;
            renderRoute();
        }
    }
}

app.addEventListener("click", event => {
    const button = event.target.closest("[data-go]");

    if (button && !button.disabled) {
        navigate(button.dataset.go);
    }
});

window.addEventListener("hashchange", renderRoute);

async function start() {
    if (
    location.hash.includes("access_token=") ||
    new URLSearchParams(location.search).has("code")
) {
    try {
        const { getSupabase } = await import(
            "./api/supabase.js"
        );

        const db = await getSupabase();

        await db.auth.getSession();

        history.replaceState(
            null,
            "",
            location.pathname + "#account"
        );
    } catch (error) {
        console.error(error);
    }
}if (
    location.hash.includes("access_token=") ||
    new URLSearchParams(location.search).has("code")
) {
    try {
        const { getSupabase } = await import(
            "./api/supabase.js"
        );

        const db = await getSupabase();

        await db.auth.getSession();

        history.replaceState(
            null,
            "",
            location.pathname + "#account"
        );
    } catch (error) {
        console.error(error);
    }
}
    applySettings();
    initializeParticles();

    try {
        await openDatabase();
        await renderRoute();

        console.log("Архив Личностей v0.1.0");
        console.log("Приложение запущено");
    } catch (error) {
        console.error(error);

        app.innerHTML = `
            <section class="page">

                <h1>Ошибка запуска</h1>

                <p>
                    Не удалось открыть локальное хранилище.
                    Проверьте разрешения браузера.
                </p>

            </section>
        `;
    }
}

start();
