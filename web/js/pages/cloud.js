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
    deletePublishedPerson,
    normalizeSections
} from "../api/personalities.js";

import {
    getPersons,
    createId,
    savePerson
} from "../storage/database.js";


// ==========================================
// ОТОБРАЖЕНИЕ ОШИБОК
// ==========================================

function showArchiveError(error, navigate) {
    console.error("[Archive] Ошибка:", error);

    app.innerHTML = `
        <section class="page">

            ${pageHeader("Общий архив")}

            <div class="panel archive-error">

                <h2>Не удалось открыть архив</h2>

                <p>
                    ${esc(
                        error?.message ||
                        "Неизвестная ошибка подключения"
                    )}
                </p>

                <p class="muted">
                    Код ошибки:
                    ${esc(error?.code || "Нет кода")}
                </p>

                ${
                    error?.hint
                    ? `
                        <p class="muted">
                            ${esc(error.hint)}
                        </p>
                    `
                    : ""
                }

                <div class="button-row center">

                    <button
                        class="button primary"
                        id="retry-archive"
                    >
                        Повторить попытку
                    </button>

                    <button
                        class="button"
                        data-go="library"
                    >
                        Мои записи
                    </button>

                    <button
                        class="button"
                        data-go="menu"
                    >
                        Главное меню
                    </button>

                </div>

            </div>

        </section>
    `;

    document.getElementById("retry-archive").onclick =
        () => navigate("cloud");
}


// ==========================================
// УДАЛЕНИЕ ИЗ ОБЩЕГО АРХИВА
// ==========================================

async function removeFromArchive(person, navigate) {
    const confirmed = confirm(
        `Удалить личность «${person.name}» из общего архива?\n\n` +
        "Все опубликованные версии будут удалены.\n" +
        "Локальные копии сохранятся.\n\n" +
        "Это действие нельзя отменить."
    );

    if (!confirmed) {
        return;
    }

    try {
        await deletePublishedPerson(person.id);

        // Снимаем привязку локальных копий
        // к удалённой публикации.

        try {
            const localPersons = await getPersons();

            for (const local of localPersons) {
                if (local.cloudId === person.id) {
                    delete local.cloudId;
                    delete local.cloudVersion;
                    delete local.cloudAuthorId;

                    local.status = "draft";

                    await savePerson(local);
                }
            }
        } catch (localError) {
            console.warn(
                "Не удалось обновить локальные копии:",
                localError
            );

            notify(
                "Публикация удалена, но локальная привязка не обновлена",
                "error"
            );
        }

        notify("Личность удалена из общего архива");

        navigate("cloud");

    } catch (error) {
        console.error(error);

        notify(
            error.message || "Ошибка удаления личности",
            "error"
        );
    }
}


// ==========================================
// ОБЩИЙ АРХИВ
// ==========================================

