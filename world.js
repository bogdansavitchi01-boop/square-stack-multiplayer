// ==========================================
// 2016CRAFT - WORLD.JS
// PARTEA 4 - GENERAREA LUMII 3D
// ==========================================

// Dimensiunea unui chunk
const CHUNK_SIZE = 8;

// Câte chunk-uri păstrăm în jurul jucătorului
const CHUNK_DISTANCE = 2;

// Adâncimea minimă a terenului
const MIN_WORLD_Y = -12;
const WATER_LEVEL = 3;
const WORLD_WATER_EDITS = new Set();
const WATER_TILE_GEOMETRY = new THREE.PlaneGeometry(1, 1);
const WATER_TILE_MATERIAL = new THREE.MeshStandardMaterial({
    color: 0x249bd1, transparent: true, opacity: 0.68,
    roughness: 0.18, metalness: 0.04, side: THREE.DoubleSide,
    depthWrite: false
});

// Chunk-urile încărcate
const WORLD_CHUNKS = new Map();

// Modificările făcute de jucător
const WORLD_EDITS = new Map();

// Tipul lumii
let WORLD_TYPE = "normal";

// Seed-ul lumii
let WORLD_SEED = 2016;

// Scena 3D va fi furnizată de main.js
let WORLD_SCENE = null;


// ==========================================
// FUNCȚII AJUTĂTOARE
// ==========================================

function worldKey(x, y, z) {
    return `${x},${y},${z}`;
}

function chunkKey(cx, cz) {
    return `${cx},${cz}`;
}

function worldRandom(x, z) {

    const value = Math.sin(
        x * 127.1 +
        z * 311.7 +
        WORLD_SEED * 0.01
    ) * 43758.5453;

    return value - Math.floor(value);
}


// ==========================================
// ÎNĂLȚIMEA TERENULUI
// ==========================================

function getWaterBiomeAt(x, z) {
    x = Math.floor(x);
    z = Math.floor(z);
    if (Math.abs(x) < 12 && Math.abs(z) < 12) return null;

    const grid = 48;
    const gx = Math.floor(x / grid);
    const gz = Math.floor(z / grid);

    for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
            const cx = gx + ox;
            const cz = gz + oz;
            const roll = worldRandom(cx * 97 + 13, cz * 97 + 29);
            if (roll < 0.54) continue;

            const centerX = cx * grid + 10 + worldRandom(cx * 131 + 7, cz * 71 + 3) * 28;
            const centerZ = cz * grid + 10 + worldRandom(cx * 61 + 19, cz * 149 + 5) * 28;
            const ocean = roll > 0.84;
            const radiusX = ocean ? 17 + worldRandom(cx * 43, cz * 37) * 9 : 6 + worldRandom(cx * 31, cz * 23) * 6;
            const radiusZ = ocean ? 18 + worldRandom(cx * 47, cz * 41) * 10 : 6 + worldRandom(cx * 29, cz * 19) * 6;
            const dx = (x - centerX) / radiusX;
            const dz = (z - centerZ) / radiusZ;

            if (dx * dx + dz * dz <= 1) {
                return ocean ? "ocean" : "lake";
            }
        }
    }
    return null;
}

function isWaterAt(x, z) {
    return WORLD_WATER_EDITS.has(worldKey(Math.floor(x), WATER_LEVEL, Math.floor(z))) ||
        !!getWaterBiomeAt(x, z);
}

function getWaterSurfaceY(x, z) {
    if (Number.isFinite(x) && Number.isFinite(z)) {
        const key = worldKey(Math.floor(x), WATER_LEVEL, Math.floor(z));
        if (WORLD_WATER_EDITS.has(key) && !getWaterBiomeAt(x, z)) {
            return getTerrainHeight(x, z) + 0.55;
        }
    }
    return WATER_LEVEL + 0.04;
}

function placeWaterAt(x, z) {
    x = Math.floor(x);
    z = Math.floor(z);
    WORLD_WATER_EDITS.add(worldKey(x, WATER_LEVEL, z));

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
            const id = chunkKey(cx + dx, cz + dz);
            const group = WORLD_CHUNKS.get(id);
            if (group) {
                WORLD_SCENE.remove(group);
                WORLD_CHUNKS.delete(id);
                generateChunk(cx + dx, cz + dz);
            }
        }
    }
}

