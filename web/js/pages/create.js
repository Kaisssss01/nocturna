import {
    app,
    pageHeader,
    notify,
    escapeHTML as esc
} from "../core/ui.js";

import {
    catalog,
    defaultFields
} from "../editor/catalog.js";

import {
    createId,
    savePerson
} from "../storage/database.js";

export function renderCreate(navigate) {
    const customFields = [];

    app.innerHTML = `
        <section class="page">

            ${pageHeader("Создание личности")}

            <div class="create-basics">

                <input
                    id="person-name"
                    placeholder="Имя личности"
                    maxlength="150"
                >

                <input
                    id="person-author"
                    placeholder="Псевдоним автора"
                    maxlength="60"
                >

                <p class="muted">
                    Выберите только те пункты, которые хотите
                    использовать. Их можно будет дополнить позже.
                </p>

            </div>

            <div class="button-row center">

                <button class="button" id="select-all">
                    Выбрать всё
                </button>

                <button class="button" id="select-none">
                    Чистый лист
                </button>

                <button class="button" id="select-default">
                    Основной шаблон
                </button>

            </div>

            <div class="template-groups">

                ${Object.entries(catalog)
                    .map(([group, fields]) => `
                        <section class="panel template-group">

                            <h2>${esc(group)}</h2>

                            ${fields.map(field => `
                                <label class="template-option">

                                    <input
                                        type="checkbox"
                                        class="field-choice"
                                        value="${esc(field)}"
                                        ${defaultFields.includes(field)
                                            ? "checked"
                                            : ""}
                                    >

                                    ${esc(field)}

                                </label>
                            `).join("")}

                        </section>
                    `).join("")}

            </div>

            <div class="create-basics">

                <h2>Собственные разделы</h2>

                <div id="custom-fields"></div>

                <input
                    id="custom-name"
                    placeholder="Название собственного раздела"
                    maxlength="100"
                >

                <button class="button" id="add-custom">
                    + Добавить раздел
                </button>

            </div>

            <div class="button-row center">

                <button
                    class="button primary"
                    id="start-writing"
                >
                    Начать написание
                </button>

            </div>

        </section>
    `;

    const choices = () => [
        ...app.querySelectorAll(".field-choice")
    ];

    document.getElementById("select-all").onclick = () => {
        choices().forEach(input => input.checked = true);
    };

    document.getElementById("select-none").onclick = () => {
        choices().forEach(input => input.checked = false);
    };

    document.getElementById("select-default").onclick = () => {
        choices().forEach(input => {
            input.checked = defaultFields.includes(input.value);
        });
    };

    document.getElementById("add-custom").onclick = () => {
        const input = document.getElementById("custom-name");
        const title = input.value.trim();

        if (!title || customFields.includes(title)) {
            return;
        }

        customFields.push(title);

        const element = document.createElement("p");

        element.textContent = `◇ ${title}`;

        document.getElementById("custom-fields")
            .append(element);

        input.value = "";
    };

    document.getElementById("start-writing").onclick =
        async event => {
            const name = document
                .getElementById("person-name")
                .value.trim();

            const author = document
                .getElementById("person-author")
                .value.trim();

            if (!name) {
                notify("Введите имя личности", "error");
                return;
            }

            const fields = [
                ...choices()
                    .filter(input => input.checked)
                    .map(input => input.value),

                ...customFields
            ];

            const now = new Date().toISOString();

            const person = {
                id: createId(),
                schemaVersion: 1,

                name,
                author: author || "Неизвестный автор",

                portrait: null,

                status: "draft",

                createdAt: now,
                updatedAt: now,

                sections: [...new Set(fields)].map(title => ({
                    id: createId(),
                    title,
                    type: "text",
                    value: "",
                    number: 0,
                    maximum: 100
                })),

                revisions: []
            };

            event.currentTarget.disabled = true;

            try {
                await savePerson(person);
                navigate("editor", person.id);
            } catch (error) {
                console.error(error);
                notify("Не удалось создать личность", "error");

                document.getElementById("start-writing")
                    .disabled = false;
            }
        };
}
