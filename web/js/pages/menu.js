import {
    app,
    divider
} from "../core/ui.js";

import {
    getPersons
} from "../storage/database.js";

export async function renderMenu() {
    const persons = await getPersons();

    const hasDrafts = persons.some(
        person => person.status === "draft"
    );

    app.innerHTML = `
        <section class="main-menu">

            <div class="menu-emblem">
                ⚜
            </div>

            <h1 class="menu-title">
                Архив Личностей
            </h1>

            <p class="menu-subtitle">
                У каждой личности есть история.
            </p>

            ${divider()}

            <nav class="menu-navigation">

                <button
                    class="menu-button"
                    data-go="drafts"
                    ${hasDrafts ? "" : "disabled"}
                >
                    Продолжить написание
                </button>

                 <button
                    class="menu-button"
                     data-go="cloud"
                >
                Список личностей
                </button>
                <button
                    class="menu-button"
                    data-go="library"
                >
                     Мои записи
                </button>

                <button
                    class="menu-button"
                    data-go="account"
                >
                    Профиль автора
                </button>
                <button
                    class="menu-button"
                    data-go="create"
                >
                    Добавить личность
                </button>

                <button
                    class="menu-button"
                    data-go="settings"
                >
                    Настройки
                </button>

            </nav>

            <footer class="menu-footer">

                <span>v0.2.0 · Архив Личностей</span>

                <button data-go="about">
                    Об архиве
                </button>

            </footer>

        </section>
    `;
}
