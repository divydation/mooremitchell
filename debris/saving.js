// --- Background save compression ---
// Compressing the JSON save string with LZString is CPU-heavy, and running it
// on the main thread every autosave tick is what causes the visible lag
// spike. We move that work into a Web Worker: the main thread just hands the
// worker a string (cheap) and the worker compresses it and reports back the
// compressed string, which we then write to localStorage. If the worker can't
// be created for any reason, saveGame() falls back to compressing inline.
let saveWorker = null;
let workerSaveInProgress = false;
 
try {
    saveWorker = new Worker("compressWorker.js");
 
    saveWorker.onmessage = function (e) {
        workerSaveInProgress = false;
        if (e.data && e.data.success) {
            try {
                localStorage.setItem("debrisSave", e.data.data);
            } catch (error) {
                console.error("SAVE ERROR: Failed to write compressed save to localStorage.", error);
            }
        } else {
            console.error("Save worker failed to compress save.", e.data && e.data.error);
        }
    };
 
    saveWorker.onerror = function (err) {
        console.error("Save worker crashed - falling back to main-thread compression.", err);
        saveWorker = null;
        workerSaveInProgress = false;
    };
} catch (err) {
    console.error("Could not create save worker - falling back to main-thread compression.", err);
    saveWorker = null;
}



// Called for every value being saved. Returning undefined leaves it out.
const NOT_SAVED = ['isBeingDestroyed', 'target'];
function saveFilter(key, value) {
    if (value instanceof PIXI.DisplayObject || NOT_SAVED.includes(key)) return undefined;
    return value;
}

function saveGame() {
    // 2. Clean Probes
    const cleanProbes = probes.map(p => {
        return {
            probeProgress: p.probeProgress,
            probeSpeed: p.probeSpeed,
            currentAngle: p.currentAngle,
            currentRadius: p.currentRadius,
            productionTimer: p.productionTimer,
            originPlanetName: p.originPlanet ? p.originPlanet.name : null,
            targetPlanetName: p.targetPlanet ? p.targetPlanet.name : null
        };
    });

    // 3. Assemble State
    const gameState = {
        energy, material, crystal, flightRadius, targetRadius, shipRotation,
        drillRateUpgradeCost, collectionRadiusUpgradeCost, drillProductionRate,
        drillLevel, collectionRadius, collectionRadiusLevel, currentShipColourIndex,
        boostSpeedLevel, boostSpeedAdd, boostSpeedUpgradeCost, 
        materialValue, materialValueLevel, materialValueUpgradeCost,
        planets, // saved whole: saveFilter leaves out the Pixi objects
        probes: cleanProbes,
        upgrades, stats,
        altitudeOn, snappingOn, collectionOn, shipPowerTransfer, currentShipColourIndex
    };


    // We ONLY write the compressed save from now on. Old (pre-3.4) saves are
    // migrated once, on load, from "space_game_save" - see loadGame(). We used
    // to also write that raw/uncompressed key here on every autosave "for
    // compatibility", but that meant every 2-second autosave was doing TWO
    // synchronous localStorage writes (one of them the full, huge, uncompressed
    // JSON) plus a synchronous compression pass - that's what was causing the
    // lag spike. Compression itself is also offloaded to a Web Worker below so
    // it no longer blocks the main thread / rendering.
 
    const jsonString = JSON.stringify(gameState, saveFilter);
 
    if (saveWorker && !workerSaveInProgress) {
        workerSaveInProgress = true;
        saveWorker.postMessage(jsonString);
    } else if (!saveWorker) {
        // Fallback for browsers/environments where the worker failed to start.
        // This still blocks the main thread, but at least it's a single write.
        try {
            const compressedData = LZString.compressToUTF16(jsonString);
            localStorage.setItem("debrisSave", compressedData);
        } catch (error) {
            console.error("SAVE ERROR: Failed to compress/save game.", error);
        }
    }
    // If a previous save is still being compressed in the worker, we just skip
    // this cycle rather than piling up postMessage calls - the next autosave
    // tick will catch it.
}



