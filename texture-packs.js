
/*
 SQUARE STACK - MULTI TEXTURE PACKS
 Pachete multiple, combinare si salvare
*/

const SS_ORIGINAL = BLOCK_MATERIALS.slice();

const SS_FILES = [
    {
        side: ["grass_block_side", "grass_side", "grass_block"],
        top: ["grass_block_top", "grass_top"],
        bottom: ["dirt"]
    },
    { all: ["dirt"] },
    { all: ["stone"] },
    {
        side: ["oak_log", "log_oak", "log"],
        top: ["oak_log_top", "log_oak_top", "log_top"]
    },
    { all: ["oak_leaves", "leaves_oak", "leaves"] },
    { all: ["sand"] },
    { all: ["coal_ore"] },
    { all: ["copper_ore"] },
    { all: ["iron_ore"] },
    { all: ["gold_ore"] },
    { all: ["diamond_ore"] },
    { all: ["oak_planks", "planks_oak", "planks"] },
    { all: ["cobblestone", "cobble"] },
    { all: ["snow", "snow_block"] }
];

const SS_DB = "SquareStackTexturePacks";
const SS_ACTIVE_KEY = "squareStackActiveTexturePacks";

let ssEnabled = [];
let ssVersion = 0;
let ssResources = {
    materials: new Set(),
    textures: new Set()
};

try {
    const saved = JSON.parse(
        localStorage.getItem(SS_ACTIVE_KEY) || "[]"
    );

    if (Array.isArray(saved)) {
        ssEnabled = saved.filter(
            name => typeof name === "string"
        );
    }
} catch (error) {
    console.warn(error);
}

function ssStatus(message) {
    const element = document.getElementById(
        "texture-pack-status"
    );

    if (element) element.textContent = message;

    console.log("Square Stack:", message);
}

function ssSaveSelection() {
    try {
        localStorage.setItem(
            SS_ACTIVE_KEY,
            JSON.stringify(ssEnabled)
        );
    } catch (error) {
        console.warn(error);
    }
}

/* ===================================
   SALVARE IN INDEXEDDB
   =================================== */

function ssDatabase(mode, action) {
    return new Promise((resolve, reject) => {
        const open = indexedDB.open(SS_DB, 1);

        open.onupgradeneeded = () => {
            const db = open.result;

            if (!db.objectStoreNames.contains("packs")) {
                db.createObjectStore("packs");
            }
        };

        open.onerror = () => reject(open.error);

        open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction("packs", mode);

            const request = action(
                tx.objectStore("packs")
            );

            let result;

            request.onsuccess = () => {
                result = request.result;
            };

            tx.oncomplete = () => {
                db.close();
                resolve(result);
            };

            tx.onerror = () => {
                db.close();
                reject(tx.error);
            };

            tx.onabort = () => {
                db.close();
                reject(tx.error || Error("Salvare anulata"));
            };
        };
    });
}

/* ===================================
   NUMELE TEXTURILOR
   =================================== */

function ssDefinition(type) {
    if (SS_FILES[type]) {
        return SS_FILES[type];
    }

    const name = BLOCK_TYPES[type]?.name || "";

    return {
        all: [
            name.toLowerCase().replace(
                /[^a-z0-9]+/g,
                "_"
            )
        ]
    };
}

/* ===================================
   CAUTARE PNG IN ZIP
   =================================== */

function ssFindImages(zip) {
    const images = new Map();
    const names = new Set();

    for (let i = 0; i < BLOCK_MATERIALS.length; i++) {
        const definition = ssDefinition(i);

        for (const aliases of Object.values(definition)) {
            for (const name of aliases) {
                names.add(name);
            }
        }
    }

    for (const entry of Object.values(zip.files)) {
        if (entry.dir) continue;

        const filename = entry.name
            .toLowerCase()
            .replace(/\\/g, "/");

        if (!filename.endsWith(".png")) continue;

        const name = filename
            .split("/")
            .pop()
            .replace(/\.png$/, "");

        if (!names.has(name)) continue;

        let priority = 0;

        if (
            /(?:^|\/)assets\/minecraft\/textures\/blocks?\//.test(
                filename
            )
        ) {
            priority = 4;
        } else if (
            /(?:^|\/)textures\/blocks?\//.test(filename)
        ) {
            priority = 3;
        } else if (
            /(?:^|\/)blocks?\//.test(filename)
        ) {
            priority = 2;
        } else if (filename === name + ".png") {
            priority = 1;
        }

        if (!priority) continue;

        const previous = images.get(name);

        if (!previous || previous.priority < priority) {
            images.set(name, { entry, priority });
        }
    }

    return images;
}

/* ===================================
   INCARCARE TEXTURA
   =================================== */

