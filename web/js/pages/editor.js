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

    document.getElementById("preview-person").onclick = () => {
        navigate("reader", person.id);
    };

    drawSections();

    const onVisibility = () => {
        const publishButton =
    document.getElementById("publish-person");

publishButton.onclick = async () => {
    if (!person.name.trim()) {
        notify("Введите имя личности", "error");
        return;
    }

    const message = prompt(
        "Описание коммита:",
        person.cloudId
            ? "Обновление личности"
            : "Первая публикация личности"
    );

    if (!message?.trim()) {
        return;
    }

    if (message.trim().length > 500) {
        notify(
            "Описание не должно превышать 500 символов",
            "error"
        );

        return;
    }

    const approved = confirm(
        "Имя личности и все текстовые разделы станут " +
        "публичными, включая историю версий. " +
        "Не публикуйте личные данные. " +
        "Портрет пока останется локальным. Продолжить?"
    );

    if (!approved) {
        return;
    }

    publishButton.disabled = true;

    const publishingVersion = editVersion;

    try {
        await persist();

        publishButton.textContent = "Публикация…";

        const result = await publishPersonality(
            structuredClone(person),
            message.trim()
        );

        person.cloudId = result.id;
        person.cloudVersion = result.version;
        person.cloudAuthorId = result.authorId;

        person.author = result.nickname;

        person.status = editVersion === publishingVersion
            ? "saved"
            : "draft";

        await persist();

        notify(
            `Опубликовано! Версия №${result.version}`
        );

    } catch (error) {
        console.error(error);

        notify(
            error.message || "Ошибка публикации",
            "error"
        );

    } finally {
        publishButton.disabled = false;

        publishButton.textContent = person.cloudId
            ? "Опубликовать изменения"
            : "Опубликовать личность";
    }
};
        if (document.visibilityState === "hidden") {
            persist().catch(() => {});
        }
    };

    document.addEventListener(
        "visibilitychange",
        onVisibility
    );

    return async function cleanup() {
        await persist();

        document.removeEventListener(
            "visibilitychange",
            onVisibility
        );
    };
}