function getTerrainHeight(x, z) {
    const waterBiome = getWaterBiomeAt(x, z);
    if (waterBiome === "ocean") return -4;
    if (waterBiome === "lake") return 2;

    if (WORLD_TYPE === "flat") return 3;

    let height =
        4 +
        Math.sin(x * 0.13) * 2 +
        Math.cos(z * 0.11) * 2 +
        Math.sin((x + z) * 0.07) * 2;

    if (WORLD_TYPE === "mountains") {
        height +=
            Math.sin(x * 0.035) * 7 +
            Math.cos(z * 0.045) * 7;
    }

    return Math.max(1, Math.floor(height));
}


// ==========================================
// GENERAREA MINEREURILOR
// ==========================================

function getOreType(x, y, z) {

    const value = worldRandom(
        x * 17 + y * 31,
        z * 23 - y * 13
    );

    // Diamant - foarte rar
    if (y < -7 && value > 0.985) {
        return 10;
    }

    // Aur
    if (y < -3 && value > 0.97) {
        return 9;
    }

    // Fier
    if (y < 3 && value > 0.95) {
        return 8;
    }

    // Cupru
    if (y < 6 && value > 0.94) {
        return 7;
    }

    // Cărbune
    if (value > 0.91) {
        return 6;
    }

    return 2; // Piatră
}


// ==========================================
// TIPUL UNUI BLOC
// ==========================================

function getNaturalBlock(x, y, z) {

    const surface = getTerrainHeight(x, z);

    if (y > surface || y < MIN_WORLD_Y) {
        return -1;
    }

    // Suprafața
    if (y === surface) {
        return 0; // Iarbă
    }

    // Pământ
    if (y >= surface - 3) {
        return 1;
    }

    // Piatră și minereuri
    return getOreType(x, y, z);
}


// ==========================================
// COPACI
// ==========================================

function isTreePosition(x, z) {

    if (WORLD_TYPE === "flat") {
        return false;
    }

    if (Math.abs(x) < 4 && Math.abs(z) < 4) {
        return false;
    }

    return worldRandom(x, z) > 0.985;
}

function getTreeBlock(x, y, z) {

    // Verificăm copacii din apropiere
    for (let tx = x - 2; tx <= x + 2; tx++) {

        for (let tz = z - 2; tz <= z + 2; tz++) {

            if (!isTreePosition(tx, tz)) {
                continue;
            }

            const ground = getTerrainHeight(tx, tz);

            const dx = Math.abs(x - tx);
            const dz = Math.abs(z - tz);

            // Trunchiul
            if (
                dx === 0 &&
                dz === 0 &&
                y > ground &&
                y <= ground + 4
            ) {
                return 3;
            }

            // Coroana
            if (
                y >= ground + 3 &&
                y <= ground + 5 &&
                dx <= 2 &&
                dz <= 2 &&
                dx + dz <= 3
            ) {
                return 4;
            }
        }
    }

    return -1;
}


// ==========================================
// BLOCUL EXISTENT ÎN LUME
// ==========================================

function getWorldBlock(x, y, z) {

    x = Math.floor(x);
    y = Math.floor(y);
    z = Math.floor(z);

    const key = worldKey(x, y, z);

    if (WORLD_EDITS.has(key)) {
        return WORLD_EDITS.get(key);
    }

    const natural = getNaturalBlock(x, y, z);

    if (natural !== -1) {
        return natural;
    }

    return getTreeBlock(x, y, z);
}


// ==========================================
// CREAREA UNUI CHUNK
// ==========================================

function generateChunk(cx, cz) {

    const id = chunkKey(cx, cz);

    if (WORLD_CHUNKS.has(id)) {
        return;
    }

    const group = new THREE.Group();

    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {

        for (let lz = 0; lz < CHUNK_SIZE; lz++) {

            const x = startX + lx;
            const z = startZ + lz;

            const surface = getTerrainHeight(x, z);

            // Generăm și blocurile subterane
            for (
                let y = MIN_WORLD_Y;
                y <= surface + 6;
                y++
            ) {

                const type = getWorldBlock(x, y, z);

                if (type === -1) {
                    continue;
                }

                // Desenăm doar blocurile cu cel puțin
                // o față vizibilă.
                if (!isBlockVisible(x, y, z)) {
                    continue;
                }

                const mesh = createBlockMesh(
                    type,
                    x,
                    y,
                    z
                );

                if (mesh) {
                    group.add(mesh);
                }
            }
        }
    }

    // Suprafața apei este desenată separat de blocuri, deci nu blochează jucătorul.
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
            const x = startX + lx;
            const z = startZ + lz;
            if (!isWaterAt(x, z)) continue;

            const water = new THREE.Mesh(WATER_TILE_GEOMETRY, WATER_TILE_MATERIAL);
            water.rotation.x = -Math.PI / 2;
            water.position.set(x, getWaterSurfaceY(x, z), z);
            water.userData = { waterSurface: true, x, z };
            group.add(water);
        }
    }

    WORLD_SCENE.add(group);

    WORLD_CHUNKS.set(id, group);
}