async function ssLoadImage(entry) {
    if (entry._data?.uncompressedSize > 8 * 1024 * 1024) {
        throw Error("Imagine prea mare");
    }

    const blob = await entry.async("blob");

    if (blob.size > 8 * 1024 * 1024) {
        throw Error("Imagine prea mare");
    }

    const url = URL.createObjectURL(blob);

    let texture;

    try {
        texture = await new Promise((resolve, reject) => {
            new THREE.TextureLoader().load(
                url,
                resolve,
                undefined,
                reject
            );
        });
    } finally {
        URL.revokeObjectURL(url);
    }

    const image = texture.image;

    if (
        !image ||
        image.width < 1 ||
        image.height < 1 ||
        image.width > 1024 ||
        image.height > 8192
    ) {
        texture.dispose();
        throw Error("Dimensiuni neacceptate");
    }

    // Pentru texturi animate folosim primul cadru.
    if (
        image.height > image.width &&
        image.height % image.width === 0
    ) {
        const canvas = document.createElement("canvas");

        canvas.width = image.width;
        canvas.height = image.width;

        canvas.getContext("2d").drawImage(
            image,
            0, 0, image.width, image.width,
            0, 0, image.width, image.width
        );

        texture.dispose();
        texture = new THREE.CanvasTexture(canvas);
    }

    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;

    if (THREE.sRGBEncoding !== undefined) {
        texture.encoding = THREE.sRGBEncoding;
    }

    texture.needsUpdate = true;

    return texture;
}

async function ssGetTexture(index, aliases, cache, resources) {
    for (const alias of aliases || []) {
        const found = index.get(alias);

        if (!found) continue;

        const entry = found.entry;

        if (!cache.has(entry.name)) {
            const loading = ssLoadImage(entry)
                .then(texture => {
                    resources.textures.add(texture);
                    return texture;
                })
                .catch(error => {
                    console.warn(
                        "Textura ignorata:",
                        entry.name,
                        error.message
                    );

                    return null;
                });

            cache.set(entry.name, loading);
        }

        const texture = await cache.get(entry.name);

        if (texture) return texture;
    }

    return null;
}

/* ===================================
   MATERIALE 3D
   =================================== */

function ssMaterial(texture, type, resources) {
    const material = new THREE.MeshLambertMaterial({
        map: texture,
        color: 0xffffff,
        transparent: type === 4,
        alphaTest: type === 4 ? 0.5 : 0
    });

    resources.materials.add(material);

    return material;
}

function ssDispose(resources) {
    for (const material of resources.materials) {
        material.dispose();
    }

    for (const texture of resources.textures) {
        texture.dispose();
    }
}

/* ===================================
   ACTUALIZARE LUME 3D
   =================================== */

function ssRefreshWorld() {
    if (
        typeof WORLD_CHUNKS === "undefined" ||
        typeof BLOCK_GEOMETRY === "undefined"
    ) {
        return;
    }

    for (const chunk of WORLD_CHUNKS.values()) {
        chunk.traverse(object => {
            if (!object.isMesh) return;
            if (object.geometry !== BLOCK_GEOMETRY) return;

            const type = object.userData.type;

            if (
                Number.isInteger(type) &&
                BLOCK_MATERIALS[type]
            ) {
                object.material = BLOCK_MATERIALS[type];
            }
        });
    }
}

/* ===================================
   COMBINARE TEXTURE PACKS
   =================================== */

