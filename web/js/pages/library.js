import {
    app,
    pageHeader,
    portraitHTML,
    formatDate,
    escapeHTML as esc
} from "../core/ui.js";

import {
    getPersons,
    deletePerson
} from "../storage/database.js";

export async function renderLibrary(
    navigate,
    draftsOnly = false
) {
    const persons = (await getPersons())
        .filter(person =>
            !draftsOnly || person.status === "draft"
        )
        .sort((a, b) =>
            Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
        );

    const title = draftsOnly
        ? "Продолжить написание"
        : "Список личностей";

    app.innerHTML = `
        <section class="page">

            ${pageHeader(title)}

            <div class="archive-toolbar">

                <input
                    id="archive-search"
                    placeholder="Поиск по имени или автору..."
                >

                <button
                    class="button"
                    data-go="create"
                >
                    + Добавить личность
                </button>

            </div>

            <div id="archive-results"></div>

        </section>
    `;

    const results = document.getElementById("archive-results");

    function draw(query = "") {
        const normalized = query.toLocaleLowerCase("ru");

        const filtered = persons.filter(person =>
            `${person.name} ${person.author}`
                .toLocaleLowerCase("ru")
                .includes(normalized)
        );

        if (filtered.length === 0) {
            results.innerHTML = `
                <div class="empty-state">

                    <h2>Здесь пока пусто</h2>

                    <p>
                        Создайте новую личность или измените поиск.
                    </p>

                    <button
                        class="button"
                        data-go="create"
                    >
                        Добавить личность
                    </button>

                </div>
            `;

            return;
        }

        results.innerHTML = `
            <div class="archive-grid">

                ${filtered.map(person => `
                    <article class="person-card">

                        <div class="person-portrait">
                            ${portraitHTML(person)}
                        </div>

                        <div class="person-card-content">

                            <h2>${esc(person.name)}</h2>

                            <p class="muted">
                                Автор: ${esc(person.author)}
                            </p>

                            <p class="muted">
                                ${formatDate(person.updatedAt)}
                            </p>

                            <p class="muted">
                                ${person.status === "draft"
                                    ? "Черновик"
                                    : "Локальная запись"}
                            </p>

                            <p class="muted">
                                Версий: ${person.revisions.length}
                            </p>

                        </div>

                        <div class="person-card-actions">

                            <button
                                data-read="${esc(person.id)}"
                            >
                                Читать
                            </button>

                            <button
                                data-edit="${esc(person.id)}"
                            >
                                Редактировать
                            </button>
                            <button
                                class="delete-action"
                                data-delete-local="${esc(person.id)}"
                            >
                                    Удалить
                            </button>
                        </div>

                    </article>
                `).join("")}

            </div>
        `;
        results.querySelectorAll("[data-delete-local]")
    .forEach(button => {
        button.onclick = async () => {
            const id = button.dataset.deleteLocal;

            const person = persons.find(
                item => item.id === id
            );

            if (!person) {
                return;
            }

            const confirmed = confirm(
                `Удалить локальную запись «${person.name}»?\n\n` +
                "Локальная история изменений будет удалена.\n" +
                "Опубликованная версия останется в общем архиве."
            );

            if (!confirmed) {
                return;
            }

            try {
                await deletePerson(id);

                const index = persons.findIndex(
                    item => item.id === id
                );

                if (index !== -1) {
                    persons.splice(index, 1);
                }

                draw(
                    document.getElementById(
                        "archive-search"
                    ).value
                );

            } catch (error) {
                console.error(error);

                alert(
                    "Ошибка удаления: " + error.message
                );
            }
        };
    });
        results.querySelectorAll("[data-edit]")
            .forEach(button => {
                button.onclick = () =>
                    navigate("editor", button.dataset.edit);
            });

        results.querySelectorAll("[data-read]")
            .forEach(button => {
                button.onclick = () =>
                    navigate("reader", button.dataset.read);
            });
    }

    document.getElementById("archive-search").oninput =
        event => draw(event.target.value);

    draw();
}
