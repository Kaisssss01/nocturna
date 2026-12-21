const DATABASE_NAME = "PersonalityArchive";
const DATABASE_VERSION = 1;

let connection = null;

export function openDatabase() {
    if (connection) {
        return Promise.resolve(connection);
    }

    return new Promise((resolve, reject) => {
        const request = indexedDB.open(
            DATABASE_NAME,
            DATABASE_VERSION
        );

        request.onupgradeneeded = () => {
            const db = request.result;

            if (!db.objectStoreNames.contains("persons")) {
                db.createObjectStore("persons", {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = () => {
            connection = request.result;
            resolve(connection);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

async function transaction(mode, operation) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
        const tx = db.transaction("persons", mode);

        const store = tx.objectStore("persons");

        const request = operation(store);

        tx.oncomplete = () => {
            resolve(request.result);
        };

        tx.onabort = () => {
            reject(tx.error || new Error("Ошибка сохранения"));
        };

        tx.onerror = () => {
            reject(tx.error);
        };
    });
}

export function getPersons() {
    return transaction(
        "readonly",
        store => store.getAll()
    );
}

export function getPerson(id) {
    return transaction(
        "readonly",
        store => store.get(id)
    );
}

export function savePerson(person) {
    return transaction(
        "readwrite",
        store => store.put(person)
    );
}

export function deletePerson(id) {
    return transaction(
        "readwrite",
        store => store.delete(id)
    );
}

export function createId() {
    const bytes = crypto.getRandomValues(
        new Uint8Array(16)
    );

    return Array.from(
        bytes,
        value => value.toString(16).padStart(2, "0")
    ).join("");
}
