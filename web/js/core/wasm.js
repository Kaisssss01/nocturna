let core = null;

export async function initializeCore() {
    if (core) {
        return core;
    }

    const { default: createNocturnaCore } =
        await import("../../wasm/nocturna.js");

    core = await createNocturnaCore();

    console.log("[Nocturna] WASM initialized");
    console.log("[Nocturna]", core.getEngineName());
    console.log("[Nocturna]", core.getEngineVersion());

    return core;
}

export function getCore() {
    if (!core) {
        throw new Error("Nocturna Core is not initialized.");
    }

    return core;
}
