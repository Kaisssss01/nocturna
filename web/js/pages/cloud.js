import {
    app,
    pageHeader,
    escapeHTML as esc,
    formatDate,
    notify
} from "../core/ui.js";

import {
    getCurrentUser
} from "../auth/auth.js";

import {
    getPublishedPersons,
    getPublishedPerson,
    getPublishedVersions,
    getVersionSnapshot,
    normalizeSections
} from "../api/personalities.js";

import {
    getPersons,
    createId,
    savePerson
} from "../storage/database.js";

export async function renderCloud(navigate) {
    app.innerHTML = `
        <section class="page">

            ${pageHeader("Общий архив")}

            <p class="page-description">
                Загрузка личностей...
            </p>

        </section>
    `;

    const [persons, user] = await Promise.all([
        getPublishedPersons(),
        getCurrentUser()
    ]);

    app.innerHTML = `
        <section class="page">

            ${pageHeader("Общий архив")}

            <div class="archive-toolbar">

                <input
                    id="cloud-search"
                    placeholder="Поиск по имени или автору..."
                >

                <button
                    class="button"
                    data-go="account"
                >
                    Профиль
                </button>

                <button
                    class="button"
                    id="cloud-refresh"
                >
                    Обновить
                </button>

                <button
                    class="button primary"
                    data-go="create"
                >
                    + Добавить личность
                </button>

            </div>

            <div class="button-row">

                <button id="cloud-all">
                    Все личности
                </button>

                <button id="cloud-mine">
                    Мои личности
                </button>

                <button data-go="library">
                    Локальные записи
                </button>

            </div>

            <p class="muted" id="cloud-count"></p>

            <div
                class="archive-grid"
                id="cloud-results"
            ></div>

        </section>
    `;

    let onlyMine = false;

    const search = document.getElementById("cloud-search");
    const results = document.getElementById("cloud-results");

    function draw() {
        const query = search.value
            .trim()
            .toLocaleLowerCase("ru");

        const filtered = persons.filter(person => {
            const author = person.profiles?.nickname || "";

            const matches =
                `${person.name} ${author}`
                    .toLocaleLowerCase("ru")
                    .includes(query);

            return matches &&
                (!onlyMine || person.author_id === user?.id);
        });

        document.getElementById("cloud-count")
            .textContent = `Найдено: ${filtered.length}`;

        if (!filtered.length) {
            results.innerHTML = `
                <div class="empty-state">

                    <h2>Личности не найдены</h2>

                    <p>
                        Возможно, вы станете первым автором.
                    </p>

                </div>
            `;

            return;
        }

        results.innerHTML = filtered.map(person => {
            const owner = person.author_id === user?.id;

            return `
                <article class="person-card">

                    <div class="person-portrait">
                        ⚜
                    </div>

                    <div class="person-card-content">

                        <h2>${esc(person.name)}</h2>

                        <p class="muted">
                            Автор:
                            ${esc(person.profiles?.nickname)}
                            ${owner ? "✎" : "🔒"}
                        </p>

                        <p class="muted">
                            Версия №${person.version}
                        </p>

                        <p class="muted">
                            ${formatDate(person.updated_at)}
                        </p>

                        <p class="muted">
                            ${owner
                                ? "Ваша личность"
                                : "Только чтение"}
                        </p>

                    </div>

                    <div class="person-card-actions">

                        <button data-open="${person.id}">
                            Открыть
                        </button>

                    </div>

                </article>
            `;
        }).join("");

        results.querySelectorAll("[data-open]")
            .forEach(button => {
                button.onclick = () => navigate(
                    "published",
                    button.dataset.open
                );
            });
    }

    search.oninput = draw;

    document.getElementById("cloud-all").onclick = () => {
        onlyMine = false;
        draw();
    };

    document.getElementById("cloud-mine").onclick = () => {
        if (!user) {
            navigate("account");
            return;
        }

        onlyMine = true;
        draw();
    };

    document.getElementById("cloud-refresh").onclick =
        () => navigate("cloud");

    draw();
}

