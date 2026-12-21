import { getSupabase } from "../api/supabase.js";

export async function register(email, password, nickname) {
    const db = await getSupabase();

    const { data, error } = await db.auth.signUp({
        email,
        password,

        options: {
            data: {
                nickname
            },

            emailRedirectTo:
                window.location.origin +
                window.location.pathname
        }
    });

    if (error) {
        throw error;
    }

    return data;
}

export async function login(email, password) {
    const db = await getSupabase();

    const { data, error } =
        await db.auth.signInWithPassword({
            email,
            password
        });

    if (error) {
        throw error;
    }

    return data;
}

export async function logout() {
    const db = await getSupabase();

    const { error } = await db.auth.signOut();

    if (error) {
        throw error;
    }
}

export async function getCurrentUser() {
    const db = await getSupabase();

    const { data, error } =
        await db.auth.getSession();

    if (error) {
        throw error;
    }

    return data.session?.user ?? null;
}

export async function getProfile() {
    const user = await getCurrentUser();

    if (!user) {
        return null;
    }

    const db = await getSupabase();

    const { data, error } = await db
        .from("profiles")
        .select("id, nickname, biography, avatar_url, created_at")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    return data;
}

export async function register(email, password, nickname) {
    const db = await getSupabase();

    const cleanNickname = nickname.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[a-zA-Zа-яА-ЯёЁ0-9_-]{3,32}$/.test(cleanNickname)) {
        throw new Error(
            "Псевдоним должен содержать от 3 до 32 символов"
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
            "Регистрация создана, но требуется подтверждение почты"
        );
    }

    try {
        await createProfile(cleanNickname);
    } catch (profileError) {
        console.error(
            "Ошибка создания профиля:",
            profileError
        );

        // Аккаунт уже создан и пользователь вошёл.
        // Страница аккаунта предложит завершить профиль.
    }

    return data;
}
