import {
    app,
    escapeHTML as esc,
    portraitHTML,
    formatDate,
    pageHeader,
    exportJSON,
    notify
} from "../core/ui.js";

import {
    getPerson,
    deletePerson
} from "../storage/database.js";

function sectionValue(section) {
    if (section.type === "number") {
        return `<p>${Number(section.number)}</p>`;
    }

    if (
        section.type === "progress" ||
        section.type === "combined"
    ) {
        const maximum = Math.max(
            1,
            Number(section.maximum) || 1
        );

        return `
            <p>
                ${Number(section.number)} / ${maximum}
            </p>

            <progress
                class="field-progress"
                value="${Number(section.number)}"
                max="${maximum}"
            ></progress>

            ${section.type === "combined"
                ? `<p>${esc(section.value)}</p>`
                : ""}
        `;
    }

    return `<p>${esc(section.value || "—")}</p>`;
}

export async function renderReader(navigate, id) {
    const person = await getPerson(id);

    if (!person) {
        navigate("library");
        return;
    }

    function draw(snapshot = person, revision = null) {
        app.innerHTML = `
            <section class="page">

                ${pageHeader(
                    snapshot.name || "Без имени",
                    "library"
                )}

                <div class="writer-layout">

                    <article class="writer-document">

                        <p class="muted">
                            Автор: ${esc(person.author)}
                        </p>

                        <p class="muted">
                            Создано:
                            ${formatDate(person.createdAt)}
                        </p>

                        <p class="muted">
                            Изменено:
                            ${formatDate(person.updatedAt)}
                        </p>

                        ${revision ? `
                            <p>
                                Просмотр версии №${revision.version}
                            </p>

                            <button
                                class="button"
                                id="current-revision"
                            >
                                Текущая версия
                            </button>
                        ` : ""}

                        ${snapshot.sections.map(section => `
                            <section class="reader-section">

                                <h2>${esc(section.title)}</h2>

                                ${sectionValue(section)}

                            </section>
                        `).join("")}

                        <div class="writer-tools">

                            <h2>История изменений</h2>

                            ${person.revisions.length
                                ? [...person.revisions]
                                    .reverse()
                                    .map(item => `
                                        <article class="revision">

                                            <h3>
                                                Версия №${item.version}
                                            </h3>

                                            <p>${esc(item.message)}</p>

                                            <p class="muted">
                                                ${esc(item.author)}
                                                ·
                                                ${formatDate(item.createdAt)}
                                            </p>

                                            <button
                                                class="button"
                                                data-revision="${item.id}"
                                            >
                                                Посмотреть версию
                                            </button>

                                        </article>
                                    `).join("")
                                : `
                                    <p class="muted">
                                        Коммитов пока нет.
                                    </p>
                                `}

                        </div>

                    </article>

                    <aside class="writer-sidebar">

                        <div class="person-portrait">
                            ${portraitHTML(person)}
                        </div>

                        <div class="writer-tools">

                            <div class="button-row">

                                <button
                                    class="button"
                                    id="edit-person"
                                >
                                    Редактировать
                                </button>

                                <button
                                    class="button"
                                    id="export-person"
                                >
                                    Экспорт JSON
                                </button>

                                <button
                                    class="button danger"
                                    id="delete-person"
                                >
                                    Удалить
                                </button>

                            </div>

                        </div>

                    </aside>

                </div>

            </section>
        `;

        document.getElementById("edit-person").onclick =
            () => navigate("editor", person.id);

        document.getElementById("export-person").onclick =
            () => exportJSON(person);

        document.getElementById("delete-person").onclick =
            async () => {
                if (!confirm(
                    "Удалить личность и всю локальную историю?"
                )) {
                    return;
                }

                await deletePerson(person.id);

                notify("Личность удалена");

                navigate("library");
            };

        app.querySelectorAll("[data-revision]")
            .forEach(button => {
                button.onclick = () => {
                    const item = person.revisions.find(
                        entry => entry.id === button.dataset.revision
                    );

                    if (item) {
                        draw(item.snapshot, item);

                        window.scrollTo(0, 0);
                    }
                };
            });

        const current = document.getElementById(
            "current-revision"
        );

        if (current) {
            current.onclick = () => {
                draw();
                window.scrollTo(0, 0);
            };
        }
    }

    draw();
}