// ==========================================
// VERIFICAREA FEȚELOR VIZIBILE
// ==========================================

function isBlockVisible(x, y, z) {

    const neighbors = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1]
    ];

    for (const [dx, dy, dz] of neighbors) {

        if (
            getWorldBlock(
                x + dx,
                y + dy,
                z + dz
            ) === -1
        ) {
            return true;
        }
    }

    return false;
}


// ==========================================
// ACTUALIZAREA CHUNK-URILOR
// ==========================================

function updateWorldChunks(playerX, playerZ) {

    if (!WORLD_SCENE) {
        return;
    }

    const playerCX = Math.floor(
        playerX / CHUNK_SIZE
    );

    const playerCZ = Math.floor(
        playerZ / CHUNK_SIZE
    );

    const needed = new Set();

    for (
        let dx = -CHUNK_DISTANCE;
        dx <= CHUNK_DISTANCE;
        dx++
    ) {

        for (
            let dz = -CHUNK_DISTANCE;
            dz <= CHUNK_DISTANCE;
            dz++
        ) {

            const cx = playerCX + dx;
            const cz = playerCZ + dz;

            const id = chunkKey(cx, cz);

            needed.add(id);

            if (!WORLD_CHUNKS.has(id)) {
                generateChunk(cx, cz);
            }
        }
    }

    // Eliminăm chunk-urile îndepărtate
    for (const [id, group] of WORLD_CHUNKS) {

        if (!needed.has(id)) {

            WORLD_SCENE.remove(group);

            WORLD_CHUNKS.delete(id);
        }
    }
}


// ==========================================
// CONSTRUIREA ȘI DISTRUGEREA
// ==========================================

function setWorldBlock(x, y, z, type) {

    x = Math.floor(x);
    y = Math.floor(y);
    z = Math.floor(z);

    WORLD_EDITS.set(
        worldKey(x, y, z),
        type
    );

    // Regenerăm chunk-ul modificat
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);

    // Actualizăm și chunk-urile vecine,
    // deoarece fețele blocurilor se pot schimba.
    for (let dx = -1; dx <= 1; dx++) {

        for (let dz = -1; dz <= 1; dz++) {

            const id = chunkKey(
                cx + dx,
                cz + dz
            );

            const group = WORLD_CHUNKS.get(id);

            if (group) {

                WORLD_SCENE.remove(group);

                WORLD_CHUNKS.delete(id);

                generateChunk(
                    cx + dx,
                    cz + dz
                );
            }
        }
    }
}


// ==========================================
// SALVAREA LUMII
// ==========================================

function exportWorldData() {

    return {
        type: WORLD_TYPE,
        seed: WORLD_SEED,
        edits: Array.from(WORLD_EDITS.entries()),
        waterEdits: Array.from(WORLD_WATER_EDITS)
    };
}

function importWorldData(data) {

    WORLD_TYPE = data.type || "normal";
    WORLD_SEED = data.seed || 2016;

    WORLD_EDITS.clear();
    WORLD_WATER_EDITS.clear();

    if (Array.isArray(data.waterEdits)) {
        for (const key of data.waterEdits) WORLD_WATER_EDITS.add(key);
    }

    if (Array.isArray(data.edits)) {

        for (const [key, value] of data.edits) {
            WORLD_EDITS.set(key, value);
        }
    }
}


// ==========================================
// PORNIREA UNEI LUMI
// ==========================================

function initializeWorld(scene, type = "normal", seed = 2016) {

    // Eliminăm lumea precedentă
    if (WORLD_SCENE) {

        for (const group of WORLD_CHUNKS.values()) {
            WORLD_SCENE.remove(group);
        }
    }

    WORLD_CHUNKS.clear();
    WORLD_EDITS.clear();
    WORLD_WATER_EDITS.clear();

    WORLD_SCENE = scene;
    WORLD_TYPE = type;
    WORLD_SEED = seed;

    updateWorldChunks(0, 0);

    console.log(
        "2016CRAFT: Lumea 3D a fost generată!"
    );
}

