// ==========================================
// 2016CRAFT - INVENTORY.JS
// PARTEA 5 - INVENTARUL
// ==========================================

const SQUARE_CAR_ITEM_TYPE = 9001;
const SQUARE_BUCKET_EMPTY = 9002;
const SQUARE_BUCKET_WATER = 9003;
const SQUARE_BOAT_ITEM = 9004;

// Numărul de locuri rapide
const HOTBAR_SIZE = 9;

// Modul de joc
let INVENTORY_GAME_MODE = "creative";

// Blocul selectat
let SELECTED_SLOT = 0;

// Inventarul
let PLAYER_INVENTORY = [];

// Numele blocurilor
const INVENTORY_BLOCK_NAMES = [
    "Iarbă",
    "Pământ",
    "Piatră",
    "Lemn",
    "Frunze",
    "Nisip",
    "Cărbune",
    "Cupru",
    "Fier",
    "Aur",
    "Diamant",
    "Scânduri",
    "Piatră spartă",
    "Zăpadă"
];

// Simbolurile blocurilor
const INVENTORY_BLOCK_ICONS = [
    "🟩",
    "🟫",
    "🪨",
    "🪵",
    "🍃",
    "🏖️",
    "⚫",
    "🟠",
    "⚪",
    "🟡",
    "💎",
    "🪵",
    "🧱",
    "❄️"
];


INVENTORY_BLOCK_NAMES[SQUARE_CAR_ITEM_TYPE] = "Mașină";
INVENTORY_BLOCK_ICONS[SQUARE_CAR_ITEM_TYPE] = "🚗";
INVENTORY_BLOCK_NAMES[SQUARE_BUCKET_EMPTY] = "Găleată";
INVENTORY_BLOCK_ICONS[SQUARE_BUCKET_EMPTY] = "🪣";
INVENTORY_BLOCK_NAMES[SQUARE_BUCKET_WATER] = "Găleată cu apă";
INVENTORY_BLOCK_ICONS[SQUARE_BUCKET_WATER] = "🪣💧";
INVENTORY_BLOCK_NAMES[SQUARE_BOAT_ITEM] = "Barcă";
INVENTORY_BLOCK_ICONS[SQUARE_BOAT_ITEM] = "🛶";

function createSquareStackStarterInventory(mode) {
    if (mode === "creative") {
        return [
            ...[0, 1, 2, 3, 4].map(type => ({ type, count: Infinity })),
            { type: SQUARE_BUCKET_EMPTY, count: Infinity },
            { type: SQUARE_BUCKET_WATER, count: Infinity },
            { type: SQUARE_BOAT_ITEM, count: Infinity },
            { type: SQUARE_CAR_ITEM_TYPE, count: Infinity }
        ];
    }
    const items = Array.from({ length: HOTBAR_SIZE }, () => ({ type: -1, count: 0 }));
    items[0] = { type: SQUARE_BUCKET_EMPTY, count: 1 };
    items[1] = { type: SQUARE_BOAT_ITEM, count: 1 };
    items[2] = { type: SQUARE_CAR_ITEM_TYPE, count: 1 };
    return items;
}

// ==========================================
// CREAREA INVENTARULUI
// ==========================================

function initializeInventory(mode = "creative") {

    INVENTORY_GAME_MODE = mode;

    PLAYER_INVENTORY = createSquareStackStarterInventory(mode);
    SELECTED_SLOT = 0;

    renderInventory();
    updateGameModeButton();

    console.log("Square Stack: inventarul este pregătit!");
}


// Schimbarea modului de joc, inclusiv în multiplayer.
// Modul este personal fiecărui jucător.
function setInventoryGameMode(mode) {
    if (mode !== "creative" && mode !== "survival") return;

    INVENTORY_GAME_MODE = mode;
    SELECTED_SLOT = 0;

    PLAYER_INVENTORY = createSquareStackStarterInventory(mode);

    renderInventory();
    if (typeof renderFullInventory === "function" &&
        document.getElementById("square-inventory-overlay")) {
        renderFullInventory();
    }
    updateGameModeButton();
    saveInventorySnapshot();
    if (typeof ssSetModeUI === "function") ssSetModeUI(INVENTORY_GAME_MODE);
}

function toggleGameMode() {
    setInventoryGameMode(
        INVENTORY_GAME_MODE === "creative" ? "survival" : "creative"
    );
}