function loadGame() {
    let state;

    // AI METHOD
    let migratingFromLegacySave = false;
 
    // Prefer the new compressed save whenever it exists - this is presence
    // based rather than keyed off the "updateVerified" flag, since that flag
    // only updates once the player hits Play, but an autosave could already
    // have happened before that this session.
    const compressedData = localStorage.getItem("debrisSave");
    if (compressedData) {
        try {
            const decompressedString = LZString.decompressFromUTF16(compressedData);
            state = JSON.parse(decompressedString);
        } catch (error) {
            console.error("Failed to decompress or parse save.", error);
        }
    }
 
    // Fall back to a pre-3.4, uncompressed save for players who haven't saved
    // under the new system yet. This only ever runs ONCE per player - we
    // migrate it below and delete the old key so this branch is never hit
    // again for them.
    if (!state) {
        const legacySavedData = localStorage.getItem("space_game_save");
        if (legacySavedData) {
            try {
                state = JSON.parse(legacySavedData);
                migratingFromLegacySave = true;
            } catch (error) {
                console.error("Failed to parse legacy save.", error);
            }
        }
    }
 
    if (!state) return;



   if (state.upgrades) {
        // Loop through each upgrade key found in the player's save file
        for (const upgradeKey in state.upgrades) {
            
            // Ensure this upgrade still exists in the current game version
            if (upgrades[upgradeKey]) {
                
                // Merge the saved stats (like level and cost) into your base object
                Object.assign(upgrades[upgradeKey], state.upgrades[upgradeKey]);
            }
        }
    }

    if (state.stats) {
        // Loop through each upgrade key found in the player's save file
        for (const statKey in state.stats) {
            
            // 1. Use '!== undefined' instead. If the stat is 0, 'if (stats[statKey])' 
            // evaluates to false and skips the load entirely!
            if (stats[statKey] !== undefined) {
                
                // 2. Assign the value directly with '='. Object.assign only works 
                // on Objects, it fails when trying to merge primitive numbers.
                stats[statKey] = state.stats[statKey];
            }
        }
    }
    

    // 1. Restore global variables
    energy = state.energy;
    material = state.material;
    crystal = state.crystal;
    flightRadius = state.flightRadius;
    targetRadius = state.targetRadius;
    shipRotation = state.shipRotation;
    drillRateUpgradeCost = state.drillRateUpgradeCost;
    collectionRadiusUpgradeCost = state.collectionRadiusUpgradeCost;

    drillProductionRate = state.drillProductionRate;
    drillLevel = state.drillLevel;
    // collectionRadius = state.collectionRadius;
    collectionRadiusLevel = state.collectionRadiusLevel;
    boostSpeedLevel = state.boostSpeedLevel !== undefined ? state.boostSpeedLevel : 1;
    boostSpeedAdd = state.boostSpeedAdd !== undefined ? state.boostSpeedAdd : 5;
    boostSpeedUpgradeCost = state.boostSpeedUpgradeCost !== undefined ? state.boostSpeedUpgradeCost : 10;

    materialValue = state.materialValue !== undefined ? state.materialValue : 1.005;
    materialValueLevel = state.materialValueLevel !== undefined ? state.materialValueLevel : 1;
    materialValueUpgradeCost = state.materialValueUpgradeCost !== undefined ? state.materialValueUpgradeCost : 10;

    currentShipColourIndex = state.currentShipColourIndex !== undefined ? state.currentShipColourIndex : 0;

    probeParticles = []; // Clear visual trails on load


    // 2. Reconstruct Planets
    state.planets.forEach(savedPlanet => {
        const p = planets.find(pl => pl.name === savedPlanet.name);
        if (!p) return;

        // These always come from the code, so you can rebalance them in updates.
        // Everything else comes from the save.
        const { color, description, neededProbes, solarFactor, cometFactor,
                gravityFactor, rotationSpeed, ...saved } = savedPlanet;
        Object.assign(p, saved);
        Object.keys(baseCosts).forEach(key => p[key] ??= baseCosts[key]); // repair missing prices
        restoreGraphics(p);
    });


    // 3. Reconstruct Probes
    probes = (state.probes || []).map(savedProbe => {
        const origin = planets.find(pl => pl.name === savedProbe.originPlanetName);
        const target = planets.find(pl => pl.name === savedProbe.targetPlanetName);

        const probeGraphic = new PIXI.Graphics();
        probeGraphic.beginFill(0xFFFFFF);
        probeGraphic.drawRect(-4, -4, 8, 8);
        probeGraphic.endFill();
        
        probeLayer.addChild(probeGraphic);

        return {
            probeProgress: savedProbe.probeProgress,
            probeSpeed: savedProbe.probeSpeed,
            currentAngle: savedProbe.currentAngle,
            currentRadius: savedProbe.currentRadius,
            productionTimer: savedProbe.productionTimer,
            originPlanet: origin,
            targetPlanet: target,
            particles: [],
            graphic: probeGraphic
        };
    });

    shipGraphic.tint = shipColours[currentShipColourIndex] ?? shipColours[0];
    altitudeOn = state.altitudeOn;
    snappingOn = state.snappingOn;
    collectionOn = state.collectionOn;
    shipPowerTransfer = state.shipPowerTransfer;

    if (altitudeOn) setGreenGlow(altitude);
    if (snappingOn) setGreenGlow(snapping);
    if (collectionOn) setGreenGlow(collection);
    if (shipPowerTransfer) setGreenGlow(powerTransfer);

    currentPlanet = planets.find(p => p.hasShip) || planets[1];

    // One-time migration: a legacy pre-3.4 player just had their save loaded
    // from the old raw key. Write it straight back out through the new
    // compressed system and remove the old key so future loads always take
    // the fast "debrisSave" path above.
    if (migratingFromLegacySave) {
        saveGame();
        localStorage.removeItem("space_game_save");
    }
}

// Saves only hold data, so redraw whatever was loaded
function restoreGraphics(p) {
    Object.entries(DEVICES).forEach(([type, { list }]) => {
        p[list].forEach(device => attachGraphics(type, device));
    });
    p.laserSatellites.forEach(laser => laser.battery ??= 0);

    p.materialsToCollect.forEach(m => {
        m.graphic = new PIXI.Sprite(m.refined ? bigMaterialTexture : materialTexture);
        m.graphic.anchor.set(0.5);
        m.graphic.position.set(m.x, m.y);
        materialContainer.addChild(m.graphic);
    });

    p.comets.forEach(c => {
        c.graphic = new PIXI.Sprite(cometTexture);
        c.graphic.anchor.set(0.5);
        c.graphic.position.set(c.currentX, c.currentY);
        c.graphic.rotation = c.rotation ?? 0;
        c.graphic.visible = false;
        planetScene.addChild(c.graphic);
    });

    p.crystals.forEach(c => {
        c.graphic = new PIXI.Graphics();
        c.graphic.beginFill(0xd336f2);
        c.graphic.drawRect(-8, -8, 16, 16);
        c.graphic.endFill();
        const pos = polarToCartesian(c.radius, c.angle);
        c.graphic.position.set(pos.x, pos.y);
        planetScene.addChild(c.graphic);
    });
}
