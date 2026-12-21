import {
    app,
    pageHeader,
    notify,
    escapeHTML as esc
} from "../core/ui.js";

import {
    register,
    login,
    logout,
    getCurrentUser,
    getProfile,
    createProfile
} from "../auth/auth.js";

export async function renderAccount() {
    const user = await getCurrentUser();

    if (user) {
        const profile = await getProfile();

        app.innerHTML = `
            <section class="page">

                ${pageHeader("Профиль автора")}

                <div class="auth-panel panel">

                    ${
                        profile
                        ? `
                            <div class="auth-emblem">⚜</div>

                            <h2>${esc(profile.nickname)}</h2>

                            <p class="muted">
                                ${esc(user.email)}
                            </p>

                            <button
                                class="button primary"
                                data-go="cloud"
                            >
                                Общий архив
                            </button>
                        `
                        : `
                            <h2>Создание профиля</h2>

                            <p class="muted">
                                Выберите публичный псевдоним.
                            </p>

                            <input
                                id="profile-nickname"
                                maxlength="32"
                                placeholder="Псевдоним"
                                value="${esc(
                                    user.user_metadata?.nickname || ""
                                )}"
                            >

                            <button
                                class="button primary"
                                id="create-profile"
                            >
                                Создать профиль
                            </button>
                        `
                    }

                    <button
                        class="button"
                        id="logout"
                    >
                        Выйти из аккаунта
                    </button>

                </div>

            </section>
        `;

        const profileButton =
            document.getElementById("create-profile");

        if (profileButton) {
            profileButton.onclick = async () => {
                try {
                    const nickname = document
                        .getElementById("profile-nickname")
                        .value.trim();

                    if (
                        !/^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/
                            .test(nickname)
                    ) {
                        throw new Error(
                            "Ник: 3–32 символа, буквы, цифры, _ или -"
                        );
                    }

                    await createProfile(nickname);

                    notify("Профиль создан");

                    await renderAccount();

                } catch (error) {
                    notify(error.message, "error");
                }
            };
        }

        document.getElementById("logout").onclick =
            async () => {
                try {
                    await logout();

                    notify("Вы вышли из аккаунта");

                    await renderAccount();

                } catch (error) {
                    notify(error.message, "error");
                }
            };

        return;
    }

    app.innerHTML = `
        <section class="page">

            ${pageHeader("Печать автора")}

            <div class="auth-panel panel">

                <div class="auth-emblem">⚜</div>

                <div class="button-row center">

                    <button
                        class="button"
                        id="login-tab"
                    >
                        Вход
                    </button>

                    <button
                        class="button"
                        id="register-tab"
                    >
                        Регистрация
                    </button>

                </div>

                <form id="auth-form" class="auth-form">

                    <input
                        id="auth-nickname"
                        placeholder="Псевдоним автора"
                        maxlength="32"
                        hidden
                    >

                    <input
                        id="auth-email"
                        type="email"
                        autocomplete="email"
                        placeholder="Электронная почта"
                        required
                    >

                    <input
                        id="auth-password"
                        type="password"
                        autocomplete="current-password"
                        placeholder="Пароль"
                        minlength="8"
                        required
                    >

                    <input
                        id="auth-confirm"
                        type="password"
                        autocomplete="new-password"
                        placeholder="Повторите пароль"
                        hidden
                    >

                    <button
                        class="button primary"
                        type="submit"
                        id="auth-submit"
                    >
                        Войти
                    </button>

                </form>

                <p id="auth-message" class="muted"></p>

            </div>

        </section>
    `;

    let registrationMode = false;

    const nickname = document.getElementById("auth-nickname");
    const email = document.getElementById("auth-email");
    const password = document.getElementById("auth-password");
    const confirmation = document.getElementById("auth-confirm");
    const submit = document.getElementById("auth-submit");
    const message = document.getElementById("auth-message");

    function setMode(mode) {
        registrationMode = mode;

        nickname.hidden = !mode;
        nickname.required = mode;

        confirmation.hidden = !mode;
        confirmation.required = mode;

        password.autocomplete = mode
            ? "new-password"
            : "current-password";

        submit.textContent = mode
            ? "Создать аккаунт"
            : "Войти";

        message.textContent = "";
    }

    document.getElementById("register-tab").onclick =
        () => setMode(true);

    document.getElementById("login-tab").onclick =
        () => setMode(false);

    document.getElementById("auth-form").onsubmit =
        async event => {
            event.preventDefault();

            submit.disabled = true;

            try {
                if (registrationMode) {
                    if (password.value !== confirmation.value) {
                        throw new Error("Пароли не совпадают");
                    }

                    if (
                        !/^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/
                            .test(nickname.value.trim())
                    ) {
                        throw new Error(
                            "Некорректный псевдоним"
                        );
                    }

                await register(
                    email.value.trim(),
                     password.value,
                     nickname.value.trim()
                );
                } else {
                    await login(
                        email.value.trim(),
                        password.value
                    );
                }

               notify(
                 registrationMode
                    ? "Регистрация успешно завершена!"
                 : "Добро пожаловать в Архив Личностей!"
                );

await renderAccount();
            } catch (error) {
                message.textContent = error.message;
            } finally {
                submit.disabled = false;
            }
        };
}
