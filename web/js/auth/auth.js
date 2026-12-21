import { getSupabase } from "../api/supabase.js";


// ==========================================
// РЕГИСТРАЦИЯ
// ==========================================

export async function register(email, password, nickname) {
    const db = await getSupabase();

    const cleanNickname = nickname.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/.test(cleanNickname)) {
        throw new Error(
            "Псевдоним должен содержать от 3 до 32 символов"
        );
    }

    if (password.length < 8) {
        throw new Error(
            "Пароль должен содержать минимум 8 символов"
        );
    }

    const { data, error } = await db.auth.signUp({
        email: cleanEmail,
        password: password,

        options: {
            data: {
                nickname: cleanNickname
            }
        }
    });

    if (error) {
        if (
            error.code === "user_already_exists" ||
            error.message.includes("already registered")
        ) {
            throw new Error(
                "Пользователь с такой почтой уже существует"
            );
        }

        throw error;
    }

    if (!data.session) {
        throw new Error(
            "Для входа требуется подтверждение электронной почты"
        );
    }

    try {
        await createProfile(cleanNickname);
    } catch (profileError) {
        console.error(
            "Ошибка создания профиля:",
            profileError
        );
    }

    return data;
}


// ==========================================
// ВХОД В АККАУНТ
// ==========================================

export async function login(email, password) {
    const db = await getSupabase();

    const { data, error } =
        await db.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password: password
        });

    if (error) {
        if (error.code === "invalid_credentials") {
            throw new Error(
                "Неверная почта или пароль"
            );
        }

        if (error.code === "email_not_confirmed") {
            throw new Error(
                "Электронная почта не подтверждена"
            );
        }

        throw error;
    }

    return data;
}


// ==========================================
// ВЫХОД ИЗ АККАУНТА
// ==========================================

export async function logout() {
    const db = await getSupabase();

    const { error } = await db.auth.signOut();

    if (error) {
        throw error;
    }
}


// ==========================================
// ПОЛУЧЕНИЕ ТЕКУЩЕГО ПОЛЬЗОВАТЕЛЯ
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
// ПОЛУЧЕНИЕ ПРОФИЛЯ АВТОРА
// ==========================================

export async function getProfile() {
    const user = await getCurrentUser();

    if (!user) {
        return null;
    }

    const db = await getSupabase();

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
        throw error;
    }

    return data;
}


// ==========================================
// СОЗДАНИЕ ПРОФИЛЯ АВТОРА
// ==========================================

export async function createProfile(nickname) {
    const db = await getSupabase();

    const { data: authData, error: authError } =
        await db.auth.getUser();

    if (authError || !authData.user) {
        throw new Error(
            "Необходимо войти в аккаунт"
        );
    }

    const cleanNickname = nickname.trim();

    if (!/^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/.test(cleanNickname)) {
        throw new Error(
            "Некорректный псевдоним"
        );
    }

    const { data, error } = await db
        .from("profiles")
        .insert({
            id: authData.user.id,
            nickname: cleanNickname
        })
        .select()
        .single();

    if (error) {
        if (error.code === "23505") {
            throw new Error(
                "Этот псевдоним уже занят"
            );
        }

        throw error;
    }

    return data;
}
