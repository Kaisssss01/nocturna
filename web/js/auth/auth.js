import { getSupabase } from "../api/supabase.js";


// ==========================================
// ПОЛУЧЕНИЕ АВТОРИЗОВАННОГО ПОЛЬЗОВАТЕЛЯ
// ==========================================

export async function getCurrentUser() {
    const db = await getSupabase();

    const { data, error } =
        await db.auth.getSession();

    if (error) {
        throw error;
    }

    return data.session?.user ?? null;
}


// ==========================================
// ПОЛУЧЕНИЕ ПРОФИЛЯ
// ==========================================

export async function getProfile() {
    const db = await getSupabase();

    const user = await getCurrentUser();

    if (!user) {
        return null;
    }

    const { data, error } = await db
        .from("profiles")
        .select(`
            id,
            nickname,
            biography,
            avatar_url,
            created_at
        `)
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error(
            "[Archive] Ошибка получения профиля:",
            error.message
        );

        throw error;
    }

    return data;
}


// ==========================================
// СОЗДАНИЕ ПРОФИЛЯ
// ==========================================

export async function createProfile(nickname) {
    const db = await getSupabase();

    const user = await getCurrentUser();

    if (!user) {
        throw new Error(
            "Сначала необходимо войти в аккаунт"
        );
    }

    const cleanNickname = nickname.trim();

    if (!/^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/.test(cleanNickname)) {
        throw new Error(
            "Ник должен содержать от 3 до 32 символов"
        );
    }

    const { data, error } = await db.rpc(
        "create_author_profile",
        {
            p_nickname: cleanNickname
        }
    );

    if (error) {
        console.error(
            "[Archive] Ошибка создания профиля:",
            error.message
        );

        throw new Error(error.message);
    }

    return data;
}


// ==========================================
// РЕГИСТРАЦИЯ
// ==========================================

export async function register(email, password, nickname) {
    const db = await getSupabase();

    const cleanEmail = email.trim().toLowerCase();
    const cleanNickname = nickname.trim();

    if (!/^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/.test(cleanNickname)) {
        throw new Error(
            "Некорректный псевдоним"
        );
    }

    if (password.length < 8) {
        throw new Error(
            "Пароль должен содержать минимум 8 символов"
        );
    }

    const { data, error } =
        await db.auth.signUp({
            email: cleanEmail,
            password,

            options: {
                data: {
                    nickname: cleanNickname
                }
            }
        });

    if (error) {
        if (error.code === "user_already_exists") {
            throw new Error(
                "Аккаунт с такой почтой уже существует"
            );
        }

        throw error;
    }

    if (!data.session) {
        throw new Error(
            "Аккаунт создан, но автоматический вход не выполнен. Проверьте настройки подтверждения почты."
        );
    }

    try {
        await createProfile(cleanNickname);

    } catch (error) {
        throw new Error(
            "Аккаунт создан. Откройте профиль для завершения регистрации. " +
            error.message
        );
    }

    return data;
}


// ==========================================
// ВХОД
// ==========================================

export async function login(email, password) {
    const db = await getSupabase();

    const { data, error } =
        await db.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password
        });

    if (error) {
        if (error.code === "invalid_credentials") {
            throw new Error(
                "Неверная почта или пароль"
            );
        }

        throw error;
    }

    if (!data.session) {
        throw new Error(
            "Не удалось выполнить вход"
        );
    }

    return data;
}


// ==========================================
// ВЫХОД
// ==========================================

export async function logout() {
    const db = await getSupabase();

    const { error } = await db.auth.signOut();

    if (error) {
        throw error;
    }
}
