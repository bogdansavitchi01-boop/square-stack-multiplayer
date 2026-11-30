/* SQUARE STACK - TEXTURE PACKS
   Instalare ZIP, salvare locala si aplicare peste materialele jocului.
*/
(() => {
    "use strict";

    const DB_NAME = "SquareStackTexturePacks";
    const STORE = "packs";
    const originalMaps = Array.isArray(window.BLOCK_MATERIALS)
        ? BLOCK_MATERIALS.map(material => material.map || null)
        : [];
    const activeTextures = new Map();

    function status(message) {
        const el = document.getElementById("texture-pack-status");
        if (el) el.textContent = message;
    }

    function database() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = () => {
                if (!request.result.objectStoreNames.contains(STORE)) {
                    request.result.createObjectStore(STORE, { keyPath: "id" });
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async function dbAction(mode, action) {
        const db = await database();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE, mode);
            const request = action(tx.objectStore(STORE));
            let result;
            request.onsuccess = () => { result = request.result; };
            tx.oncomplete = () => { db.close(); resolve(result); };
            tx.onerror = () => { db.close(); reject(tx.error); };
            tx.onabort = () => { db.close(); reject(tx.error); };
        });
    }

    const getAll = () => dbAction("readonly", store => store.getAll());
    const save = pack => dbAction("readwrite", store => store.put(pack));
    const remove = id => dbAction("readwrite", store => store.delete(id));

    function normalize(value) {
        return value.toLowerCase()
            .replace(/\\.(png|jpg|jpeg|webp)$/i, "")
            .replace(/[^a-z0-9]/g, "");
    }

    function blockAliases(index) {
        const name = window.BLOCK_TYPES?.[index]?.name || "";
        const key = normalize(name);
        const aliases = [key];
        const known = {
            grass: ["grass", "grassblock", "grassblocktop"],
            dirt: ["dirt"],
            stone: ["stone"],
            oaklog: ["oaklog", "log", "logoak"],
            leaves: ["leaves", "oakleaves", "leavesoak"],
            sand: ["sand"],
            coalore: ["coalore"],
            copperore: ["copperore"],
            ironore: ["ironore"],
            goldore: ["goldore"],
            diamondore: ["diamondore"],
            oakplanks: ["oakplanks", "planks", "planksoak"],
            cobblestone: ["cobblestone", "cobble"],
            snow: ["snow", "snowblock"]
        };
        return [...new Set([...aliases, ...(known[key] || [])])];
    }

    async function loadTexture(blob) {
        const url = URL.createObjectURL(blob);
        try {
            const texture = await new Promise((resolve, reject) => {
                new THREE.TextureLoader().load(url, resolve, undefined, reject);
            });
            texture.magFilter = THREE.NearestFilter;
            texture.minFilter = THREE.NearestFilter;
            if ("colorSpace" in texture) texture.colorSpace = THREE.SRGBColorSpace;
            return texture;
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    async function applyPacks() {
        if (!window.BLOCK_MATERIALS || typeof JSZip === "undefined") return;
        const packs = await getAll();
        const chosen = new Map();

        for (const pack of packs) {
            if (!pack.enabled) continue;
            for (const file of pack.files || []) {
                const filename = file.name.split("/").pop();
                const key = normalize(filename);
                for (let i = 0; i < BLOCK_MATERIALS.length; i++) {
                    if (blockAliases(i).some(alias => key === alias || key.startsWith(alias))) {
                        chosen.set(i, file.blob);
                    }
                }
            }
        }

        for (let i = 0; i < BLOCK_MATERIALS.length; i++) {
            const material = BLOCK_MATERIALS[i];
            if (!material) continue;
            const blob = chosen.get(i);
            if (!blob) {
                if (originalMaps[i] && material.map !== originalMaps[i]) {
                    material.map?.dispose?.();
                    material.map = originalMaps[i];
                    material.needsUpdate = true;
                }
                continue;
            }
            const texture = await loadTexture(blob);
            material.map?.dispose?.();
            material.map = texture;
            material.needsUpdate = true;
        }
        refreshWorld();
    }

    function refreshWorld() {
        if (!window.WORLD_SCENE || !window.WORLD_CHUNKS) return;
        for (const group of WORLD_CHUNKS.values()) {
            group.traverse(object => {
                if (object.isMesh) object.material.needsUpdate = true;
            });
        }
    }

    async function showPackList() {
        const container = document.getElementById("texture-pack-list");
        if (!container) return;
        container.replaceChildren();
        const packs = await getAll();
        if (!packs.length) {
            container.textContent = "Nu ai instalat niciun Texture Pack.";
            return;
        }
        for (const pack of packs) {
            const row = document.createElement("div");
            row.style.cssText = "display:flex;align-items:center;gap:8px;margin:8px 0;flex-wrap:wrap";
            const toggle = document.createElement("input");
            toggle.type = "checkbox";
            toggle.checked = !!pack.enabled;
            toggle.setAttribute("aria-label", "Activează " + pack.name);
            toggle.onchange = async () => {
                pack.enabled = toggle.checked;
                await save(pack);
                await applyPacks();
                status("Setările pentru " + pack.name + " au fost salvate.");
            };
            const label = document.createElement("span");
            label.textContent = pack.name;
            const del = document.createElement("button");
            del.type = "button";
            del.textContent = "Șterge";
            del.onclick = async () => {
                if (!confirm("Ștergi texture pack-ul " + pack.name + "?")) return;
                await remove(pack.id);
                await showPackList();
                await applyPacks();
                status("Texture Pack șters.");
            };
            row.append(toggle, label, del);
            container.appendChild(row);
        }
    }

    window.installTexturePack = async function () {
        const input = document.getElementById("texture-pack-file");
        const file = input?.files?.[0];
        if (!file) return status("Alege un fișier ZIP.");
        if (!file.name.toLowerCase().endsWith(".zip")) return status("Texture Pack-ul trebuie să fie ZIP.");
        if (file.size > 80 * 1024 * 1024) return status("Fișierul depășește limita de 80 MB.");
        if (typeof JSZip === "undefined") return status("Biblioteca ZIP nu s-a încărcat.");

        try {
            status("Se verifică " + file.name + "...");
            const zip = await JSZip.loadAsync(await file.arrayBuffer());
            const files = [];
            for (const entry of Object.values(zip.files)) {
                if (entry.dir || !/\.(png|jpg|jpeg|webp)$/i.test(entry.name)) continue;
                const blob = await entry.async("blob");
                if (blob.size) files.push({ name: entry.name, blob });
            }
            if (!files.length) return status("Nu am găsit imagini PNG/JPG în ZIP.");
            const pack = {
                id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
                name: file.name.replace(/\.zip$/i, ""),
                enabled: true,
                files
            };
            await save(pack);
            await applyPacks();
            await showPackList();
            status("Texture Pack instalat: " + files.length + " imagini găsite.");
            input.value = "";
        } catch (error) {
            console.error("Square Stack Texture Packs:", error);
            status("Eroare la instalare: " + error.message);
        }
    };

    window.resetTexturePack = async function () {
        try {
            for (const pack of await getAll()) await remove(pack.id);
            await applyPacks();
            await showPackList();
            status("Texturile originale sunt active.");
        } catch (error) {
            status("Nu am putut reseta texturile: " + error.message);
        }
    };

    document.addEventListener("DOMContentLoaded", async () => {
        try {
            await applyPacks();
            await showPackList();
        } catch (error) {
            console.error("Square Stack Texture Packs:", error);
            status("Texture Packs: " + error.message);
        }
    });

    console.log("Square Stack Texture Packs activ.");
})();