import {
    publishPersonality
} from "../api/personalities.js";
import {
    app,
    notify,
    portraitHTML,
    exportJSON,
    escapeHTML as esc
} from "../core/ui.js";

import {
    getPerson,
    savePerson,
    createId
} from "../storage/database.js";

const types = {
    text: "Описание",
    number: "Число",
    progress: "Шкала",
    combined: "Шкала и описание",
    rank: "Ранг"
};

function fieldHTML(section) {
    const text = `
        <textarea
            data-property="value"
            placeholder="Начните написание..."
        >${esc(section.value)}</textarea>
    `;

    const number = `
        <input
            type="number"
            data-property="number"
            value="${Number(section.number)}"
        >
    `;

    const maximum = Math.max(
        1,
        Number(section.maximum) || 100
    );

    const progress = `
        <div class="field-numbers">

            <label>
                Текущее
                ${number}
            </label>

            <label>
                Максимальное

                <input
                    type="number"
                    min="1"
                    data-property="maximum"
                    value="${maximum}"
                >
            </label>

        </div>

        <progress
            class="field-progress"
            max="${maximum}"
            value="${Number(section.number)}"
        ></progress>
    `;

    switch (section.type) {
        case "number":
            return number;

        case "progress":
            return progress;

        case "combined":
            return progress + text;

        case "rank":
            return `
                <input
                    data-property="value"
                    value="${esc(section.value)}"
                    placeholder="Например: S+"
                >
            `;

        default:
            return text;
    }
}

