import { getSupabase } from "./supabase.js";

import { getProfile } from "../auth/auth.js";

import { createId } from "../storage/database.js";


// ==========================================
// ДОСТУПНЫЕ ТИПЫ ПОЛЕЙ
// ==========================================

const allowedTypes = [
    "text",
    "number",
    "progress",
    "combined",
    "rank"
];


// ==========================================
// ПРОВЕРКА РАЗДЕЛОВ
// ==========================================

export function normalizeSections(sections) {
    if (!Array.isArray(sections)) {
        return [];
    }

    return sections
        .filter(section =>
            section !== null &&
            typeof section === "object"
        )
        .slice(0, 500)
        .map(section => ({
            id: createId(),

            title: String(
                section.title || "Раздел"
            ).slice(0, 150),

            type: allowedTypes.includes(section.type)
                ? section.type
                : "text",

            value: String(section.value ?? ""),

            number: Number.isFinite(Number(section.number))
                ? Number(section.number)
                : 0,

            maximum: Number.isFinite(Number(section.maximum))
                ? Math.max(1, Number(section.maximum))
                : 100
        }));
}


// ==========================================
// ПУБЛИКАЦИЯ ЛИЧНОСТИ
// ==========================================

export async function publishPersonality(person, message) {
    const db = await getSupabase();

    const profile = await getProfile();

    if (!profile) {
        throw new Error(
            "Необходимо войти в аккаунт и создать профиль"
        );
    }

    if (!person.name?.trim()) {
        throw new Error(
            "Введите имя личности"
        );
    }

    if (!message?.trim()) {
        throw new Error(
            "Введите описание изменений"
        );
    }

    if (
        person.cloudAuthorId &&
        person.cloudAuthorId !== profile.id
    ) {
        throw new Error(
            "Эта личность принадлежит другому автору"
        );
    }

    const documentData = {
        schemaVersion: 1,

        sections: person.sections.map(section => ({
            title: section.title,
            type: section.type,
            value: section.value,
            number: section.number,
            maximum: section.maximum
        }))
    };

    const { data, error } = await db.rpc(
        "publish_personality",
        {
            p_personality_id: person.cloudId || null,

            p_name: person.name.trim(),

            p_document: documentData,

            p_message: message.trim(),

            p_expected_version: person.cloudVersion || 0
        }
    );

    if (error) {
        console.error(
            "[Archive] Ошибка публикации:",
            error
        );

        throw error;
    }

    return {
        id: data.id,
        version: data.version,
        authorId: profile.id,
        nickname: profile.nickname
    };
}


// ==========================================
// ОБЩИЙ АРХИВ
// ==========================================

export async function getPublishedPersons() {
    const db = await getSupabase();

    console.log("[Archive] Загрузка общего архива");

    const { data, error } = await db.rpc(
        "get_archive"
    );

    if (error) {
        console.error(
            "[Archive] Ошибка получения архива:",
            error
        );

        throw error;
    }

    const persons = data ?? [];

    console.log(
        "[Archive] Загружено личностей:",
        persons.length
    );

    return persons.map(person => ({
        ...person,

        profiles: {
            nickname:
                person.nickname || "Неизвестный автор"
        }
    }));
}


// ==========================================
// ПОЛУЧЕНИЕ ОДНОЙ ЛИЧНОСТИ
// ==========================================

export async function getPublishedPerson(id) {
    const db = await getSupabase();

    const { data: person, error } = await db
        .from("personalities")
        .select(
            "id, name, author_id, document, version, created_at, updated_at"
        )
        .eq("id", id)
        .maybeSingle();

    if (error) {
        console.error(
            "[Archive] Ошибка открытия личности:",
            error
        );

        throw error;
    }

    if (!person) {
        throw new Error(
            "Личность не найдена или была удалена"
        );
    }

    const {
        data: author,
        error: authorError
    } = await db
        .from("profiles")
        .select("nickname")
        .eq("id", person.author_id)
        .maybeSingle();

    if (authorError) {
        throw authorError;
    }

    return {
        ...person,

        profiles: {
            nickname:
                author?.nickname || "Неизвестный автор"
        }
    };
}


// ==========================================
// ИСТОРИЯ КОММИТОВ
// ==========================================

export async function getPublishedVersions(id) {
    const db = await getSupabase();

    const { data, error } = await db
        .from("personality_versions")
        .select(
            "id, version, message, author_id, created_at"
        )
        .eq("personality_id", id)
        .order("version", {
            ascending: false
        });

    if (error) {
        console.error(
            "[Archive] Ошибка истории изменений:",
            error
        );

        throw error;
    }

    const versions = data ?? [];

    if (!versions.length) {
        return [];
    }

    const authorIds = [
        ...new Set(
            versions.map(item => item.author_id)
        )
    ];

    const {
        data: profiles,
        error: profilesError
    } = await db
        .from("profiles")
        .select("id, nickname")
        .in("id", authorIds);

    if (profilesError) {
        throw profilesError;
    }

    const authors = new Map(
        (profiles ?? []).map(profile => [
            profile.id,
            profile.nickname
        ])
    );

    return versions.map(item => ({
        ...item,

        profiles: {
            nickname:
                authors.get(item.author_id) ||
                "Неизвестный автор"
        }
    }));
}


// ==========================================
// ПОЛУЧЕНИЕ КОНКРЕТНОЙ ВЕРСИИ
// ==========================================

export async function getVersionSnapshot(id) {
    const db = await getSupabase();

    const { data, error } = await db
        .from("personality_versions")
        .select("snapshot, version")
        .eq("id", id)
        .single();

    if (error) {
        throw error;
    }

    return data;
}


// ==========================================
// УДАЛЕНИЕ ОПУБЛИКОВАННОЙ ЛИЧНОСТИ
// ==========================================

export async function deletePublishedPerson(id) {
    const db = await getSupabase();

    const { data, error } = await db.rpc(
        "delete_personality",
        {
            p_personality_id: id
        }
    );

    if (error) {
        console.error(
            "[Archive] Ошибка удаления:",
            error
        );

        throw error;
    }

    if (data !== true) {
        throw new Error(
            "Не удалось удалить личность"
        );
    }

    return true;
}
