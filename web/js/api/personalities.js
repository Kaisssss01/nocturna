import { getSupabase } from "./supabase.js";

import { getProfile } from "../auth/auth.js";

import { createId } from "../storage/database.js";

const allowedTypes = [
    "text",
    "number",
    "progress",
    "combined",
    "rank"
];

export function normalizeSections(sections) {
    if (!Array.isArray(sections)) {
        return [];
    }

    return sections
        .filter(section => section && typeof section === "object")
        .slice(0, 500)
        .map(section => ({
            id: createId(),

            title: String(section.title || "Раздел")
                .slice(0, 150),

            type: allowedTypes.includes(section.type)
                ? section.type
                : "text",

            value: String(section.value ?? ""),

            number: Number.isFinite(Number(section.number))
                ? Number(section.number)
                : 0,

            maximum: Math.max(
                1,
                Number(section.maximum) || 100
            )
        }));
}

export async function publishPersonality(person, message) {
    const db = await getSupabase();

    const profile = await getProfile();

    if (!profile) {
        throw new Error(
            "Войдите в аккаунт и создайте профиль автора"
        );
    }

    if (!person.name.trim()) {
        throw new Error("Укажите имя личности");
    }

    if (
        person.cloudAuthorId &&
        person.cloudAuthorId !== profile.id
    ) {
        throw new Error(
            "Эта личность принадлежит другому аккаунту"
        );
    }

    const document = {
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

            p_name: person.name,

            p_document: document,

            p_message: message,

            p_expected_version: person.cloudVersion || 0
        }
    );

    if (error) {
        throw error;
    }

    return {
        id: data.id,
        version: data.version,
        authorId: profile.id,
        nickname: profile.nickname
    };
}

export async function getPublishedPersons() {
    const db = await getSupabase();

    const { data, error } = await db
        .from("personalities")
        .select(`
            id,
            name,
            author_id,
            version,
            created_at,
            updated_at,
            profiles (
                nickname
            )
        `)
        .order("updated_at", {
            ascending: false
        })
        .limit(200);

    if (error) {
        throw error;
    }

    return data;
}

export async function getPublishedPerson(id) {
    const db = await getSupabase();

    const { data, error } = await db
        .from("personalities")
        .select(`
            *,
            profiles (
                nickname
            )
        `)
        .eq("id", id)
        .single();

    if (error) {
        throw error;
    }

    return data;
}

export async function getPublishedVersions(id) {
    const db = await getSupabase();

    const { data, error } = await db
        .from("personality_versions")
        .select(`
            id,
            version,
            message,
            created_at,
            profiles (
                nickname
            )
        `)
        .eq("personality_id", id)
        .order("version", {
            ascending: false
        });

    if (error) {
        throw error;
    }

    return data;
}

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