function updateGameModeButton() {
    const button = document.getElementById("game-mode-toggle");
    if (!button) return;
    button.textContent = INVENTORY_GAME_MODE === "creative"
        ? "🎨 Creative"
        : "⛏️ Survival";
    button.title = "Schimbă modul de joc";
    if (typeof ssSetModeUI === "function") ssSetModeUI(INVENTORY_GAME_MODE);
}

// ==========================================
// AFIȘAREA INVENTARULUI
// ==========================================

function renderInventory() {

    const container = document.getElementById("inventory");

    if (!container) {
        return;
    }

    container.innerHTML = "";

    for (let i = 0; i < HOTBAR_SIZE; i++) {

        const item = PLAYER_INVENTORY[i];

        const button = document.createElement("button");

        button.className = "inventory-slot";

        if (i === SELECTED_SLOT) {
            button.classList.add("active");
        }

        if (item && item.type >= 0) {

            const icon = (window.SS_CRAFT_ITEMS && window.SS_CRAFT_ITEMS[item.type] && window.SS_CRAFT_ITEMS[item.type].icon) || INVENTORY_BLOCK_ICONS[item.type] || "🧱";

            const amount =
                item.count === Infinity
                    ? "∞"
                    : item.count;

            button.innerHTML = `
                <span>${icon}</span>
                <small>${amount}</small>
            `;

            button.title = (window.SS_CRAFT_ITEMS && window.SS_CRAFT_ITEMS[item.type] && window.SS_CRAFT_ITEMS[item.type].name) || INVENTORY_BLOCK_NAMES[item.type] || "Bloc";

        } else {

            button.textContent = " ";

        }

        button.onclick = function () {
            selectInventorySlot(i);
        };

        container.appendChild(button);
    }
}


// ==========================================
// SELECTAREA UNUI LOC
// ==========================================

function selectInventorySlot(index) {

    if (index < 0 || index >= HOTBAR_SIZE) {
        return;
    }

    SELECTED_SLOT = index;

    renderInventory();
    saveInventorySnapshot();
}


// ==========================================
// BLOCUL SELECTAT
// ==========================================

function getSelectedBlockType() {

    const item = PLAYER_INVENTORY[SELECTED_SLOT];

    if (!item || item.type < 0 || item.count <= 0) {
        return -1;
    }

    return item.type;
}


// ==========================================
// ADĂUGAREA RESURSELOR
// ==========================================

function addInventoryItem(type, amount = 1) {

    if (type < 0 || (type >= BLOCK_TYPES.length &&
        ![SQUARE_CAR_ITEM_TYPE, SQUARE_BUCKET_EMPTY, SQUARE_BUCKET_WATER, SQUARE_BOAT_ITEM].includes(type) &&
        !(window.SS_CRAFT_ITEMS && window.SS_CRAFT_ITEMS[type]))) {
        return false;
    }

    // În Creative resursele sunt nelimitate
    if (INVENTORY_GAME_MODE === "creative") {
        return true;
    }

    // Căutăm un loc cu același bloc
    for (const item of PLAYER_INVENTORY) {

        if (item.type === type) {

            item.count += amount;

            renderInventory();
            saveInventorySnapshot();

            return true;
        }
    }

    // Căutăm un loc gol
    for (const item of PLAYER_INVENTORY) {

        if (item.type === -1) {

            item.type = type;
            item.count = amount;

            renderInventory();
            saveInventorySnapshot();

            return true;
        }
    }

    // Inventarul este plin
    console.log("Inventarul este plin!");

    return false;
}


// ==========================================
// FOLOSIREA UNUI BLOC
// ==========================================

function useSelectedBlock() {

    const item = PLAYER_INVENTORY[SELECTED_SLOT];

    if (!item || item.type < 0 || item.count <= 0) {
        return false;
    }

    if (INVENTORY_GAME_MODE === "creative") {
        return true;
    }

    item.count--;

    if (item.count <= 0) {

        item.type = -1;
        item.count = 0;
    }

    renderInventory();
    saveInventorySnapshot();

    return true;
}


// ==========================================
// SCHIMBAREA BLOCULUI
// ==========================================

function nextInventorySlot() {

    SELECTED_SLOT++;

    if (SELECTED_SLOT >= HOTBAR_SIZE) {
        SELECTED_SLOT = 0;
    }

    renderInventory();
}

function previousInventorySlot() {

    SELECTED_SLOT--;

    if (SELECTED_SLOT < 0) {
        SELECTED_SLOT = HOTBAR_SIZE - 1;
    }

    renderInventory();
}