export async function renderEditor(navigate, id) {
    const person = await getPerson(id);

    if (!person) {
        navigate("library");
        return;
    }

    app.innerHTML = `
        <section class="page">

            <div class="page-header">

                <button
                    class="back-button"
                    data-go="menu"
                >
                    ← Главное меню
                </button>

                <span class="writer-status" id="writer-status">
                    Сохранено
                </span>

                <div class="button-row">

                    <button id="preview-person">
                        Просмотр
                    </button>

                    <button id="export-person">
                        Экспорт JSON
                    </button>

                </div>

            </div>

            <div class="writer-layout">

                <article class="writer-document">

                    <input
                        id="document-name"
                        class="document-name"
                        maxlength="150"
                        value="${esc(person.name)}"
                        placeholder="Имя личности"
                    >

                    <p class="muted">
                        Автор: ${esc(person.author)}
                    </p>

                    <div id="writer-sections"></div>

                    <button
                        class="button"
                        id="add-section"
                    >
                        + Добавить раздел
                    </button>

                    <div class="writer-tools">

                        <p id="writer-statistics" class="muted"></p>

                        <div class="button-row">

                            <button
                                class="button"
                                id="save-draft"
                            >
                                Сохранить черновик
                            </button>

                           <button
                               class="button"
                                 id="create-revision"
                                >
                                     Локальная версия
                                </button>

                                <button
                                 class="button primary"
                                id="publish-person"
                            >
                                 ${person.cloudId
                             ? "Опубликовать изменения"
                            : "Опубликовать личность"}
                        </button>

                        </div>

                    </div>

                </article>

                <aside class="writer-sidebar">

                    <div
                        class="person-portrait"
                        id="editor-portrait"
                    >
                        ${portraitHTML(person)}
                    </div>

                    <input
                        type="file"
                        id="upload-portrait"
                        accept="image/png,image/jpeg,image/webp"
                    >

                    <div class="document-content">

                        <h3>Содержание</h3>

                        <div id="document-navigation"></div>

                    </div>

                </aside>

            </div>

        </section>
    `;

    const container = document.getElementById("writer-sections");
    const status = document.getElementById("writer-status");

    let saveTimer = null;
    let saveQueue = Promise.resolve();
    let editVersion = 0;

    function statistics() {
        const content = person.sections
            .map(section => section.value || "")
            .join(" ")
            .trim();

        const words = content
            ? content.split(/\s+/u).length
            : 0;

        document.getElementById("writer-statistics")
            .textContent =
                `${content.length} символов · ` +
                `${words} слов · ` +
                `${person.sections.length} разделов`;
    }

    function persist() {
        clearTimeout(saveTimer);

        person.updatedAt = new Date().toISOString();

        const version = editVersion;
        const snapshot = structuredClone(person);

        saveQueue = saveQueue
            .catch(() => {})
            .then(() => savePerson(snapshot))
            .then(() => {
                if (version === editVersion) {
                    status.textContent = "Сохранено";
                }
            })
            .catch(error => {
                status.textContent = "Ошибка сохранения";
                notify("Не удалось сохранить данные", "error");
                console.error(error);
                throw error;
            });

        return saveQueue;
    }

    function changed() {
        editVersion++;

        person.status = "draft";

        status.textContent = "Сохранение…";

        statistics();

        clearTimeout(saveTimer);

        saveTimer = setTimeout(() => {
            persist().catch(() => {});
        }, 500);
    }

    function drawSections() {
        container.innerHTML = person.sections
            .map(section => `
                <section
                    class="writer-section"
                    data-section="${section.id}"
                    id="section-${section.id}"
                >

                    <div class="writer-section-header">

                        <h2>${esc(section.title)}</h2>

                        <select class="field-type">

                            ${Object.entries(types)
                                .map(([value, label]) => `
                                    <option
                                        value="${value}"
                                        ${section.type === value
                                            ? "selected"
                                            : ""}
                                    >
                                        ${label}
                                    </option>
                                `).join("")}

                        </select>

                        <button
                            class="remove-section"
                            title="Удалить раздел"
                        >
                            ×
                        </button>

                    </div>

                    <div class="field-container">
                        ${fieldHTML(section)}
                    </div>

                </section>
            `).join("");

        document.getElementById("document-navigation")
            .innerHTML = person.sections.map(section => `
                <button data-scroll="${section.id}">
                    ${esc(section.title)}
                </button>
            `).join("");

        app.querySelectorAll("[data-scroll]")
            .forEach(button => {
                button.onclick = () => {
                    document.getElementById(
                        `section-${button.dataset.scroll}`
                    ).scrollIntoView({
                        block: "start"
                    });
                };
            });

        container.querySelectorAll("[data-section]")
            .forEach(element => {
                const section = person.sections.find(
                    item => item.id === element.dataset.section
                );

                element.querySelector(".field-type")
                    .onchange = event => {
                        section.type = event.target.value;

                        element.querySelector(".field-container")
                            .innerHTML = fieldHTML(section);

                        changed();
                    };

                element.querySelector(".remove-section")
                    .onclick = () => {
                        if (!confirm("Удалить этот раздел?")) {
                            return;
                        }

                        person.sections = person.sections.filter(
                            item => item.id !== section.id
                        );

                        drawSections();
                        changed();
                    };

                element.oninput = event => {
                    const key = event.target.dataset.property;

                    if (!key) {
                        return;
                    }

                    section[key] = key === "value"
                        ? event.target.value
                        : Number(event.target.value);

                    const progress = element.querySelector("progress");

                    if (progress) {
                        progress.max = Math.max(
                            1,
                            section.maximum || 1
                        );

                        progress.value = section.number;
                    }

                    changed();
                };
            });

        statistics();
    }

    document.getElementById("document-name").oninput =
        event => {
            person.name = event.target.value;
            changed();
        };

    document.getElementById("add-section").onclick = () => {
        const name = prompt("Название нового раздела:");

        if (!name?.trim()) {
            return;
        }

        person.sections.push({
            id: createId(),
            title: name.trim(),
            type: "text",
            value: "",
            number: 0,
            maximum: 100
        });

        drawSections();
        changed();
    };

    document.getElementById("upload-portrait").onchange =
        event => {
            const file = event.target.files[0];

            if (!file) {
                return;
            }

            if (
                !["image/png", "image/jpeg", "image/webp"]
                    .includes(file.type)
            ) {
                notify("Неподдерживаемое изображение", "error");
                return;
            }

            if (file.size > 4 * 1024 * 1024) {
                notify("Максимальный размер — 4 МБ", "error");
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {
                if (!container.isConnected) {
                    return;
                }

                person.portrait = reader.result;

                document.getElementById("editor-portrait")
                    .innerHTML = portraitHTML(person);

                changed();
            };

            reader.readAsDataURL(file);
        };

    document.getElementById("save-draft").onclick = async () => {
        person.status = "draft";

        await persist();

        notify("Черновик сохранён");
    };

    document.getElementById("create-revision").onclick =
        async () => {
            const message = prompt("Описание изменений:");

            if (!message?.trim()) {
                return;
            }

            if (!person.name.trim()) {
                notify("Введите имя личности", "error");
                return;
            }

            person.revisions.push({
                id: createId(),
                version: person.revisions.length + 1,
                message: message.trim(),
                author: person.author,
                createdAt: new Date().toISOString(),

                snapshot: {
                    name: person.name,
                    sections: structuredClone(person.sections)
                }
            });

            person.status = "saved";

            await persist();

            notify("Локальный коммит создан");
        };

    document.getElementById("export-person").onclick = () => {
        exportJSON(person);
    };

        // ==========================================
    // ПРЕДПРОСМОТР ЛИЧНОСТИ
    // ==========================================

    document.getElementById("preview-person").onclick = () => {
        navigate("reader", person.id);
    };


    // ==========================================
    // ОТОБРАЖЕНИЕ РАЗДЕЛОВ
    // ==========================================

    drawSections();


    // ==========================================
    // НАСТРОЙКА КНОПКИ ПУБЛИКАЦИИ
    // ==========================================

    const publishButton =
        document.getElementById("publish-person");

    let isPublishing = false;

    if (!publishButton) {
        throw new Error(
            "Кнопка публикации не найдена в редакторе"
        );
    }

    publishButton.disabled = false;

    publishButton.type = "button";


    // ==========================================
    // СТАТУС ПУБЛИКАЦИИ
    // ==========================================

    const publicationStatus = document.createElement("p");

    publicationStatus.className = "publication-status";

    publicationStatus.setAttribute("role", "status");

    publicationStatus.setAttribute("aria-live", "polite");

    publishButton.parentElement.after(publicationStatus);


    function setPublicationStatus(message, type = "") {
        publicationStatus.textContent = message;

        publicationStatus.className =
            `publication-status ${type}`;
    }


    function updatePublishButton() {
        if (isPublishing) {
            publishButton.disabled = true;
            publishButton.textContent = "Публикация…";

            return;
        }

        publishButton.disabled = false;

        publishButton.textContent = person.cloudId
            ? "Опубликовать изменения"
            : "Опубликовать личность";
    }


    if (person.cloudId) {
        setPublicationStatus(
            `Опубликованная версия: №${person.cloudVersion || 1}`,
            "success"
        );
    } else {
        setPublicationStatus(
            "Личность пока хранится только на этом устройстве.",
            "local"
        );
    }

    updatePublishButton();


    // ==========================================
    // ПУБЛИКАЦИЯ ЛИЧНОСТИ В SUPABASE
    // ==========================================

    publishButton.onclick = async () => {
        console.log(
            "[Archive] Нажата кнопка публикации"
        );

        if (isPublishing) {
            return;
        }

        if (!person.name || !person.name.trim()) {
            notify(
                "Введите имя личности",
                "error"
            );

            setPublicationStatus(
                "Необходимо указать имя личности.",
                "error"
            );

            return;
        }

        if (!navigator.onLine) {
            notify(
                "Нет подключения к интернету",
                "error"
            );

            setPublicationStatus(
                "Публикация недоступна без интернета.",
                "error"
            );

            return;
        }


        // ======================================
        // ОПИСАНИЕ КОММИТА
        // ======================================

        const message = prompt(
            "Введите описание изменений:",
            person.cloudId
                ? "Обновление личности"
                : "Первая публикация личности"
        );

        if (message === null) {
            return;
        }

        if (!message.trim()) {
            notify(
                "Введите описание изменений",
                "error"
            );

            return;
        }

        if (message.trim().length > 500) {
            notify(
                "Максимальная длина описания — 500 символов",
                "error"
            );

            return;
        }


        // ======================================
        // ПОДТВЕРЖДЕНИЕ
        // ======================================

        const approved = confirm(
            `Опубликовать личность «${person.name}»?\n\n` +

            "После публикации другие пользователи " +
            "смогут прочитать её анкету и историю изменений.\n\n" +

            "Не публикуйте конфиденциальные данные.\n\n" +

            "Портрет пока останется локальным."
        );

        if (!approved) {
            return;
        }


        // ======================================
        // НАЧАЛО ПУБЛИКАЦИИ
        // ======================================

        isPublishing = true;

        updatePublishButton();

        const publishingVersion = editVersion;

        const snapshot = structuredClone(person);

        let serverPublished = false;

        const warningTimer = setTimeout(() => {
            if (isPublishing) {
                setPublicationStatus(
                    "Сервер отвечает дольше обычного. " +
                    "Не закрывайте страницу.",
                    "loading"
                );
            }
        }, 12000);


        try {
            // Сначала сохраняем локальную копию

            setPublicationStatus(
                "Сохранение локальной копии…",
                "loading"
            );

            await persist();

            console.log(
                "[Archive] Локальная копия сохранена"
            );


            // Отправляем данные на сервер

            setPublicationStatus(
                "Отправка личности в общий архив…",
                "loading"
            );

            const result = await publishPersonality(
                snapshot,
                message.trim()
            );

            serverPublished = true;

            console.log(
                "[Archive] Публикация успешна. Версия:",
                result.version
            );


            // ==================================
            // СОХРАНЯЕМ ДАННЫЕ ПУБЛИКАЦИИ
            // ==================================

            person.cloudId = result.id;

            person.cloudVersion = result.version;

            person.cloudAuthorId = result.authorId;

            person.author = result.nickname;

            person.status =
                editVersion === publishingVersion
                    ? "saved"
                    : "draft";

            await persist();


            // ==================================
            // ОБНОВЛЯЕМ ИНТЕРФЕЙС
            // ==================================

            const authorElement = app.querySelector(
                ".writer-document > .muted"
            );

            if (authorElement) {
                authorElement.textContent =
                    `Автор: ${result.nickname}`;
            }

            setPublicationStatus(
                editVersion === publishingVersion
                    ? `✓ Опубликовано в общем архиве. Версия №${result.version}`
                    : `✓ Версия №${result.version} опубликована. Есть новые локальные изменения.`,
                "success"
            );

            notify(
                `Личность опубликована! Версия №${result.version}`
            );


            // Кнопка перехода к опубликованной личности

            let openPublished = document.getElementById(
                "open-published-person"
            );

            if (!openPublished) {
                openPublished = document.createElement("button");

                openPublished.id = "open-published-person";

                openPublished.type = "button";

                openPublished.className = "button";

                openPublished.textContent =
                    "Открыть в общем архиве";

                publicationStatus.after(openPublished);
            }

            openPublished.onclick = () => {
                navigate("published", person.cloudId);
            };


        } catch (error) {
            console.error(
                "[Archive] Ошибка публикации:",
                error
            );

            let errorMessage =
                error.message || "Неизвестная ошибка";

            if (serverPublished) {
                errorMessage =
                    "Сервер принял публикацию, но возникла " +
                    "ошибка локального сохранения. " +
                    "Проверьте общий архив перед повторной отправкой.";

            } else if (error.code === "42501") {
                errorMessage =
                    "Недостаточно прав доступа. " +
                    "Проверьте авторизацию и настройки Supabase.";

            } else if (error.code === "PGRST202") {
                errorMessage =
                    "Серверная функция публикации не найдена. " +
                    "Проверьте SQL-функцию publish_personality.";

            } else if (error.code === "PGRST205") {
                errorMessage =
                    "Не найдена необходимая таблица Supabase.";

            } else if (error.code === "23505") {
                errorMessage =
                    "Такая запись или версия уже существует.";

            } else if (
                errorMessage.includes("Failed to fetch")
            ) {
                errorMessage =
                    "Не удалось подключиться к серверу Supabase.";
            }

            setPublicationStatus(
                `Ошибка: ${errorMessage}`,
                "error"
            );

            notify(errorMessage, "error");


        } finally {
            clearTimeout(warningTimer);

            isPublishing = false;

            updatePublishButton();

            console.log(
                "[Archive] Обработчик публикации завершён"
            );
        }
    };


    // ==========================================
    // АВТОСОХРАНЕНИЕ ПРИ СМЕНЕ ВКЛАДКИ
    // ==========================================

    const onVisibility = () => {
        if (document.visibilityState === "hidden") {
            persist().catch(error => {
                console.error(
                    "[Archive] Ошибка автосохранения:",
                    error
                );
            });
        }
    };

    document.addEventListener(
        "visibilitychange",
        onVisibility
    );


    // ==========================================
    // ИНИЦИАЛИЗАЦИЯ РЕДАКТОРА ЗАВЕРШЕНА
    // ==========================================

    console.log(
        "[Archive] Редактор личности загружен"
    );

    console.log(
        "[Archive] Кнопка публикации подключена"
    );


    // ==========================================
    // ВЫХОД ИЗ РЕДАКТОРА
    // ==========================================

    return async function cleanup() {
        clearTimeout(saveTimer);

        await persist();

        document.removeEventListener(
            "visibilitychange",
            onVisibility
        );
    };
}