function renderSection(section) {
    let content = "";

    if (section.type === "number") {
        content = `<p>${section.number}</p>`;
    } else if (
        section.type === "progress" ||
        section.type === "combined"
    ) {
        content = `
            <p>
                ${section.number} / ${section.maximum}
            </p>

            <progress
                class="field-progress"
                value="${section.number}"
                max="${section.maximum}"
            ></progress>
        `;

        if (section.type === "combined") {
            content += `<p>${esc(section.value)}</p>`;
        }
    } else {
        content = `<p>${esc(section.value || "—")}</p>`;
    }

    return `
        <section class="reader-section">

            <h2>${esc(section.title)}</h2>

            ${content}

        </section>
    `;
}

export async function renderPublished(navigate, id) {
    const [person, versions, user] = await Promise.all([
        getPublishedPerson(id),
        getPublishedVersions(id),
        getCurrentUser()
    ]);

    const owner = user?.id === person.author_id;

    function draw(
        name = person.name,
        documentData = person.document,
        version = person.version
    ) {
        const sections = normalizeSections(
            documentData.sections
        );

        app.innerHTML = `
            <section class="page">

                ${pageHeader(name, "cloud")}

                <div class="writer-layout">

                    <article class="writer-document">

                        <p class="muted">
                            Автор:
                            ${esc(person.profiles?.nickname)}
                            ${owner ? "✎" : "🔒"}
                        </p>

                        <p class="muted">
                            Создано:
                            ${formatDate(person.created_at)}
                        </p>

                        <p class="muted">
                            Версия №${version}
                        </p>

                        ${sections.map(renderSection).join("")}

                        ${
                            version !== person.version
                            ? `
                                <button
                                    class="button"
                                    id="latest-version"
                                >
                                    К актуальной версии
                                </button>
                            `
                            : ""
                        }

                    </article>

                    <aside class="cloud-history">

                        ${
                            owner
                            ? `
                                <button
                                    class="button primary"
                                    id="edit-cloud-person"
                                >
                                    Редактировать
                                </button>
                            `
                            : ""
                        }

                        <h2>История изменений</h2>

                        ${versions.map(item => `
                            <article class="revision">

                                <h3>
                                    Версия №${item.version}
                                </h3>

                                <p>${esc(item.message)}</p>

                                <p class="muted">
                                    ${esc(item.profiles?.nickname)}
                                </p>

                                <p class="muted">
                                    ${formatDate(item.created_at)}
                                </p>

                                <button
                                    data-version="${item.id}"
                                >
                                    Посмотреть
                                </button>

                            </article>
                        `).join("")}

                    </aside>

                </div>

            </section>
        `;

        app.querySelectorAll("[data-version]")
            .forEach(button => {
                button.onclick = async () => {
                    try {
                        const item = await getVersionSnapshot(
                            button.dataset.version
                        );

                        draw(
                            item.snapshot.name,
                            item.snapshot.document,
                            item.version
                        );

                        window.scrollTo(0, 0);
                    } catch (error) {
                        notify(error.message, "error");
                    }
                };
            });

        const latest = document.getElementById("latest-version");

        if (latest) {
            latest.onclick = () => draw();
        }

        const editButton =
            document.getElementById("edit-cloud-person");

        if (editButton) {
            editButton.onclick = async () => {
                try {
                    const localPersons = await getPersons();

                    const existing = localPersons.find(
                        item => item.cloudId === person.id
                    );

                    if (
                        existing &&
                        existing.status === "draft"
                    ) {
                        const useDraft = confirm(
                            "У вас есть локальный черновик. " +
                            "Открыть его? При отмене будет " +
                            "создана отдельная копия версии с сервера."
                        );

                        if (useDraft) {
                            navigate("editor", existing.id);
                            return;
                        }
                    }

                    const local = {
                        id: createId(),

                        cloudId: person.id,
                        cloudVersion: person.version,
                        cloudAuthorId: person.author_id,

                        name: person.name,
                        author: person.profiles.nickname,

                        createdAt: person.created_at,
                        updatedAt: person.updated_at,

                        portrait: existing?.portrait || null,

                        sections: normalizeSections(
                            person.document.sections
                        ),

                        revisions: [],

                        status: "draft"
                    };

                    await savePerson(local);

                    navigate("editor", local.id);

                } catch (error) {
                    notify(error.message, "error");
                }
            };
        }
    }

    draw();
}