// Salvează imediat inventarul în datele lumii curente, fără să rescrie terenul.
function saveInventorySnapshot() {
    try {
        if (typeof currentWorldId === "undefined" || !currentWorldId ||
            typeof getWorlds !== "function" || typeof saveWorlds !== "function") {
            return false;
        }

        const worlds = getWorlds();
        const world = worlds.find(item => item.id === currentWorldId);
        if (!world) return false;

        if (!world.data || typeof world.data !== "object") {
            world.data = {};
        }

        world.data.inventory = exportInventoryData();
        saveWorlds(worlds);
        return true;
    } catch (error) {
        console.error("Square Stack: salvarea inventarului a eșuat.", error);
        return false;
    }
}

// ==========================================
// SALVAREA INVENTARULUI
// ==========================================

function exportInventoryData() {

    return {
        mode: INVENTORY_GAME_MODE,
        selectedSlot: SELECTED_SLOT,

        items: PLAYER_INVENTORY.map(item => ({
            type: item.type,

            // JSON nu poate salva Infinity direct
            count:
                item.count === Infinity
                    ? -1
                    : item.count
        }))
    };
}


// ==========================================
// ÎNCĂRCAREA INVENTARULUI
// ==========================================

function importInventoryData(data) {

    if (!data || !Array.isArray(data.items)) {
        return;
    }

    INVENTORY_GAME_MODE = data.mode || "creative";

    SELECTED_SLOT = Math.max(
        0,
        Math.min(HOTBAR_SIZE - 1, data.selectedSlot || 0)
    );

    PLAYER_INVENTORY = data.items.map(item => ({
        type: item.type,

        count:
            item.count === -1
                ? Infinity
                : item.count
    }));


    // Adăugăm obiectele noi în lumile Creative salvate
    if (INVENTORY_GAME_MODE === "creative") {

        for (let type = 0; type < BLOCK_TYPES.length; type++) {

            const exists = PLAYER_INVENTORY.some(
                item => item.type === type && item.count > 0
            );

            if (!exists) {
                const newItem = {
                    type: type,
                    count: Infinity
                };

                const emptySlot = PLAYER_INVENTORY.findIndex(
                    item => item.type < 0 || item.count <= 0
                );

                if (emptySlot >= 0) {
                    PLAYER_INVENTORY[emptySlot] = newItem;
                } else {
                    PLAYER_INVENTORY.push(newItem);
                }
            }
        }
    }


    // Păstrăm obiectele speciale accesibile în bara rapidă și în lumile salvate.
    const specialItems = INVENTORY_GAME_MODE === "creative"
        ? [SQUARE_BUCKET_EMPTY, SQUARE_BUCKET_WATER, SQUARE_BOAT_ITEM, SQUARE_CAR_ITEM_TYPE]
        : [SQUARE_BUCKET_EMPTY, SQUARE_BOAT_ITEM, SQUARE_CAR_ITEM_TYPE];

    const specialSlots = INVENTORY_GAME_MODE === "creative" ? [5, 6, 7, 8] : [0, 1, 2];
    specialItems.forEach((type, index) => {
        const existing = PLAYER_INVENTORY.find(item => item.type === type);
        if (existing) return;
        const slot = specialSlots[index];
        PLAYER_INVENTORY[slot] = {
            type,
            count: INVENTORY_GAME_MODE === "creative" ? Infinity : 1
        };
    });

    renderInventory();
}


// ==========================================
// INFORMAȚII DESPRE BLOC
// ==========================================

function getBlockName(type) {
    return (window.SS_CRAFT_ITEMS && window.SS_CRAFT_ITEMS[type] && window.SS_CRAFT_ITEMS[type].name) || INVENTORY_BLOCK_NAMES[type] || "Bloc necunoscut";
}

function getBlockIcon(type) {
    return (window.SS_CRAFT_ITEMS && window.SS_CRAFT_ITEMS[type] && window.SS_CRAFT_ITEMS[type].icon) || INVENTORY_BLOCK_ICONS[type] || "🧱";
}


// ==========================================
// MESAJ DE PORNIRE
// ==========================================

console.log("2016CRAFT: inventory.js încărcat!");


// INVENTAR COMPLET - SQUARE STACK

function isInventoryPanelOpen() {
    const panel = document.getElementById("square-inventory-overlay");
    return !!panel && panel.style.display !== "none";
}

function closeInventoryPanel() {
    const panel = document.getElementById("square-inventory-overlay");

    if (panel) {
        panel.style.display = "none";
    }
}

