export const app = document.getElementById("app");

export function escapeHTML(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

export function notify(message, type = "") {
    const element = document.createElement("div");

    element.className = `notification ${type}`;
    element.textContent = message;

    document
        .getElementById("notifications")
        .append(element);

    setTimeout(() => {
        element.remove();
    }, 3500);
}

export function divider(symbol = "✦") {
    return `
        <div class="divider">
            ${escapeHTML(symbol)}
        </div>
    `;
}

export function formatDate(date) {
    return new Date(date).toLocaleString("ru-RU", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

export function portraitHTML(person) {
    const portrait = String(person.portrait || "");

    if (
        /^data:image\/(?:png|jpeg|webp);base64,/i.test(portrait)
    ) {
        return `
            <img
                src="${escapeHTML(portrait)}"
                alt="Портрет личности"
            >
        `;
    }

    return "◇";
}

export function pageHeader(title, route = "menu") {
    return `
        <div class="page-header">

            <button
                class="back-button"
                data-go="${route}"
            >
                ← Назад
            </button>

            <span class="muted">
                Архив Личностей
            </span>

        </div>

        <h1 class="page-title">
            ${escapeHTML(title)}
        </h1>

        ${divider()}
    `;
}

export function exportJSON(person) {
    const json = JSON.stringify(person, null, 4);

    const blob = new Blob([json], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        (person.name || "person")
            .replace(/[\\/:*?"<>|]/g, "_")
        + ".json";

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