async function ssApplyPacks() {
    const version = ++ssVersion;

    const next = {
        materials: new Set(),
        textures: new Set(),
        mapping: SS_ORIGINAL.slice()
    };

    try {
        if (
            ssEnabled.length &&
            typeof JSZip === "undefined"
        ) {
            throw Error("Biblioteca JSZip nu este incarcata");
        }

        const changed = new Set();

        // Primul pachet = baza.
        // Ultimul activat = prioritate mai mare.

        for (const name of ssEnabled) {
            if (version !== ssVersion) {
                ssDispose(next);
                return;
            }

            const stored = await ssDatabase(
                "readonly",
                store => store.get(name)
            );

            if (!stored?.data) continue;

            const zip = await JSZip.loadAsync(stored.data);
            const index = ssFindImages(zip);
            const cache = new Map();

            for (
                let type = 0;
                type < BLOCK_MATERIALS.length;
                type++
            ) {
                const definition = ssDefinition(type);

                if (definition.all) {
                    const texture = await ssGetTexture(
                        index,
                        definition.all,
                        cache,
                        next
                    );

                    if (texture) {
                        next.mapping[type] = ssMaterial(
                            texture,
                            type,
                            next
                        );

                        changed.add(type);
                    }

                    continue;
                }

                const side = await ssGetTexture(
                    index,
                    definition.side,
                    cache,
                    next
                );

                const top = await ssGetTexture(
                    index,
                    definition.top,
                    cache,
                    next
                );

                const bottom = await ssGetTexture(
                    index,
                    definition.bottom,
                    cache,
                    next
                );

                if (!side && !top && !bottom) {
                    continue;
                }

                const previous = next.mapping[type];

                const faces = Array.isArray(previous)
                    ? previous.slice()
                    : Array(6).fill(previous);

                // Dreapta, stanga, sus, jos,
                // fata si spate.

                if (side) {
                    const material = ssMaterial(
                        side,
                        type,
                        next
                    );

                    for (const face of [0, 1, 4, 5]) {
                        faces[face] = material;
                    }
                }

                if (top) {
                    faces[2] = ssMaterial(top, type, next);
                }

                if (bottom) {
                    faces[3] = ssMaterial(
                        bottom,
                        type,
                        next
                    );
                }

                next.mapping[type] = faces;
                changed.add(type);
            }
        }

        if (version !== ssVersion) {
            ssDispose(next);
            return;
        }

        for (
            let i = 0;
            i < BLOCK_MATERIALS.length;
            i++
        ) {
            BLOCK_MATERIALS[i] = next.mapping[i];
        }

        ssRefreshWorld();

        const previous = ssResources;
        ssResources = next;

        ssDispose(previous);

        if (ssEnabled.length) {
            ssStatus(
                ssEnabled.length +
                " pachet(e) active. " +
                changed.size + "/" +
                BLOCK_MATERIALS.length +
                " tipuri de blocuri modificate."
            );
        } else {
            ssStatus("Texturile originale sunt active.");
        }

    } catch (error) {
        ssDispose(next);

        if (version === ssVersion) {
            ssStatus("Eroare: " + error.message);
        }
    }
}

/* ===================================
   LISTA PACHETELOR
   =================================== */

async function ssShowPackList() {
    const list = document.getElementById(
        "texture-pack-list"
    );

    if (!list) return;

    const names = (
        await ssDatabase(
            "readonly",
            store => store.getAllKeys()
        )
    )
        .filter(name => name !== "installed")
        .sort();

    list.replaceChildren();

    if (!names.length) {
        list.textContent = "Nu ai pachete instalate.";
        return;
    }

    const info = document.createElement("p");

    info.textContent =
        "Bifeaza pachetele dorite. " +
        "Ultimul activat are prioritate.";

    list.append(info);

    for (const name of names) {
        const row = document.createElement("div");

        row.style.cssText =
            "display:flex;align-items:center;" +
            "gap:8px;margin:8px 0;flex-wrap:wrap";

        const label = document.createElement("label");
        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = ssEnabled.includes(name);

        checkbox.onchange = async () => {
            ssEnabled = ssEnabled.filter(
                item => item !== name
            );

            if (checkbox.checked) {
                ssEnabled.push(name);
            }

            ssSaveSelection();

            await ssApplyPacks();
            await ssShowPackList();
        };

        label.append(
            checkbox,
            document.createTextNode(" " + name)
        );

        const remove = document.createElement("button");

        remove.type = "button";
        remove.textContent = "Sterge";

        remove.onclick = async () => {
            if (!confirm("Stergi " + name + "?")) {
                return;
            }

            await ssDatabase(
                "readwrite",
                store => store.delete(name)
            );

            ssEnabled = ssEnabled.filter(
                item => item !== name
            );

            ssSaveSelection();

            await ssApplyPacks();
            await ssShowPackList();
        };

        row.append(label, remove);
        list.append(row);
    }
}

/* ===================================
   INSTALARE PACHET
   =================================== */

async function installTexturePack() {
    const file = document.getElementById(
        "texture-pack-file"
    )?.files?.[0];

    if (!file) {
        alert("Alege un Texture Pack!");
        return;
    }

    if (!/\.(zip|mcpack)$/i.test(file.name)) {
        alert("Alege un ZIP sau MCPACK!");
        return;
    }

    if (file.size > 60 * 1024 * 1024) {
        alert("Pachetul depaseste 60 MB!");
        return;
    }

    try {
        if (typeof JSZip === "undefined") {
            throw Error("JSZip nu este incarcat");
        }

        ssStatus("Se instaleaza " + file.name + "...");

        const data = await file.arrayBuffer();
        const zip = await JSZip.loadAsync(data);

        if (!ssFindImages(zip).size) {
            throw Error(
                "Nu am gasit texturi compatibile."
            );
        }

        await ssDatabase(
            "readwrite",
            store => store.put(
                { name: file.name, data },
                file.name
            )
        );

        ssEnabled = ssEnabled.filter(
            name => name !== file.name
        );

        ssEnabled.push(file.name);
        ssSaveSelection();

        await ssApplyPacks();
        await ssShowPackList();

    } catch (error) {
        ssStatus("Instalare esuata: " + error.message);
    }
}