function createInventoryPanel() {
    let panel = document.getElementById("square-inventory-overlay");

    if (panel) return panel;

    panel = document.createElement("div");
    panel.id = "square-inventory-overlay";
    panel.style.display = "none";

    panel.innerHTML = `
        <div class="square-inventory-window">
            <div class="square-inventory-header">
                <strong>🎒 Inventar</strong>
                <button id="square-inventory-close" type="button">✕</button>
            </div>
            <p>Alege un bloc pentru construire:</p>
            <div class="square-inventory-tabs" id="square-inventory-tabs" style="display:flex !important; visibility:visible !important;">
                <button type="button" id="square-tab-blocks" class="active">🧱 Blocuri</button>
                <button type="button" id="square-tab-mods" style="display:inline-flex !important; visibility:visible !important;">🧩 Moduri</button>
            </div>
            <div id="square-inventory-grid"></div>
            <div id="square-inventory-mods" class="hidden">
                <p>🧩 Moduri instalate și instrumente</p>
                <div id="square-mod-tools" class="square-mod-tools"></div>
                <div id="mod-pack-list"></div>
            </div>
        </div>
    `;

    document.body.appendChild(panel);

    document.getElementById("square-inventory-close")
        .addEventListener("click", closeInventoryPanel);

    const blocksTab = document.getElementById("square-tab-blocks");
    const modsTab = document.getElementById("square-tab-mods");
    const blocksGrid = document.getElementById("square-inventory-grid");
    const modsPanel = document.getElementById("square-inventory-mods");

    blocksTab.addEventListener("click", function () {
        blocksGrid.classList.remove("hidden");
        modsPanel.classList.add("hidden");
        blocksTab.classList.add("active");
        modsTab.classList.remove("active");
    });

    modsTab.addEventListener("click", async function () {
        if (INVENTORY_GAME_MODE !== "creative") return;
        blocksGrid.classList.add("hidden");
        modsPanel.classList.remove("hidden");
        modsTab.classList.add("active");
        blocksTab.classList.remove("active");
        if (typeof window.renderSquareStackModList === "function") {
            await window.renderSquareStackModList();
        }
    });

    // Mută butoanele modurilor în fila „Moduri” pe ecrane sub 1100px.
    // Observer-ul urmărește și butoanele create mai târziu de scripturile modurilor.
    const tools = document.getElementById("square-mod-tools");
    const toolIds = [
        "advanced-building",
        "furniture-plus-button",
        "technology-button",
        "electricity-button"
    ];
    const toolOrigins = new Map();
    const toolOriginalStyles = new Map();
    const compactMode = window.matchMedia("(max-width: 1099px)");

    function findModButtons(id) {
        const labels = {
            "advanced-building": "Advanced Building",
            "furniture-plus-button": "Furniture Plus",
            "technology-button": "Technology",
            "electricity-button": "Electricity"
        };
        const label = labels[id];
        const found = new Set();

        document.querySelectorAll("#" + id).forEach(button => {
            if (button.tagName === "BUTTON") found.add(button);
        });

        document.querySelectorAll("button").forEach(button => {
            if (
                !tools.contains(button) &&
                button.textContent &&
                button.textContent.includes(label)
            ) {
                found.add(button);
            }
        });

        return [...found].filter(button =>
            button !== tools &&
            !button.closest("#square-inventory-overlay")
        );
    }

    function collectModTools() {
        if (!tools || !tools.isConnected) return;

        for (const id of toolIds) {
            const buttons = findModButtons(id);

            for (const button of buttons) {
                if (!toolOriginalStyles.has(button)) {
                    toolOriginalStyles.set(button, button.getAttribute("style"));
                }

                if (compactMode.matches) {
                    if (!toolOrigins.has(button) && button.parentNode) {
                        const marker = document.createComment("square-mod-tool-" + id);
                        button.parentNode.insertBefore(marker, button);
                        toolOrigins.set(button, marker);
                    }

                    if (button.parentNode !== tools) {
                        tools.appendChild(button);
                    }

                    styleModButton(button);

                    if (!button.dataset.squareCloseBound) {
                        button.dataset.squareCloseBound = "1";
                        button.addEventListener("click", closeInventoryPanel);
                    }
                } else {
                    const marker = toolOrigins.get(button);
                    if (marker && marker.parentNode) {
                        marker.parentNode.insertBefore(button, marker);
                        marker.remove();
                    }

                    const originalStyle = toolOriginalStyles.get(button);
                    if (originalStyle === null) {
                        button.removeAttribute("style");
                    } else if (typeof originalStyle === "string") {
                        button.setAttribute("style", originalStyle);
                    }

                    toolOrigins.delete(button);
                    toolOriginalStyles.delete(button);
                    delete button.dataset.squareCloseBound;
                }
            }
        }
    }

    function styleModButton(button) {
        button.style.setProperty("position", "relative", "important");
        button.style.setProperty("inset", "auto", "important");
        button.style.setProperty("right", "auto", "important");
        button.style.setProperty("left", "auto", "important");
        button.style.setProperty("top", "auto", "important");
        button.style.setProperty("bottom", "auto", "important");
        button.style.setProperty("z-index", "1", "important");
        button.style.setProperty("display", "inline-flex", "important");
        button.style.setProperty("float", "none", "important");
        button.style.setProperty("width", "100%", "important");
        button.style.setProperty("min-width", "0", "important");
        button.style.setProperty("min-height", "34px", "important");
        button.style.setProperty("height", "auto", "important");
        button.style.setProperty("padding", "5px 7px", "important");
        button.style.setProperty("font-size", "11px", "important");
        button.style.setProperty("margin", "0", "important");
        button.style.setProperty("justify-content", "center", "important");
        button.style.setProperty("box-sizing", "border-box", "important");
    }

    collectModTools();

    if (!window.squareStackModToolsObserver) {
        window.squareStackModToolsObserver = new MutationObserver(() => {
            collectModTools();
        });
        window.squareStackModToolsObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    if (!window.squareStackModToolsResizeBound) {
        window.squareStackModToolsResizeBound = true;
        window.addEventListener("resize", collectModTools);
        if (compactMode.addEventListener) {
            compactMode.addEventListener("change", collectModTools);
        } else if (compactMode.addListener) {
            compactMode.addListener(collectModTools);
        }
    }

    panel.addEventListener("click", function (event) {
        if (event.target === panel) {
            closeInventoryPanel();
        }
    });

    return panel;
}


function renderFullInventory() {
    const grid = document.getElementById("square-inventory-grid");
    if (!grid) return;

    // Inventar mare: 36 de locuri
    const TOTAL_SLOTS = 36;

    while (PLAYER_INVENTORY.length < TOTAL_SLOTS) {
        PLAYER_INVENTORY.push({
            type: -1,
            count: 0
        });
    }

    grid.innerHTML = "";

    for (let i = 0; i < PLAYER_INVENTORY.length; i++) {
        const item = PLAYER_INVENTORY[i];

        const button = document.createElement("button");
        button.type = "button";
        button.className = "square-inventory-item";

        if (i === SELECTED_SLOT) {
            button.classList.add("selected");
        }

        if (item.type >= 0 && item.count > 0) {
            const icon = getBlockIcon(item.type);
            const name = getBlockName(item.type);
            const count = item.count === Infinity ? "∞" : item.count;

            button.textContent = icon + " " + count;
            button.title = name;
        } else {
            button.textContent = "";
            button.title = "Loc gol";
        }

        button.addEventListener("click", function () {
            if (i < HOTBAR_SIZE) {
                SELECTED_SLOT = i;
            } else if (item.type >= 0 && item.count > 0) {
                const oldItem = PLAYER_INVENTORY[SELECTED_SLOT];

                PLAYER_INVENTORY[SELECTED_SLOT] = PLAYER_INVENTORY[i];
                PLAYER_INVENTORY[i] = oldItem;
            } else {
                return;
            }

            renderInventory();
            closeInventoryPanel();
        });

        grid.appendChild(button);
    }
}


function toggleInventoryPanel() {
    if (!gameRunning) return;

    const panel = createInventoryPanel();

    if (isInventoryPanelOpen()) {
        closeInventoryPanel();
        return;
    }

    keys.forward = false;
    keys.back = false;
    keys.left = false;
    keys.right = false;

    renderFullInventory();
    const tabs = document.getElementById("square-inventory-tabs");
    const modsTab = document.getElementById("square-tab-mods");
    if (tabs) {
        tabs.style.display = "flex";
        tabs.style.visibility = "visible";
    }
    if (modsTab) {
        modsTab.style.display = INVENTORY_GAME_MODE === "creative" ? "inline-flex" : "none";
        modsTab.style.visibility = INVENTORY_GAME_MODE === "creative" ? "visible" : "hidden";
    }
    document.getElementById("square-tab-blocks")?.click();
    panel.style.display = "flex";
}


// MOBILIER ÎN INVENTAR
INVENTORY_BLOCK_NAMES.push(
    "Scaun",
    "Masă",
    "Lampă",
    "Ușă"
);


INVENTORY_BLOCK_ICONS.push("🪑", "🍽️", "💡", "🚪");