export async function renderCloud(navigate) {
    app.innerHTML = `
        <section class="page">

            ${pageHeader("Общий архив")}

            <div class="empty-state">

                <div class="archive-loader">⚜</div>

                <h2>Открываем страницы архива...</h2>

            </div>

        </section>
    `;

    try {
        const persons = await getPublishedPersons();

        let user = null;

        try {
            user = await getCurrentUser();
        } catch (authError) {
            console.warn(
                "[Archive] Авторизация недоступна:",
                authError
            );
        }

        app.innerHTML = `
            <section class="page">

                ${pageHeader("Общий архив")}

                <p class="page-description">

                    Здесь хранятся истории,
                    написанные авторами архива.

                </p>

                <div class="archive-toolbar">

                    <input
                        id="cloud-search"
                        placeholder="Поиск личности или автора..."
                    >

                    <button
                        class="button"
                        id="cloud-refresh"
                    >
                        ↻ Обновить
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
                        Мои публикации
                    </button>

                    <button data-go="library">
                        Локальные записи
                    </button>

                    <button data-go="account">
                        ${user ? "Профиль" : "Войти"}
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

        const search =
            document.getElementById("cloud-search");

        const results =
            document.getElementById("cloud-results");


        function draw() {
            const query = search.value
                .trim()
                .toLocaleLowerCase("ru");

            const filtered = persons.filter(person => {
                const author =
                    person.profiles?.nickname || "";

                const text =
                    `${person.name} ${author}`
                        .toLocaleLowerCase("ru");

                const matches = text.includes(query);

                const mine =
                    person.author_id === user?.id;

                return matches && (!onlyMine || mine);
            });

            document.getElementById("cloud-count")
                .textContent =
                    `Загружено: ${persons.length} · ` +
                    `Показано: ${filtered.length}`;

            if (!filtered.length) {
                results.innerHTML = `
                    <div class="empty-state">

                        <h2>Архив пока пуст</h2>

                        <p>
                            Опубликуйте первую личность
                            или измените параметры поиска.
                        </p>

                        <button
                            class="button"
                            data-go="create"
                        >
                            Создать личность
                        </button>

                    </div>
                `;

                return;
            }

            results.innerHTML = filtered
                .map(person => {
                    const owner =
                        person.author_id === user?.id;

                    return `
                        <article class="person-card">

                            <div class="person-portrait">
                                ⚜
                            </div>

                            <div class="person-card-content">

                                <h2>
                                    ${esc(person.name)}
                                </h2>

                                <p class="muted">

                                    Автор:
                                    ${esc(
                                        person.profiles?.nickname
                                    )}

                                    ${owner ? "✎" : "🔒"}

                                </p>

                                <p class="muted">
                                    Версия №${person.version}
                                </p>

                                <p class="muted">
                                    ${formatDate(
                                        person.updated_at
                                    )}
                                </p>

                                <p class="muted">
                                    ${
                                        owner
                                        ? "Ваша личность"
                                        : "Только чтение"
                                    }
                                </p>

                            </div>

                            <div class="person-card-actions">

                                <button
                                    data-open="${person.id}"
                                >
                                    Открыть
                                </button>

                                ${
                                    owner
                                    ? `
                                        <button
                                            class="delete-action"
                                            data-delete="${person.id}"
                                        >
                                            Удалить
                                        </button>
                                    `
                                    : ""
                                }

                            </div>

                        </article>
                    `;
                })
                .join("");


            results.querySelectorAll("[data-open]")
                .forEach(button => {
                    button.onclick = () => {
                        navigate(
                            "published",
                            button.dataset.open
                        );
                    };
                });


            results.querySelectorAll("[data-delete]")
                .forEach(button => {
                    button.onclick = async () => {
                        const person = persons.find(
                            item =>
                                item.id === button.dataset.delete
                        );

                        if (!person) {
                            return;
                        }

                        button.disabled = true;

                        try {
                            await removeFromArchive(
                                person,
                                navigate
                            );
                        } finally {
                            button.disabled = false;
                        }
                    };
                });
        }


        search.oninput = draw;

        document.getElementById("cloud-all").onclick =
            () => {
                onlyMine = false;
                draw();
            };

        document.getElementById("cloud-mine").onclick =
            () => {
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

    } catch (error) {
        showArchiveError(error, navigate);
    }
}


// ==========================================
// ОТОБРАЖЕНИЕ ПУНКТОВ ЛИЧНОСТИ
// ==========================================

function renderSection(section) {
    let content = "";

    switch (section.type) {
        case "number":

            content = `
                <p>${section.number}</p>
            `;

            break;

        case "progress":
        case "combined":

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
                content += `
                    <p>${esc(section.value)}</p>
                `;
            }

            break;

        default:

            content = `
                <p>${esc(section.value || "—")}</p>
            `;
    }

    return `
        <section class="reader-section">

            <h2>${esc(section.title)}</h2>

            ${content}

        </section>
    `;
}


// ==========================================
// ПРОСМОТР ОПУБЛИКОВАННОЙ ЛИЧНОСТИ
// ==========================================

export async function renderPublished(navigate, id) {
    try {
        const person = await getPublishedPerson(id);

        let user = null;

        try {
            user = await getCurrentUser();
        } catch (error) {
            console.warn(error);
        }

        let versions = [];

        let versionError = null;

        try {
            versions = await getPublishedVersions(id);
        } catch (error) {
            versionError = error;

            console.error(
                "Ошибка загрузки коммитов:",
                error
            );
        }

        const owner = user?.id === person.author_id;


        function draw(
            name = person.name,
            documentData = person.document,
            version = person.version
        ) {
            const sections = normalizeSections(
                documentData?.sections
            );

            app.innerHTML = `
                <section class="page">

                    ${pageHeader(name, "cloud")}

                    <div class="writer-layout">

                        <article class="writer-document">

                            <p class="muted">

                                Автор:
                                ${esc(
                                    person.profiles?.nickname
                                )}

                                ${owner ? "✎" : "🔒"}

                            </p>

                            <p class="muted">

                                Создано:
                                ${formatDate(
                                    person.created_at
                                )}

                            </p>

                            <p class="muted">

                                Изменено:
                                ${formatDate(
                                    person.updated_at
                                )}

                            </p>

                            <p class="muted">

                                Версия №${version}

                            </p>

                            ${
                                sections.length
                                ? sections
                                    .map(renderSection)
                                    .join("")
                                : `
                                    <div class="empty-state">

                                        Разделов пока нет.

                                    </div>
                                `
                            }

                            ${
                                version !== person.version
                                ? `
                                    <button
                                        class="button"
                                        id="latest-version"
                                    >
                                        Актуальная версия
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

                                    <button
                                        class="button danger"
                                        id="delete-cloud-person"
                                    >
                                        Удалить личность
                                    </button>
                                `
                                : ""
                            }

                            <h2>История изменений</h2>

                            ${
                                versionError
                                ? `
                                    <p class="muted">

                                        Не удалось загрузить
                                        историю изменений.

                                    </p>
                                `
                                : ""
                            }

                            ${versions.map(item => `
                                <article class="revision">

                                    <h3>
                                        Версия №${item.version}
                                    </h3>

                                    <p>
                                        ${esc(item.message)}
                                    </p>

                                    <p class="muted">
                                        ${esc(
                                            item.profiles?.nickname
                                        )}
                                    </p>

                                    <p class="muted">
                                        ${formatDate(
                                            item.created_at
                                        )}
                                    </p>

                                    <button
                                        data-version="${item.id}"
                                    >
                                        Посмотреть версию
                                    </button>

                                </article>
                            `).join("")}

                        </aside>

                    </div>

                </section>
            `;


            // Просмотр старых версий

            app.querySelectorAll("[data-version]")
                .forEach(button => {
                    button.onclick = async () => {
                        try {
                            const item =
                                await getVersionSnapshot(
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


            // Возврат к актуальной версии

            const latest =
                document.getElementById("latest-version");

            if (latest) {
                latest.onclick = () => draw();
            }


            // Удаление личности

            const deleteButton =
                document.getElementById(
                    "delete-cloud-person"
                );

            if (deleteButton) {
                deleteButton.onclick = async () => {
                    deleteButton.disabled = true;

                    try {
                        await removeFromArchive(
                            person,
                            navigate
                        );
                    } finally {
                        deleteButton.disabled = false;
                    }
                };
            }


            // Редактирование личности

            const editButton =
                document.getElementById(
                    "edit-cloud-person"
                );

            if (editButton) {
                editButton.onclick = async () => {
                    try {
                        const localPersons =
                            await getPersons();

                        const existing =
                            localPersons.find(
                                item =>
                                    item.cloudId === person.id
                            );

                        if (
                            existing &&
                            existing.status === "draft"
                        ) {
                            const useDraft = confirm(
                                "Найден локальный черновик. " +
                                "Открыть его?\n\n" +
                                "При отмене будет создана " +
                                "отдельная копия с сервера."
                            );

                            if (useDraft) {
                                navigate(
                                    "editor",
                                    existing.id
                                );

                                return;
                            }
                        }

                        const local = {
                            id:
                                existing &&
                                existing.status !== "draft"
                                ? existing.id
                                : createId(),

                            schemaVersion: 1,

                            cloudId: person.id,

                            cloudVersion:
                                person.version,

                            cloudAuthorId:
                                person.author_id,

                            name: person.name,

                            author:
                                person.profiles.nickname,

                            createdAt:
                                person.created_at,

                            updatedAt:
                                person.updated_at,

                            portrait:
                                existing?.portrait || null,

                            sections: normalizeSections(
                                person.document?.sections
                            ),

                            revisions:
                                existing?.revisions || [],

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

    } catch (error) {
        showArchiveError(error, navigate);
    }
}