/* ===================================
   RESTAURARE TEXTURI ORIGINALE
   =================================== */

async function resetTexturePack() {
    ssEnabled = [];
    ssSaveSelection();

    await ssApplyPacks();
    await ssShowPackList();
}

/* ===================================
   PORNIRE AUTOMATA
   =================================== */

/* ===================================
   TEXTURE PACK-URI PREINSTALATE
   =================================== */

const SS_BUILTIN_PACKS = [
    "textura1.zip",
    "textura2.zip"
];

// In aplicatia Windows textura este inclusa local in installer.
// In browser, daca fisierul local lipseste, folosim GitHub Releases.
const SS_BUILTIN_PACK_URLS = {
    "textura1.zip": "textura1.zip"
};
const SS_TEXTURE1_REMOTE_URL =
    "https://github.com/bogdansavitchi01-boop/square-stack-multiplayer/releases/download/v1.0.0/textura1.zip";

const SS_TEXTURA1_RELEASE_KEY = "squareStackTextura1Release";
const SS_TEXTURA1_RELEASE_VERSION = "v5";

async function ssInstallBuiltInPacks() {
    if (typeof JSZip === "undefined") return;

    const existingNames = await ssDatabase(
        "readonly",
        store => store.getAllKeys()
    );

    let addedAny = false;

    for (const filename of SS_BUILTIN_PACKS) {
        const remoteUpdateNeeded =
            filename === "textura1.zip" &&
            localStorage.getItem(SS_TEXTURA1_RELEASE_KEY) !== SS_TEXTURA1_RELEASE_VERSION;

        if (existingNames.includes(filename) && !remoteUpdateNeeded) continue;

        const candidates = filename === "textura1.zip"
            ? [SS_BUILTIN_PACK_URLS[filename], SS_TEXTURE1_REMOTE_URL]
            : [SS_BUILTIN_PACK_URLS[filename] || filename];

        let installed = false;
        let lastError = null;

        // Încearcă întâi fișierul inclus în EXE, apoi copia din GitHub.
        for (const url of candidates.filter(Boolean)) {
            try {
                const response = await fetch(url, { cache: "no-store" });
                if (!response.ok) {
                    throw Error("HTTP " + response.status);
                }

                const data = await response.arrayBuffer();
                const zip = await JSZip.loadAsync(data);
                const imageCount = ssFindImages(zip).size;

                if (!imageCount) {
                    throw Error("ZIP-ul nu conține imagini compatibile cu blocurile Square Stack");
                }

                await ssDatabase(
                    "readwrite",
                    store => store.put(
                        { name: filename, data },
                        filename
                    )
                );

                if (filename === "textura1.zip") {
                    localStorage.setItem(
                        SS_TEXTURA1_RELEASE_KEY,
                        SS_TEXTURA1_RELEASE_VERSION
                    );
                }

                if (!ssEnabled.includes(filename)) {
                    ssEnabled.push(filename);
                }

                console.log("Square Stack: " + filename + " instalat; " + imageCount + " imagini compatibile.");
                installed = true;
                addedAny = true;
                break;
            } catch (error) {
                lastError = error;
                console.warn("Sursa texturii nu a putut fi folosită:", url, error);
            }
        }

        if (!installed) {
            console.error("Nu s-a putut instala pachetul automat:", filename, lastError);
        }
    }

    if (addedAny) {
        ssSaveSelection();
    }
}
/* ===================================
   PORNIRE AUTOMATA
   =================================== */

async function ssStartTexturePacks() {
    try {
        // Pastreaza pachetul din modulul vechi.
        const old = await ssDatabase(
            "readonly",
            store => store.get("installed")
        );

        if (old?.name && old.data) {
            await ssDatabase(
                "readwrite",
                store => store.put(old, old.name)
            );

            await ssDatabase(
                "readwrite",
                store => store.delete("installed")
            );

            if (!ssEnabled.includes(old.name)) {
                ssEnabled.push(old.name);
            }

            ssSaveSelection();
        }

        // Instaleaza si activeaza automat textura1.zip si textura2.zip
        await ssInstallBuiltInPacks();

        const names = await ssDatabase(
            "readonly",
            store => store.getAllKeys()
        );

        ssEnabled = ssEnabled.filter(
            name => names.includes(name)
        );

        ssSaveSelection();

        await ssShowPackList();
        await ssApplyPacks();

    } catch (error) {
        ssStatus(
            "Nu se pot incarca pachetele: " +
            error.message
        );
    }
}

ssStartTexturePacks();

console.log("Square Stack Multi Texture Packs activ!");
