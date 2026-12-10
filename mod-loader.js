
/*
 SQUARE STACK MODLOADER 1.0
 Moduri ZIP cu JavaScript
 Motor: Three.js
*/

(() => {
    "use strict";

    const DB_NAME = "SquareStackModLoader";
    const STORE = "mods";
    const hooks = new Map();

    const Mods = {
        ready: Promise.resolve(),

        safeMode:
            new URLSearchParams(location.search)
                .get("mods") === "off",

        on(event, callback) {
            if (!hooks.has(event)) {
                hooks.set(event, []);
            }

            hooks.get(event).push(callback);
        },

        emit(event, data = {}) {
            for (const callback of hooks.get(event) || []) {
                try {
                    callback(data);
                } catch (error) {
                    console.error("Eroare mod:", error);
                }
            }

            return data;
        },

        addPanelItem(element) {
            return addModPanelItem(element);
        },

        patch(functionName, makeReplacement) {
            const original = window[functionName];

            if (typeof original !== "function") {
                throw Error(
                    "Funcția nu există: " + functionName
                );
            }

            const replacement = makeReplacement(original);

            if (typeof replacement !== "function") {
                throw Error("Patch invalid");
            }

            window[functionName] = replacement;
        }
    };

    window.SquareStackMods = Mods;

    function status(message) {
        const element = document.getElementById(
            "mod-pack-status"
        );

        if (element) element.textContent = message;

        console.log("Square Stack Mods:", message);
    }

    function ensureModToolsPanel() {
        const screen = document.getElementById("game-screen");
        const controls = document.getElementById("top-controls");
        if (!screen || !controls) return null;
        let panel = document.getElementById("square-stack-mod-tools-panel");
        if (!panel) {
            panel = document.createElement("div");
            panel.id = "square-stack-mod-tools-panel";
            panel.setAttribute("aria-label", "Acțiuni pentru moduri");
            panel.style.cssText = "position:fixed;top:64px;right:10px;z-index:10000;display:none;grid-template-columns:repeat(3,minmax(74px,86px));grid-auto-rows:84px;gap:6px;padding:10px;width:max-content;max-width:calc(100vw - 20px);max-height:70vh;overflow:auto;background-color:#8b8b8b;background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.06) 0 3px,transparent 3px 7px),repeating-linear-gradient(90deg,rgba(0,0,0,.06) 0 4px,transparent 4px 8px);border:4px solid #454545;border-top-color:#d4d4d4;border-left-color:#d4d4d4;border-radius:2px;box-shadow:0 8px 24px #0008";
            screen.appendChild(panel);
        }
        let toggle = document.getElementById("square-stack-mod-tools-toggle");
        if (!toggle) {
            toggle = document.createElement("button");
            toggle.id = "square-stack-mod-tools-toggle";
            toggle.type = "button";
            toggle.textContent = "🧩 Moduri";
            toggle.setAttribute("aria-controls", panel.id);
            toggle.setAttribute("aria-expanded", "false");
            toggle.onclick = () => {
                const open = panel.style.display === "grid";
                panel.style.display = open ? "none" : "grid";
                toggle.setAttribute("aria-expanded", String(!open));
            };
            controls.appendChild(toggle);
        }
        return panel;
    }

    function addModPanelItem(element) {
        if (!element || !element.nodeType) return false;
        const panel = ensureModToolsPanel();
        if (!panel) return false;
        if (element.parentNode !== panel) panel.appendChild(element);
        element.style.setProperty("position", "relative", "important");
        element.style.setProperty("inset", "auto", "important");
        element.style.setProperty("width", "100%", "important");
        element.style.setProperty("min-width", "0", "important");
        element.style.setProperty("margin", "0", "important");
        element.style.setProperty("box-sizing", "border-box", "important");
        element.style.setProperty("display", "flex", "important");
        element.style.setProperty("flex-direction", "column", "important");
        element.style.setProperty("align-items", "center", "important");
        element.style.setProperty("justify-content", "center", "important");
        element.style.setProperty("height", "84px", "important");
        element.style.setProperty("min-height", "76px", "important");
        element.style.setProperty("padding", "4px", "important");
        element.style.setProperty("text-align", "center", "important");
        element.style.setProperty("white-space", "normal", "important");
        element.style.setProperty("overflow-wrap", "anywhere", "important");
        element.style.setProperty("font-size", "12px", "important");
        element.style.setProperty("color", "white", "important");
        element.style.setProperty("text-shadow", "1px 1px #222, -1px -1px #333", "important");
        element.style.setProperty("background-color", "#707070", "important");
        element.style.setProperty("border", "2px solid #4c4c4c", "important");
        element.style.setProperty("border-top-color", "#c4c4c4", "important");
        element.style.setProperty("border-left-color", "#c4c4c4", "important");
        element.style.setProperty("box-shadow", "inset 2px 2px #aaa, inset -2px -2px #444", "important");
        const tiles = {
            "ss-food-plus-eat": ["Mănâncă un măr (+2 foame). Stocul se păstrează în lumea curentă.", "linear-gradient(135deg,transparent 35%,#65a849 35% 48%,transparent 48%),repeating-linear-gradient(0deg,#852828 0 10px,#a33d3d 10px 20px)"],
            "ss-survival-plus-status": ["Vieți, sănătate și foame. Funcționează în Survival.", "repeating-linear-gradient(0deg,#633535 0 9px,#754545 9px 18px),repeating-linear-gradient(90deg,transparent 0 10px,#2223 10px 20px)"],
            "ss-creative-plus-toggle": ["Comută între modurile Creative și Survival.", "repeating-linear-gradient(0deg,#343e85 0 10px,#4959a6 10px 20px),repeating-linear-gradient(90deg,transparent 0 10px,#aaa2 10px 20px)"],
            "ss-farming-plus-plant": ["Plantează un copac din lemn și frunze lângă jucător.", "repeating-linear-gradient(0deg,#42652e 0 10px,#557d37 10px 20px),repeating-linear-gradient(90deg,transparent 0 10px,#2223 10px 20px)"],
            "ss-magic-plus-home": ["Teleportează la centru; apasă din nou pentru a reveni.", "repeating-linear-gradient(0deg,#49306e 0 10px,#62428a 10px 20px),repeating-linear-gradient(90deg,transparent 0 10px,#ddd2 10px 20px)"],
            "ss-technology-plus-coords": ["Coordonate curente și distanța până la reper.", "repeating-linear-gradient(0deg,#344f5b 0 10px,#496c79 10px 20px),repeating-linear-gradient(90deg,transparent 0 10px,#ddd2 10px 20px)"],
            "ss-technology-plus-waypoint": ["Salvează sau șterge reperul de navigare.", "repeating-linear-gradient(0deg,#4b5557 0 10px,#687477 10px 20px),repeating-linear-gradient(90deg,transparent 0 10px,#ddd2 10px 20px)"]
        };
        const tile = tiles[element.id];
        if (tile) {
            element.title = tile[0];
            element.setAttribute("aria-label", tile[0]);
            element.style.setProperty("background-image", tile[1], "important");
        }
        return true;
    }

    function addMultiplayerChatTile() {
        if (document.getElementById("ss-multiplayer-chat")) return;
        const button = document.createElement("button");
        button.id = "ss-multiplayer-chat";
        button.type = "button";
        button.textContent = "💬 Chat";
        button.title = "Deschide chatul jucătorilor din lumea curentă.";
        button.setAttribute("aria-label", button.title);
        button.style.setProperty("background-image", "repeating-linear-gradient(0deg,#51452f 0 10px,#73603d 10px 20px),repeating-linear-gradient(90deg,transparent 0 10px,#fff2 10px 20px)", "important");
        button.onclick = () => window.SquareStackChat?.toggle();
        addModPanelItem(button);
    }

    addMultiplayerChatTile();

    // SALVAREA MODURILOR

    function openDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);

            request.onupgradeneeded = () => {
                const db = request.result;

                if (!db.objectStoreNames.contains(STORE)) {
                    db.createObjectStore(STORE, {
                        keyPath: "id"
                    });
                }
            };

            request.onsuccess = () => {
                resolve(request.result);
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }

    async function databaseAction(mode, action) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE, mode);
            const request = action(
                tx.objectStore(STORE)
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
                reject(tx.error);
            };
        });
    }

    function allMods() {
        return databaseAction(
            "readonly",
            store => store.getAll()
        );
    }

    function saveMod(mod) {
        return databaseAction(
            "readwrite",
            store => store.put(mod)
        );
    }

    function removeMod(id) {
        return databaseAction(
            "readwrite",
            store => store.delete(id)
        );
    }

    // CITIREA MOD.JSON

    async function readManifest(zip) {
        const file = zip.file("mod.json");

        if (!file) {
            throw Error("Lipsește mod.json");
        }

        const manifest = JSON.parse(
            await file.async("string")
        );

        if (
            typeof manifest.id !== "string" ||
            !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(
                manifest.id
            )
        ) {
            throw Error("ID de mod invalid");
        }

        if (
            typeof manifest.name !== "string" ||
            !manifest.name.trim()
        ) {
            throw Error("Nume de mod invalid");
        }

        const main = manifest.main || "mod.js";

        if (
            typeof main !== "string" ||
            !/^[a-zA-Z0-9_./-]+\.js$/.test(main) ||
            main.startsWith("/") ||
            main.split("/").includes("..")
        ) {
            throw Error("Cale JavaScript invalidă");
        }

        if (!zip.file(main)) {
            throw Error("Lipsește " + main);
        }

        return {
            id: manifest.id,
            name: manifest.name.slice(0, 100),
            version: String(manifest.version || "1.0"),
            description: typeof manifest.description === "string" ? manifest.description.slice(0, 240) : "",
            main
        };
    }

    // EXECUTAREA CODULUI MODULUI

    function executeScript(source) {
        return new Promise((resolve, reject) => {
            const blob = new Blob(
                [source],
                { type: "text/javascript" }
            );

            const url = URL.createObjectURL(blob);
            const script = document.createElement("script");

            script.src = url;

            script.onload = () => {
                URL.revokeObjectURL(url);
                script.remove();
                resolve();
            };

            script.onerror = () => {
                URL.revokeObjectURL(url);
                script.remove();
                reject(Error("Modul nu a putut porni"));
            };

            document.head.appendChild(script);
        });
    }

    async function loadEnabledMods() {
        if (Mods.safeMode) return { loaded: 0, errors: [] };
        if (typeof JSZip === "undefined") return { loaded: 0, errors: ["Biblioteca JSZip lipsește"] };

        const installed = await allMods();
        let loaded = 0;
        const errors = [];
        for (const pack of installed) {
            if (!pack.enabled) continue;
            try {
                const zip = await JSZip.loadAsync(pack.bytes);
                const manifest = await readManifest(zip);
                if (manifest.id !== pack.id) throw Error("ID-ul nu corespunde");
                const source = await zip.file(manifest.main).async("string");
                if (source.length > 512 * 1024) throw Error("Script prea mare");
                await executeScript(source);
                loaded++;
            } catch (error) {
                const message = error && error.message ? error.message : String(error);
                errors.push(pack.name + ": " + message);
                console.error("Modul " + pack.id, error);
            }
        }
        return { loaded, errors };
    }

    // MENIUL MODURILOR

    async function renderModList() {
        const container = document.getElementById(
            "mod-pack-list"
        );

        if (!container) return;

        container.replaceChildren();

        const installed = await allMods();

        if (!installed.length) {
            container.textContent =
                "Nu ai moduri instalate.";
            return;
        }

        for (const pack of installed) {
            const row = document.createElement("div");

            row.style.cssText =
                "display:flex;gap:10px;" +
                "align-items:flex-start;margin:10px 0;padding:10px;" +
                "border:1px solid rgba(255,255,255,.18);border-radius:8px";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = !!pack.enabled;

            checkbox.onchange = async () => {
                if (
                    checkbox.checked &&
                    !confirm(
                        "Modurile JavaScript pot accesa " +
                        "datele jocului. Activează numai " +
                        "moduri de încredere. Continui?"
                    )
                ) {
                    checkbox.checked = false;
                    return;
                }

                pack.enabled = checkbox.checked;

                await saveMod(pack);

                status(
                    "Modificare salvată. " +
                    "Apasă F5 pentru aplicare."
                );
            };

            const details = document.createElement("div");
            details.style.cssText = "display:flex;flex-direction:column;gap:3px;flex:1";
            const name = document.createElement("strong");
            name.textContent = pack.name + " (" + pack.version + ")";
            const description = document.createElement("span");
            description.textContent = pack.description || "Pachet de mod pentru Square Stack.";
            description.style.cssText = "font-size:.9em;opacity:.82";
            details.append(name, description);

            const remove = document.createElement("button");
            remove.textContent = "Șterge";

            remove.onclick = async () => {
                if (!confirm("Ștergi " + pack.name + "?")) {
                    return;
                }

                await removeMod(pack.id);
                await renderModList();

                status(
                    "Mod șters. Apasă F5 pentru " +
                    "a elimina efectele."
                );
            };

            row.append(checkbox, details, remove);
            container.appendChild(row);
        }
    }

    window.renderSquareStackModList = renderModList;

    // INSTALAREA UNUI MOD ZIP

    window.installSquareStackMod = async function () {
        const file = document.getElementById(
            "mod-pack-file"
        )?.files?.[0];

        if (!file) {
            status("Alege un ZIP!");
            return;
        }

        if (!file.name.toLowerCase().endsWith(".zip")) {
            status("Modul trebuie să fie ZIP.");
            return;
        }

        if (file.size > 80 * 1024 * 1024) {
            status("ZIP prea mare. Maxim 80 MB.");
            return;
        }

        if (typeof JSZip === "undefined") {
            status("JSZip nu este încărcat.");
            return;
        }

        try {
            const bytes = await file.arrayBuffer();
            const zip = await JSZip.loadAsync(bytes);
            const manifest = await readManifest(zip);

            const approved = confirm(
                "Instalezi " + manifest.name + "?\n\n" +
                "Acest mod poate modifica jocul și " +
                "accesa datele site-ului.\n" +
                "Instalează numai moduri de încredere."
            );

            if (!approved) return;

            await saveMod({
                id: manifest.id,
                name: manifest.name,
                version: manifest.version,
                description: manifest.description,
                bytes,
                enabled: true
            });

            await renderModList();

            status(
                manifest.name +
                " instalat! Salvează lumea și apasă F5."
            );

        } catch (error) {
            status("Eroare: " + error.message);
        }
    };

    // CONECTARE LA MAIN.JS

    if (typeof window.startWorld === "function") {
        const original = window.startWorld;

        window.startWorld = async function (...args) {
            await Mods.ready;

            const result = await original.apply(this, args);

            Mods.emit("worldStart", {
                world: args[0],
                scene,
                camera,
                player
            });

            return result;
        };
    }

    if (typeof window.updatePlayer === "function") {
        const original = window.updatePlayer;

        window.updatePlayer = function (delta) {
            const result = original.call(this, delta);

            Mods.emit("tick", {
                delta,
                player,
                scene
            });

            return result;
        };
    }

    for (const name of [
        "jump",
        "mineBlock",
        "placeBlock"
    ]) {
        if (typeof window[name] !== "function") {
            continue;
        }

        const original = window[name];

        window[name] = function (...args) {
            const context = {
                args,
                cancel: false
            };

            Mods.emit("before:" + name, context);

            if (context.cancel) return;

            const result = original.apply(
                this,
                context.args
            );

            Mods.emit("after:" + name, {
                args: context.args,
                result
            });

            return result;
        };
    }

      // ==========================================
    // MODURI PREINSTALATE AUTOMAT
    // ==========================================

    const BUILTIN_MODS = [
        "animals-mod.zip",
        "Advanced_Building_1.0.zip",
        "Furniture_Plus_1.0.zip",
        "Electricity_1.0.zip",
        "Technology_1.0.zip",
        "Food_PLUS_1.0.zip",
        "Survival_PLUS_1.0.zip",
        "Creative_PLUS_1.0.zip",
        "Farming_PLUS_1.0.zip",
        "Magic_PLUS_1.0.zip",
        "Technology_PLUS_1.0.zip"
    ];

    async function installBuiltInMods() {
        if (typeof JSZip === "undefined") {
            return { installed: 0, errors: ["Biblioteca JSZip nu s-a încărcat"] };
        }
        let installedCount = 0;
        const errors = [];
        const knownIds = new Set((await allMods()).map(pack => pack.id));

        for (const filename of BUILTIN_MODS) {
            try {
                const url = new URL(filename, document.baseURI).href;
                const response = await fetch(url, { cache: "no-store" });
                if (!response.ok) throw Error("HTTP " + response.status + " la " + filename);
                const bytes = await response.arrayBuffer();
                if (!bytes.byteLength) throw Error("ZIP gol: " + filename);
                const zip = await JSZip.loadAsync(bytes);
                const manifest = await readManifest(zip);

                // Păstrăm instalările existente cu același ID.
                if (knownIds.has(manifest.id)) continue;

                await saveMod({
                    id: manifest.id,
                    name: manifest.name,
                    version: manifest.version,
                    description: manifest.description,
                    bytes,
                    enabled: true
                });
                knownIds.add(manifest.id);
                installedCount++;
                console.log("Square Stack: mod instalat:", manifest.name);
            } catch (error) {
                const message = error && error.message ? error.message : String(error);
                errors.push(filename + ": " + message);
                console.error("Eroare la instalarea automată:", filename, error);
            }
        }
        return { installed: installedCount, errors };
    }

    // PORNIRE

    Mods.ready = (async () => {
        try {
            const installResult = await installBuiltInMods();
            const loadResult = await loadEnabledMods();
            await renderModList();
            const problems = [...installResult.errors, ...loadResult.errors];
            if (problems.length) {
                status(installResult.installed + " pachete preinstalate noi; " +
                    loadResult.loaded + " mod(uri) încărcate. Probleme: " + problems.join(" | "));
            } else if (Mods.safeMode) {
                status("Mod sigur: modurile sunt instalate, dar rămân oprite.");
            } else {
                status(installResult.installed + " pachete preinstalate noi; " +
                    loadResult.loaded + " mod(uri) încărcate.");
            }
        } catch (error) {
            console.error(error);
            status("Eroare ModLoader: " + (error && error.message ? error.message : String(error)));
        }
    })();

    console.log("Square Stack ModLoader activ!");
})();
