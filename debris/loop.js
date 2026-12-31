// The game loop, then start-up (this file loads last)
app.ticker.add((delta) => {
    frameCounter++;
    frameCounter = frameCounter % 60;

    let planet = null;
    powerLineGraphic.clear();
    laserLineGraphic.clear();

    altitudeGraphic.clear();
    altitudeContainer.visible = false;

    collectionGraphic.clear();

    if (altitudeOn) {
        altitudeGraphic.lineStyle(4, 0x777777, 1);
        altitudeGraphic.drawCircle(0, 0, flightRadius + 12.5);

        altitudeText.position.set(500, 500-flightRadius-45);
        altitudeText.text = Math.round(flightRadius);
        textBg.position.set(500, 500-flightRadius-45);
        altitudeContainer.visible = true;
    }

    
    


    // document.getElementById("energyText").textContent = formatNumber(energy);
    // document.getElementById("materialText").textContent = formatNumber(material);
    // document.getElementById("crystalText").textContent = formatNumber(crystal);

    if (energy !== lastEnergy) {
        document.getElementById("energyText").textContent = formatNumber(energy);
        lastEnergy = energy;
    }
    if (material !== lastMaterial) {
        document.getElementById("materialText").textContent = formatNumber(material);
        lastMaterial = material;
    }
    if (crystal !== lastCrystal) {
        document.getElementById("crystalText").textContent = formatNumber(crystal);
        lastCrystal = crystal;
    }

    materialsCollectedTimer++;

    // Use >= just in case a frame skip pushes the timer past exactly 60
    if (materialsCollectedTimer >= 60) {
        materialsCollectedTimer = 0;

        // 1. Calculate Drills
        let numberOfDrills = 0;
        for (let i = 0; i < planets.length; i++) {
            numberOfDrills += planets[i].drills.length;
        }

        // 2. Calculate the raw rates for THIS specific second
        let rawMaterialsPerSecond = materialsCollectedRecently;
        
        // Safety check: Prevent dividing by zero if the player has 0 drills!
        let rawRatePerDrill = numberOfDrills > 0 ? (rawMaterialsPerSecond / numberOfDrills) : 0;

        if (rawRatePerDrill > maxPerDrill) {
            maxPerDrill = rawRatePerDrill;
        }

        // 3. Apply the "Shock Absorber" (Exponential Moving Average)
        // Here, 0.2 is our alpha. We keep 80% of the old average and blend in 20% of the new data.
        smoothedMaterialsPerSecond = (smoothedMaterialsPerSecond * 0.8) + (rawMaterialsPerSecond * 0.2);
        smoothedRatePerDrill = (smoothedRatePerDrill * 0.8) + (rawRatePerDrill * 0.2);

        if (rawMaterialsPerSecond > stats.materialsPerSecondMax) stats.materialsPerSecondMax = rawMaterialsPerSecond;

        // 4. Update the UI using the SMOOTHED values
        document.getElementById("efficiency").innerHTML = `${formatNumber(smoothedMaterialsPerSecond)}`;
        document.getElementById("stats").innerHTML = `${formatNumber(smoothedRatePerDrill)}`;
        document.getElementById("maxPerDrill").innerHTML = `${formatNumber(maxPerDrill)}`;
        document.getElementById("maxMaterialPerSecond").innerHTML = `${formatNumber(stats.materialsPerSecondMax)}`;

        // 5. Empty the bucket for the next second
        materialsCollectedRecently = 0;
    }

    // Timing control
    // let now = Date.now();
    // let dt = now - lastTime;
    // lastTime = now;

    let dt = app.ticker.elapsedMS;

    if (dt > 100) dt = 16.66; // MS_PER_FRAME


    shipX = 500 + (flightRadius + 12.5) * Math.cos(shipRotation);
    shipY = 500 + (flightRadius + 12.5) * Math.sin(shipRotation);

    shipPosition = {
        x: shipX,
        y: shipY
    };

    if (collectionOn) {
        // let visualCollectionRadius = (collectionRadius/2)**2
        let visualCollectionRadius = collectionRadius
        collectionGraphic.lineStyle(3, 0x444444, 0.75);
        collectionGraphic.drawCircle(0, 0, flightRadius + 12.5 + visualCollectionRadius);
        collectionGraphic.drawCircle(0, 0, flightRadius + 12.5 - visualCollectionRadius);

        collectionGraphic.lineStyle(3, 0x444444, 0.75);
        collectionGraphic.drawCircle(shipPosition.x-500, shipPosition.y-500, visualCollectionRadius);
    }

    if (riseButtonHeld) {
        targetRadius += 2;
        playRiserSweep(flightRadius);
    }

    if (dropButtonHeld) {
        targetRadius -= 2;
        playRiserSweep(flightRadius);
    }

    if (boostButtonHeld && targetBoost < boostSpeedAdd) {
        targetBoost += 1;
    }

    if (!boostButtonHeld && targetBoost > 0) {
        targetBoost -= 1;
    }

    targetRadius = Math.round(targetRadius * 100) / 100;

    boostAmount += (targetBoost - boostAmount) * 0.05;

    shipRotation += boostAmount/1000;

    if (riseButtonHeld || dropButtonHeld || boostButtonHeld) {
        // Fire 2 particles per frame for a dense exhaust plume
        spawnFireParticle(flightRadius, shipRotation);
        // spawnFireParticle(flightRadius, shipRotation);
    }


    // --- SYSTEM SCENE PANNING LOGIC ---
    let targetCamX = 0;
    let targetCamY = 0;

    let planetWorldX;
    let planetWorldY;

    let selectedPlanet = planets.find(p => p.selected);
    currentPlanet = planets.find(p => p.hasShip);

    // Only move the camera if we are actually looking at the system scene
    if (selectedPlanet && systemScene.visible) {
        // 1. Calculate the exact local (x,y) of the orbiting planet
        planetWorldX = 500 + Math.cos(selectedPlanet.currentOrbitRotation) * selectedPlanet.orbitRadius;
        planetWorldY = 500 + Math.sin(selectedPlanet.currentOrbitRotation) * selectedPlanet.orbitRadius;
        
        // 2. Shift the entire system scene in the opposite direction
        targetCamX = 500 - planetWorldX;
        targetCamY = 500 - planetWorldY;

        // Also display description
        updateHelp(selectedPlanet.description);
    } else {
        // Default: center on the Sun (0 offset)
        targetCamX = 0;
        targetCamY = 0;
    }

    // 3. Smoothly interpolate the scene container towards the target offset
    systemScene.x += (targetCamX - systemScene.x) * 0.1;
    systemScene.y += (targetCamY - systemScene.y) * 0.1;

    systemShipGraphic.x = currentPlanet.radius*0.2 + 2.5 + flightRadius/30;
    systemShipPivot.rotation = shipRotation - currentPlanet.currentOrbitRotation;


    if (selectedPlanet != null && !selectedPlanet.unlocked) {
        document.getElementById("travelButton").style.display = "none";
        document.getElementById("unlockButton").style.display = "flex";
        // document.getElementById("unlockPlanetCost").innerHTML = selectedPlanet.cost;
    }

    if (selectedPlanet != null && selectedPlanet.unlocked) {
        document.getElementById("travelButton").style.display = "flex";
        document.getElementById("unlockButton").style.display = "none";
    }

    if (selectedPlanet && probeText) {
        probeText.position.set(planetWorldX + 10 + selectedPlanet.radius*0.2, planetWorldY);
        probesLeft = selectedPlanet.neededProbes - selectedPlanet.landedProbes
        if (probesLeft > 0) probeText.text = probesLeft + " LEFT";
        if (probesLeft <= 0) probeText.text = "";
    }


    // --- PLANET SCENE PANNING & ZOOMING LOGIC ---
    let targetPivotX = 500;
    let targetPivotY = 500;
    let targetZoom = 1; 

    if (focusedDevice && isZoomedIn) {
        targetPivotX = focusedDevice.x;
        targetPivotY = focusedDevice.y;
        targetZoom = 2.5;

        // Pulse the selected device's alpha between 0.5 and 1
        focusedDevice.graphic.alpha = 0.75 + Math.sin(performance.now() / 200) * 0.25;

        if (focusedDevice.isBeingDestroyed) {
            pushNewFireParticleTo(focusedDevice.x, focusedDevice.y, currentPlanet, 20);
        }
    } 

    // Reset alpha on the previously focused device if selection changed
    if (lastFocusedDevice && lastFocusedDevice !== focusedDevice) {
        lastFocusedDevice.graphic.alpha = 1;
    }
    lastFocusedDevice = focusedDevice;

    // Keep the container anchored to the center of your 1000x1000 game world
    let targetPosX = 500;
    let targetPosY = 500;

    // 3. Smoothly interpolate the pivot (the camera moving to look at the target)
    planetScene.pivot.x += (targetPivotX - planetScene.pivot.x) * 0.1;
    planetScene.pivot.y += (targetPivotY - planetScene.pivot.y) * 0.1;

    // 4. Smoothly interpolate the position (keeps the pivot exactly at the center of the screen)
    planetScene.x += (targetPosX - planetScene.x) * 0.1;
    planetScene.y += (targetPosY - planetScene.y) * 0.1;

    // 5. Smoothly interpolate the scale (Zoom)
    let currentZoom = planetScene.scale.x;
    let newZoom = currentZoom + (targetZoom - currentZoom) * 0.1;
    planetScene.scale.set(newZoom);

    

    // Tutorial Control

    // tutorialText.position.set(shipPosition.x + 25, shipPosition.y);
    // tutorialText.text = "RISE TO SLOW ORBIT"



    // Traverse the Planets

    for (let i = 0; i < planets.length; i++) {
        let p = planets[i]

        // Rotate and orbit this planet
        p.currentRotation += p.rotationSpeed;
        p.currentOrbitRotation += p.orbitSpeed;
        p.currentRotation = p.currentRotation % toRadians(360);

        // Update the Graphic to Rotate the Planet
        p.pivot.rotation = p.currentOrbitRotation;

        // Unlock if needed
        if (p.landedProbes == p.neededProbes && p.name != "sun") {
            p.unlocked = true;
        }

        // If this planet is the sun, and it is locked, test to see if it should be unlocked
        if (p.name == "sun" && !p.unlocked) {
            sunShouldBeUnlocked = true;

            for (let t = 0; t < planets.length; t++) {
                let k = planets[t];
                
                if (k.name == "sun") continue;

                // If even one planet is not unlocked, then the sun can't be either
                if (!k.unlocked) {
                    sunShouldBeUnlocked = false;
                }
            }

            if (sunShouldBeUnlocked) p.unlocked = true;
        }

        

        // Set current updates to this planet
        planet = p;

        randomNumber = Math.floor(Math.random() * 2000 / p.cometFactor);
        if (randomNumber == 1) {
            spawnComet(planet);
            // console.log("Spawned a comet on planet " + planet.name)
        }

        // Is this planet going to be drawn or just calculated?
        drawThisPlanet = false;

        if (p.hasShip) {
            drawThisPlanet = true;

             // Contain ship radius
            if (targetRadius < (planet.radius + 15)) targetRadius = (planet.radius + 15);
            if (targetRadius > 450) targetRadius = 450;
            // flightRadius += (targetRadius - flightRadius) * 0.05; // Otherwise, keep lerping
            // flightRadius = Math.round(flightRadius * 100) / 100;
            // shipRotationSpeed = changeShipSpeed(flightRadius);

            // Configuration
            const snapIncrement = 10;
            const minRadius = planet.radius + 15;
            const maxRadius = 450;

            // 1. Determine the target based on the flag
            // If snappingOn is true, round to the nearest increment. 
            // Otherwise, just use the raw targetRadius.
            let target = snappingOn 
                ? Math.round(targetRadius / snapIncrement) * snapIncrement 
                : targetRadius;

            

            // 2. Apply the constraints (Clamping)
            // This runs regardless of whether snapping is on or off
            let finalTarget = Math.max(minRadius, Math.min(maxRadius, target));

            // 3. Perform the Lerp
            flightRadius += (finalTarget - flightRadius) * 0.05;

            // 4. Update state
            flightRadius = Math.round(flightRadius * 100) / 100;
            shipRotationSpeed = changeShipSpeed(flightRadius);

            // Rotate ship
            shipRotation += shipRotationSpeed;
            shipRotation = shipRotation % toRadians(360);
        }

        if (drawThisPlanet) {
            // Planet Shadow
            shadowGraphic.rotation = planet.currentOrbitRotation;

            // Ship Shadow
            shipShadowGraphic.position.set(shipPosition.x, shipPosition.y);
            
            if (planet.name == "sun") {
                shipShadowGraphic.rotation = shipRotation;
            } else {
                shipShadowGraphic.rotation = planet.currentOrbitRotation;
            }
            
        }

        // Draw Materials

        let planetCollectionRadius = collectionRadius;
        // The purple planet doubles the collection radius level
        // if (planet.name == "purplePlanet") planetCollectionRadius = 50 * (1.1**(collectionRadiusLevel*3));
        // if (planet.name == "purplePlanet") planetCollectionRadius = collectionRadius * 2;

        // console.log("The normal collection is " + collectionRadius + ", the current is " + planetCollectionRadius);

        // Write coordinates once
        for (let r = 0; r < planet.refiners.length; r++) {
            polarToCartesianWrite(planet.refiners[r].radius, planet.refiners[r].angle, planet.refiners[r]);
        }

        for (let c = 0; c < planet.collectors.length; c++) {
            polarToCartesianWrite(planet.collectors[c].radius, planet.collectors[c].angle, planet.collectors[c]);
        }

        for (let c = 0; c < planet.satellites.length; c++) {
            polarToCartesianWrite(planet.satellites[c].radius, planet.satellites[c].angle, planet.satellites[c]);
        }

        for (let c = 0; c < planet.laserSatellites.length; c++) {
            polarToCartesianWrite(planet.laserSatellites[c].radius, planet.laserSatellites[c].angle, planet.laserSatellites[c]);
        }

        for (let c = 0; c < planet.compactors.length; c++) {
            polarToCartesianWrite(planet.compactors[c].radius, planet.compactors[c].angle, planet.compactors[c]);
        }

        // Materials
        for (let m = 0; m < planet.materialsToCollect.length; m++) {

            let mat = planet.materialsToCollect[m];
            
            // 1. Basic Background Math (Always runs)
            mat.radius += mat.radiusChange;
            mat.value *= materialValue;
            mat.value = Math.min(mat.value, 10000000); 

            let mRadius = mat.radius;
            let mAngle = mat.angle;
            
            // Update Cartesian coordinates for collisions.
            // Active planets update every frame for smooth ship collection.
            // Background planets update ONLY when their math tick runs (every 10th frame).
            if (drawThisPlanet || (!drawThisPlanet && frameCounter % 10 === i % 10)) {
                polarToCartesianWrite(mRadius, mAngle, mat);
            }
           


            // -----------------------------------------
            // 2. SHIP LOGIC (ONLY runs on active planet)
            // -----------------------------------------
            if (drawThisPlanet) {
                let distanceSq = calculateDistance(mat, shipPosition);

                // Ship Instant Collect
                if (distanceSq <= 225) {
                    material += Math.floor(mat.value);
                    materialsCollectedRecently += Math.floor(mat.value);
                    deleteMaterial(planet, m); 
                    m--; 
                    continue; 
                } 

                // Ship Tractor Beam Pull
                if (distanceSq <= planetCollectionRadius**2) {
                    mat.timeInTractorBeam += 0.05;
                    let beamTime = Math.min(mat.timeInTractorBeam, 1);
                    
                    mat.radius += (flightRadius + 7.5 - mat.radius) * beamTime;

                    let angleDiff = Math.atan2(Math.sin(shipRotation - mat.angle), Math.cos(shipRotation - mat.angle));
                    mat.angle += (angleDiff * beamTime) + toRadians(0.5);
                } 
            }

            if (!drawThisPlanet) {
                mat.graphic.visible = false;
            } else {
                mat.graphic.visible = true;
            }

            // Heavy math logic for background planets only runs every 10th frame
            if (!drawThisPlanet && frameCounter % 10 !== m % 10) {
                continue; // Skip this frame's calculations for this background planet
            }

            

            // -----------------------------------------
            // 3. COLLECTOR LOGIC (Runs for ALL planets)
            // -----------------------------------------
            let materialCollected = false;
            for (let c = 0; c < planet.collectors.length; c++) {


                let collector = planet.collectors[c];

                if (collector.battery < 0.5) continue;

            
                
                // polarToCartesianWrite(collector.radius, collector.angle, collector);

                let dx = Math.abs(mat.x - collector.x);
                let dy = Math.abs(mat.y - collector.y);

                // Only do the expensive circle math if it's within a broad square area
                if (dx < 300 || dy < 300) { 
                    let distanceSq = (dx * dx) + (dy * dy); 

                    // Instant Collection (ALWAYS runs, even in background)
                    if (distanceSq <= 225) {
                        material += Math.floor(mat.value);
                        materialsCollectedRecently += Math.floor(mat.value);
                        deleteMaterial(planet, m); 
                        m--; 
                        materialCollected = true;
                        break; 
                    }

                    // Instant Collection (ONLY runs in background planets)
                    if (!drawThisPlanet && distanceSq <= planetCollectionRadius**2) {
                        material += Math.floor(mat.value);
                        materialsCollectedRecently += Math.floor(mat.value);
                        deleteMaterial(planet, m); 
                        m--; 
                        materialCollected = true;
                        break; 
                    }

                    // Tractor Beam Pull (ONLY runs on active planet!)
                    if (drawThisPlanet && distanceSq <= planetCollectionRadius**2) {
                        mat.timeInTractorBeam += 0.05;
                        let beamTime = Math.min(mat.timeInTractorBeam, 1);
                        
                        mat.radius += (collector.radius + 7.5 - mat.radius) * beamTime;

                        let angleDiff = Math.atan2(Math.sin(collector.angle - mat.angle), Math.cos(collector.angle - mat.angle));
                        mat.angle += (angleDiff * beamTime) + toRadians(0.5);
                    }
                }
            }

            if (materialCollected) continue;

            // Refiner Interaction
            if (!mat.refined) {
                for (let c = 0; c < planet.refiners.length; c++) {


                    let refiner = planet.refiners[c];

                    if (refiner.battery < 0.5) continue;
                    
                    // polarToCartesianWrite(refiner.radius, refiner.angle, refiner);

                    let dx = Math.abs(mat.x - refiner.x);
                    let dy = Math.abs(mat.y - refiner.y);

                    if (dx > 300 || dy > 300) continue;

                    let distanceSq = (dx * dx) + (dy * dy); 

                    // Instant Collection (ALWAYS runs, even in background)
                    if (distanceSq <= 225) {
                        // if (refiner.animationScale > -1) continue;
                        refiner.mineralsStored += Math.floor(mat.value);
                        deleteMaterial(planet, m); 
                        m--; 
                        materialCollected = true;
                        break; 
                    }

                    // Instant Collection (ONLY runs in background planets)
                    if (!drawThisPlanet && distanceSq <= planetCollectionRadius**2) {
                        // if (refiner.animationScale > -1) continue;
                        refiner.mineralsStored += Math.floor(mat.value);
                        deleteMaterial(planet, m); 
                        m--; 
                        materialCollected = true;
                        break; 
                    }

                    // Tractor Beam Pull (ONLY runs on active planet!)
                    if (drawThisPlanet && distanceSq <= planetCollectionRadius**2) {
                        // if (refiner.animationScale > -1) continue;
                        mat.timeInTractorBeam += 0.05;
                        let beamTime = Math.min(mat.timeInTractorBeam, 1);
                        
                        mat.radius += (refiner.radius + 7.5 - mat.radius) * beamTime;

                        let angleDiff = Math.atan2(Math.sin(refiner.angle - mat.angle), Math.cos(refiner.angle - mat.angle));
                        mat.angle += (angleDiff * beamTime) + toRadians(0.5);
                    }

                    if (refiner.mineralsStored > refiner.radius && refiner.animationScale == -1) refiner.animationScale = 1;
                }
            }
            
            
            for (let c = 0; c < planet.compactors.length; c++) {


                let compactor = planet.compactors[c];

                if (compactor.battery < 0.5) continue;

                let dx = Math.abs(mat.x - compactor.x);
                let dy = Math.abs(mat.y - compactor.y);

                if (dx > 300 || dy > 300) continue;

                let distanceSq = (dx * dx) + (dy * dy); 

                // Instant Collection (ALWAYS runs, even in background)
                if (distanceSq <= 225) {
                    compactor.mineralsStored += Math.floor(mat.value);
                    deleteMaterial(planet, m); 
                    m--; 
                    materialCollected = true;
                    break; 
                }

                // Instant Collection (ONLY runs in background planets)
                if (!drawThisPlanet && distanceSq <= planetCollectionRadius**2) {
                    compactor.mineralsStored += Math.floor(mat.value);
                    deleteMaterial(planet, m); 
                    m--; 
                    materialCollected = true;
                    break; 
                }

                // Tractor Beam Pull (ONLY runs on active planet!)
                if (drawThisPlanet && distanceSq <= planetCollectionRadius**2) {
                    mat.timeInTractorBeam += 0.05;
                    let beamTime = Math.min(mat.timeInTractorBeam, 1);
                    
                    mat.radius += (compactor.radius + 7.5 - mat.radius) * beamTime;

                    let angleDiff = Math.atan2(Math.sin(compactor.angle - mat.angle), Math.cos(compactor.angle - mat.angle));
                    mat.angle += (angleDiff * beamTime) + toRadians(0.5);
                }
            }

            if (materialCollected) continue;

            // -----------------------------------------
            // 4. CLEANUP & PIXIJS RENDERING
            // -----------------------------------------
            if (mat.radius > 600 || mat.radius < (planet.radius - 30)) {
                mat.alpha -= 0.1;
            }

            if (mat.alpha < 0) {
                deleteMaterial(planet, m);
                m--;
                continue;
            }

            // --- THIS IS THE NEW DRAWING LINK! ---
            if (drawThisPlanet) {
                // mat.graphic.visible = true;
                
                if (mat.refined) {
                    mat.rotation += 0.05;
                    mat.graphic.scale.set(1.5);
                }

                // Directly pass the math to the visual object
                mat.graphic.alpha = mat.alpha; 
                mat.graphic.position.set(mat.x, mat.y);
                mat.graphic.rotation = mat.angle + mat.rotation;
                
            
            }
        }

        // Crystals
        for (let i = 0; i < planet.crystals.length; i++) {
            let c = planet.crystals[i];

            if (!c) continue;

            if (c.wasMined) {
                c.radius += 0.6 - planet.gravityFactor;
            }

            // Don't need to calculate crystals if ship isn't on this planet
            if (drawThisPlanet) {

                // crystalPosition = polarToCartesian(c.radius, c.angle);
                polarToCartesianWrite(c.radius, c.angle, c);

                distance = calculateDistance(c, shipPosition);

                if (distance <= 15**2) {
                    if (c.graphic) {
                        c.graphic.destroy(); 
                    }
                    planet.crystals.splice(i, 1);
                    i--;
                    crystal += Math.floor(c.crystalAmount);
                    continue;
                } 

                // 4. Check if distance is 10 or less
                if (distance <= planetCollectionRadius**2) {
                    
                    c.timeInTractorBeam += 0.05;

                    // start moving towards ship
                    c.radius += (flightRadius + 7.5 - c.radius) * Math.min(c.timeInTractorBeam, 1);

                    // Magically wraps the difference between -PI and PI
                    let angleDiff = Math.atan2(Math.sin(shipRotation - c.angle), Math.cos(shipRotation - c.angle));
                    
                    c.angle += (angleDiff * Math.min(c.timeInTractorBeam, 1)) + toRadians(0.5);
                }
            }

            // Draw crystals
            if (drawThisPlanet) {
                c.graphic.visible = true;

                c.graphic.rotation += c.rotationSpeed;
                // newCrystalPosition = polarToCartesian(c.radius, c.angle);
                c.graphic.position.set(c.x, c.y)
                
            } else {
                c.graphic.visible = false;
            }
        }



        // Power Lines

        MAX_DISTANCE_SQ = (50 + upgrades.satelliteBeamDistance.level*10) ** 2; // Maximum range (10,000)
        MAX_TARGETS = upgrades.satelliteBeamCount.level;

        const targetsBuffer = [];

        for (let i = 0; i < planet.satellites.length; i++) {
            let p = planet.satellites[i];

            // powerLineGraphic.alpha = Math.random();

            if (planet.solarFactor == 0) break;

            // 1. Get the satellite's current position
            // const satPos = polarToCartesian(p.radius, p.angle);


            targetsBuffer.length = 0;

            // let closestDistance = Infinity;
            // let targetPos = null;
            // let targetType = null; // Will be 'ship' or 'collector'
            // let closestCollector = null;

            // 2. Check distance to the ship (only on current planet)
            if (drawThisPlanet) {
                let shipDistance = calculateDistance(p, shipPosition);
                if (shipDistance < MAX_DISTANCE_SQ) {
                    targetsBuffer.push({
                        type: 'ship',
                        distance: shipDistance,
                        ref: { x: shipX, y: shipY }
                    });
                }
            }

            // Heavy math logic for background planets only runs every 5th frame
            if (!drawThisPlanet && frameCounter % 5 !== i % 5) {
                continue; // Skip this frame's calculations for this background planet
            }

            // 3. Check distance to all collectors
            for (let j = 0; j < planet.collectors.length; j++) {
                let c = planet.collectors[j];
                // let collectorPos = polarToCartesian(c.radius, c.angle);
                let collectorDistance = calculateDistance(p, c);

                if (collectorDistance <= MAX_DISTANCE_SQ) {
                    targetsBuffer.push({
                        type: 'collector',
                        distance: collectorDistance,
                        // pos: collectorPos,
                        ref: c // Save the reference so we can update its battery later
                    });
                }
            }

            // 3. Check distance to all refiners
            for (let j = 0; j < planet.refiners.length; j++) {
                let r = planet.refiners[j];
                // let refinerPos = polarToCartesian(r.radius, r.angle);
                let refinerDistance = calculateDistance(p, r);

                if (refinerDistance <= MAX_DISTANCE_SQ) {
                    targetsBuffer.push({
                        type: 'refiner',
                        distance: refinerDistance,
                        // pos: refinerPos,
                        ref: r // Save the reference so we can update its battery later
                    });
                }
            }

            // 3. Check distance to all laers
            for (let j = 0; j < planet.laserSatellites.length; j++) {
                let ls = planet.laserSatellites[j];
                // let laserPos = polarToCartesian(ls.radius, ls.angle);
                let laserDistance = calculateDistance(p, ls);

                if (laserDistance <= MAX_DISTANCE_SQ) {
                    targetsBuffer.push({
                        type: 'laser',
                        distance: laserDistance,
                        // pos: laserPos,
                        ref: ls // Save the reference so we can update its battery later
                    });
                }
            }

            // 3. Check distance to all compactors
            for (let j = 0; j < planet.compactors.length; j++) {
                let ls = planet.compactors[j];
                let compactorDistance = calculateDistance(p, ls);

                if (compactorDistance <= MAX_DISTANCE_SQ) {
                    targetsBuffer.push({
                        type: 'compactor',
                        distance: compactorDistance,
                        // pos: laserPos,
                        ref: ls // Save the reference so we can update its battery later
                    });
                }
            }

            for (const l of planet.railguns) {
                const distance = calculateDistance(p, l);
                if (distance <= MAX_DISTANCE_SQ) targetsBuffer.push({ type: 'railgun', distance, ref: l });
            }

            // Sort array from closest to furthest
             // Only sort if we have more candidates than we actually need
            if (targetsBuffer.length > MAX_TARGETS) {
                targetsBuffer.sort((a, b) => a.distance - b.distance);
            }

            const targetCount = Math.min(targetsBuffer.length, MAX_TARGETS);


            // if (finalTargets.length > 0 && p.powerStored > 0) p.powerStored -= 0.1;

            // 7. Loop through the winners, draw lines, and transfer power
            for (let t = 0; t < targetCount; t++) {
                let target = targetsBuffer[t];

                // Draw the power line to this specific target
                if (drawThisPlanet) {
                    randomWidth = 1.5 + Math.random() * 2;
                    powerLineGraphic.lineStyle(randomWidth, 0xF5D752, 1);
                    powerLineGraphic.moveTo(p.x, p.y);

                    powerLineGraphic.lineTo(target.ref.x, target.ref.y);
                }

                if (p.powerStored <= 0) continue;

                p.powerStored -= 0.1
                
                // Transfer power to the targets
                if (target.type === 'ship') {
                    energy += 0.1;
                } else {
                    target.ref.battery += 0.1;
                }
            }
        }


        SHIP_MAX_DISTANCE_SQ = 75 ** 2;
        // Ship can also transfer power if it has enough
        if (energy > 1 && drawThisPlanet && shipPowerTransfer) {

            let potentialTargets = [];

            // 3. Check distance to all collectors
            for (let j = 0; j < planet.collectors.length; j++) {
                let c = planet.collectors[j];
                // let collectorPos = polarToCartesian(c.radius, c.angle);
                let collectorDistance = calculateDistance(shipPosition, c);

                if (collectorDistance <= SHIP_MAX_DISTANCE_SQ) {
                    potentialTargets.push({
                        type: 'collector',
                        distance: collectorDistance,
                        // pos: collectorPos,
                        ref: c // Save the reference so we can update its battery later
                    });
                }
            }

            // 3. Check distance to all refiners
            for (let j = 0; j < planet.refiners.length; j++) {
                let r = planet.refiners[j];
                // let refinerPos = polarToCartesian(r.radius, r.angle);
                let refinerDistance = calculateDistance(shipPosition, r);

                if (refinerDistance <= SHIP_MAX_DISTANCE_SQ) {
                    potentialTargets.push({
                        type: 'refiner',
                        distance: refinerDistance,
                        // pos: refinerPos,
                        ref: r // Save the reference so we can update its battery later
                    });
                }
            }

            // 3. Check distance to all lasers
            for (let j = 0; j < planet.laserSatellites.length; j++) {
                let ls = planet.laserSatellites[j];
                // let laserPos = polarToCartesian(ls.radius, ls.angle);
                let laserDistance = calculateDistance(shipPosition, ls);

                if (laserDistance <= SHIP_MAX_DISTANCE_SQ) {
                    potentialTargets.push({
                        type: 'laser',
                        distance: laserDistance,
                        // pos: laserPos,
                        ref: ls // Save the reference so we can update its battery later
                    });
                }
            }

            // 4. Check distance to all compactors
            for (let j = 0; j < planet.compactors.length; j++) {
                let ls = planet.compactors[j];
                let compactorDistance = calculateDistance(shipPosition, ls);

                if (compactorDistance <= SHIP_MAX_DISTANCE_SQ) {
                    potentialTargets.push({
                        type: 'compactor',
                        distance: compactorDistance,
                        // pos: laserPos,
                        ref: ls // Save the reference so we can update its battery later
                    });
                }
            }

            for (const l of planet.railguns) {
                const distance = calculateDistance(shipPosition, l);
                if (distance <= SHIP_MAX_DISTANCE_SQ) potentialTargets.push({ type: 'railgun', distance, ref: l });
            }

            // Sort array from closest to furthest
            potentialTargets.sort((a, b) => a.distance - b.distance);

            // Choose closest targets (ship can only beam to one target)
            let finalTargets = potentialTargets.slice(0, 1);

            // if (finalTargets.length > 0 && p.powerStored > 0) p.powerStored -= 0.1;

            // 7. Loop through the winners, draw lines, and transfer power
            for (let t = 0; t < finalTargets.length; t++) {
                let target = finalTargets[t];

                // Draw the power line to this specific target
                randomWidth = 1.5 + Math.random() * 2;
                powerLineGraphic.lineStyle(randomWidth, 0xF5D752, 1);
                powerLineGraphic.moveTo(shipPosition.x, shipPosition.y);
                powerLineGraphic.lineTo(target.ref.x, target.ref.y);

                energy -= 0.1
                target.ref.battery += 0.1;
            }
        }





        // Drills
        for (let i = 0; i < planet.drills.length; i++) {
            let p = planet.drills[i];

            polarToCartesianWrite(p.radius + 6, p.angle, p);

            if (p.radius < 30) {
                p.graphic.destroy();
                p.pivot.destroy();
                planet.drills.splice(i, 1);
                i--;
                continue;
            }


            if ((p.radius > planet.radius && !p.arrived) || planet.name == "sun") {
                p.radius -= (planet.gravityFactor * 2 * (300 / p.radius) ** 2);
                // p.radius = Math.max(p.radius, planet.radius);
                p.angle = p.angle % toRadians(360);

                // if (frameCounter % 10 !== i % 10) {
                //     pushNewFireParticleTo(p.x, p.y, planet, p.graphic.width);
                // }
            } else {
                p.radius = planet.radius;
                p.arrived = true;
                p.angle = p.angle + planet.rotationSpeed;
                p.angle = p.angle % toRadians(360);
                p.productionTimer += dt;

                planetDrillRate = drillProductionRate;
                // if (planet.name == "purplePlanet") {
                //     planetDrillRate = 5000 / (1.25**(drillLevel*1.5));
                //     // console.log("The normal drill rate is " + drillProductionRate + ", the current is " + planetDrillRate);
                // }

                let targetSpawnTime = Math.max(75, planetDrillRate + p.randomTimeOffset);

                

                if (p.productionTimer >= targetSpawnTime) { 

                    p.productionTimer = 0; // Reset the timer

                    if (planet.name == "purplePlanet" && Math.random() < 0.005) {
                        spawnMinedCrystal(p, planet);
                    } else {
                        const newMaterialGraphic = new PIXI.Sprite(materialTexture);
                        newMaterialGraphic.anchor.set(0.5);
                        drillPos = polarToCartesian(p.radius + 6, p.angle);
                        newMaterialGraphic.position.set(drillPos.x, drillPos.y);
                        newMaterialGraphic.visible = drawThisPlanet; // Hide if spawning on another planet
                        materialContainer.addChild(newMaterialGraphic);

                        planet.materialsToCollect.push({
                            radius: p.radius+6,
                            angle: p.angle,
                            rotation: 0,
                            radiusChange: 0.6 - planet.gravityFactor,
                            angleChange: 0,
                            alpha: 1,
                            timeInTractorBeam: 0,
                            value: 1,
                            refined: false,
                            x: drillPos.x,
                            y: drillPos.y,

                            graphic: newMaterialGraphic
                        });
                    }
                }
            }

            // Draw drills
            if (drawThisPlanet) {
                p.pivot.visible = true;
                
                // Rotate the pivot from the center
                p.pivot.rotation = p.angle; 
                
                // Push the graphic out from the center to match the radius
                p.graphic.x = p.radius; 
            } else {
                p.pivot.visible = false;
            }
        }


        // Solar Satellites
        for (let i = 0; i < planet.satellites.length; i++) {
            let p = planet.satellites[i];

            // 1. Always update your core math variable first (so background logic works!)
            p.angle += p.rotationSpeed; 
            p.angle = p.angle % toRadians(360);

            p.productionTimer += dt;

            if (p.productionTimer >= 300) { 
                p.powerStored += 0.1 * planet.solarFactor + upgrades.satelliteEfficiency.level/20;
                p.productionTimer = 0;
            }

            p.powerStored = Math.min(p.powerStored, 500);

            // Draw Satellites
            if (drawThisPlanet) {
                p.pivot.visible = true;
            
                p.pivot.rotation = p.angle; 
                p.graphic.x = p.radius; 
                
                // Face the sun
                p.graphic.rotation = planet.currentOrbitRotation - p.angle; 
                
            } else {
                p.pivot.visible = false;
            }
        }

        // Refiners
        for (let c = 0; c < planet.refiners.length; c++) {
            let p = planet.refiners[c];

            p.battery = Math.max(p.battery, 0);

            p.angle += p.orbitSpeed; 
            p.angle = p.angle % toRadians(360);

            // Only rotate if collector has battery
            if (p.battery > 1) {
                p.rotation += p.rotationSpeed * Math.abs(p.animationScale);
            } else if (p.battery > 0) {
                p.rotation += p.rotationSpeed * (p.battery) * Math.abs(p.animationScale);
            }
            

            p.battery -= 0.005;

            if (p.animationScale > -1) p.animationScale -= 0.05;
            p.animationScale = Math.round(p.animationScale * 100) / 100;

            refiner = p;

            // At the middle of the refine animation, push the new material
            if (refiner.animationScale == -0.95) {
                // Create the graphic
                const newMaterialGraphic = new PIXI.Sprite(bigMaterialTexture);
                newMaterialGraphic.anchor.set(0.5);
                newMaterialGraphic.position.set(refiner.x, refiner.y);
                newMaterialGraphic.visible = drawThisPlanet; // Hide if spawning on another planet
                bigMaterialContainer.addChild(newMaterialGraphic);

                // The halfway orbit radius is the average of the max radius and the planet radius
                let halfwayOrbit = (450 + planet.radius + 15)/2;
                let radiusChangeModifier = 1;
            
                if (refiner.radius > halfwayOrbit) radiusChangeModifier = -1;

                // Push the refined material
                planet.materialsToCollect.push({
                    radius: refiner.radius+6,
                    angle: refiner.angle,
                    rotation: 0,
                    radiusChange: (0.6 - planet.gravityFactor)*radiusChangeModifier,
                    angleChange: 0,
                    alpha: 1,
                    timeInTractorBeam: 0,
                    value: refiner.mineralsStored * (upgrades.refinerMultiplier.level+1),
                    refined: true,
                    x: refiner.x,
                    y: refiner.y,

                    graphic: newMaterialGraphic
                });

                refiner.mineralsStored = 0;
            }

            // Draw Refiners
            if (drawThisPlanet) {
                p.pivot.visible = true;
                
                // 2. Sync the pivot to the math
                p.pivot.rotation = p.angle; 
                
                // 3. Push the graphic out from the center to match the radius
                p.graphic.x = p.radius; 
                
                // 4. THE FIX: Target Rotation MINUS Parent Rotation
                p.graphic.rotation = p.rotation; 

                p.arms.scale.set(Math.abs(p.animationScale));
                
            } else {
                p.pivot.visible = false;
            }
        }


        // Collectors
        for (let c = 0; c < planet.collectors.length; c++) {
            let p = planet.collectors[c];

            p.battery = Math.max(p.battery, 0);

            p.angle += p.orbitSpeed; 
            p.angle = p.angle % toRadians(360);

            // Only rotate if collector has battery
            if (p.battery > 1) {
                p.rotation += p.rotationSpeed;
            } else if (p.battery > 0) {
                p.rotation += p.rotationSpeed * (p.battery);
            }

            p.battery -= 0.005;

            // Draw Collectors
            if (drawThisPlanet) {
                p.pivot.visible = true;
                
                // 2. Sync the pivot to the math
                p.pivot.rotation = p.angle; 
                
                // 3. Push the graphic out from the center to match the radius
                p.graphic.x = p.radius; 
                
                // 4. THE FIX: Target Rotation MINUS Parent Rotation
                p.graphic.rotation = p.rotation; 
                
            } else {
                p.pivot.visible = false;
            }
        }

        // // Compactors
        // for (let c = 0; c < planet.compactors.length; c++) {
        //     let p = planet.compactors[c];

        //     p.battery = Math.max(p.battery, 0);

        //     p.angle += p.orbitSpeed; 
        //     p.angle = p.angle % toRadians(360);

        //     // Only rotate if compactor has battery
        //     if (p.battery > 1) {
        //         p.rotation += p.rotationSpeed;
        //     } else if (p.battery > 0) {
        //         p.rotation += p.rotationSpeed * (p.battery);
        //     }

        //     p.battery -= 0.005;

        //     // Comet Compacting

        //     p.displayStored ??= p.mineralsStored;

        //     const CAP = 500000;
        //     const targetStored = Math.min(p.mineralsStored, CAP); 
        //     p.displayStored += (targetStored - p.displayStored) * 0.05;

        //     // Snap if close enough
        //     if (Math.abs(targetStored - p.displayStored) < 0.05) p.displayStored = targetStored;

        //     let scaling = 25000;

        //     p.cometGraphic.scale.set(p.displayStored/scaling);

        //     const baseSize = 12.5;
        //     currentSize = Math.max(baseSize, (p.displayStored/scaling));

        //     p.corners.topLeft.position.set(-currentSize, currentSize);
        //     p.corners.topRight.position.set(currentSize, currentSize);
        //     p.corners.bottomRight.position.set(currentSize, -currentSize);
        //     p.corners.bottomLeft.position.set(-currentSize, -currentSize);

        //     // Only launch once the visual has actually grown to full size
        //     if (p.mineralsStored >= CAP && p.displayStored >= CAP - 5) {
        //         p.mineralsStored = 0;
        //         spawnCometAt(planet, p.x, p.y, 100);
        //         // p.displayStored = 0;   // uncomment to snap empty instead of shrinking back smoothly
        //     }

        //     // Draw Collectors
        //     if (drawThisPlanet) {
        //         p.pivot.visible = true;
                
        //         // 2. Sync the pivot to the math
        //         p.pivot.rotation = p.angle; 
                
        //         // 3. Push the graphic out from the center to match the radius
        //         p.graphic.x = p.radius; 
                
        //         // 4. THE FIX: Target Rotation MINUS Parent Rotation
        //         p.graphic.rotation = p.rotation; 
                
        //     } else {
        //         p.pivot.visible = false;
        //     }
        // }

        // Compactors
        for (let c = 0; c < planet.compactors.length; c++) {
            let p = planet.compactors[c];

            const CYCLE = 10000;  // ms between checks
            COMPACTOR_MAX = 5000;
            
            const MAX_SCALE = 25;  // 50 pixels wide, the size of a large comet
            const ARM_START = 12.5; // arms stay here until the square reaches them
            const MINIMUM = ARM_START / MAX_SCALE * COMPACTOR_MAX; // 2500
            

            p.battery = Math.max(p.battery, 0);
            p.angle = (p.angle + p.orbitSpeed) % toRadians(360);

            // Only rotate if compactor has battery
            if (p.battery > 0) p.rotation += p.rotationSpeed * Math.min(p.battery, 1);
            p.battery -= 0.005;

            // Every 30 seconds, release a comet if there's enough
            p.cycleTimer = (p.cycleTimer ?? 0) + dt;
            if (p.cycleTimer >= CYCLE) {
                p.cycleTimer = 0;
                if (p.mineralsStored >= MINIMUM) {
                    // 50 to 150, the same range as your natural comets
                    const size = Math.max(50, 150 * Math.min(p.mineralsStored / COMPACTOR_MAX, 1));
                    spawnCometAt(planet, p.x, p.y, size);
                    p.mineralsStored = 0;
                }
            }

            const stored = Math.min(p.mineralsStored, COMPACTOR_MAX);

            p.displayStored ??= stored;
            p.displayStored += (stored - p.displayStored) * 0.05;

            const scalePerMineral = MAX_SCALE / COMPACTOR_MAX;

            // The square grows smoothly, but empties instantly on release
            p.cometGraphic.scale.set(Math.min(p.displayStored, stored) * scalePerMineral);

            // The arms always move smoothly
            const armDistance = Math.max(ARM_START, p.displayStored * scalePerMineral);
            p.corners.topLeft.position.set(-armDistance, armDistance);
            p.corners.topRight.position.set(armDistance, armDistance);
            p.corners.bottomRight.position.set(armDistance, -armDistance);
            p.corners.bottomLeft.position.set(-armDistance, -armDistance);

            // Draw
            p.pivot.visible = drawThisPlanet;
            p.pivot.rotation = p.angle;
            p.graphic.x = p.radius;
            p.graphic.rotation = p.rotation;
        }


        // Lasers
        for (let c = 0; c < planet.laserSatellites.length; c++) {
            let laserSat = planet.laserSatellites[c];

            laserSat.angle += laserSat.rotationSpeed; 
            laserSat.angle = laserSat.angle % toRadians(360);

            let shootingComet = false;

            cometOnScreen = false;


            if (laserSat.battery && laserSat.battery > 0) {
                closestCometOrLens = null;
                smallestDistance = Infinity;

                // Find closest comet
                for (let j = 0; j < planet.comets.length; j++) {
                    let comet = planet.comets[j];

                    // Skip if comets are outside the orbit radius
                    let dxFromCenter = comet.currentX - 500;
                    let dyFromCenter = comet.currentY - 500;
                    let distFromCenterSq = (dxFromCenter * dxFromCenter) + (dyFromCenter * dyFromCenter);
                    let maxRadius = 475 + collectionRadius / 2;

                    if (distFromCenterSq >= (maxRadius * maxRadius)) continue;

                    cometOnScreen = true;

                    distanceToComet = calculateDistance(laserSat, comet);

                    // If out of range, go to next comet for checking
                    // LASER RANGE
                    // if (distanceToComet > (100 * upgrades.laserRange.level * 2) ** 2) continue;

                    if (distanceToComet < smallestDistance && !isLaserBlocked(laserSat, comet, planet)) {
                        smallestDistance = distanceToComet;
                        closestCometOrLens = comet;
                        shootingComet = true;
                    }
                }


                

                // Rotate and Beam the closest comet
                if  (closestCometOrLens != null) {

                    laserSat.battery -= 0.025;

                    // If the closest thing was a comet
                    if (shootingComet) {
                        damagePerFrame = 0.05 * upgrades.laserPower.level/2;
                        closestCometOrLens.material -= damagePerFrame;
                    }


                        
                    // drawLine = isLaserBlocked(laserSatPosition, closestCometPosition, planet);
                    drawLine = false;

                    let dy = closestCometOrLens.y - laserSat.y;
                    let dx = closestCometOrLens.x - laserSat.x;
                    
                    // 1. Calculate the angle we WANT to be at
                    let targetAngle = Math.atan2(dy, dx);

                    // 2. Calculate the difference between current and target
                    let angleDiff = targetAngle - laserSat.rotation;

                    // 3. Normalize the angle to ensure the satellite takes the shortest path
                    // This prevents the "360-degree spin" bug
                    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
                    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;

                    // 4. Smoothly increment the rotation
                    let rotationSpeed = 0.2; // Adjust this for "weight"
                    if (Math.abs(angleDiff) > 0.01) {
                        laserSat.rotation += angleDiff * rotationSpeed;
                    } else {
                        laserSat.rotation = targetAngle; // Snap to target if very close
                    }
                    
                    // Draw the blue laser beam
                    if (!drawLine && drawThisPlanet) {
                        laserLineGraphic.lineStyle(Math.random() * 0.05 + Math.random() * 5, 0x3083DC, Math.min(laserSat.battery+0.1, 1));
                        laserLineGraphic.moveTo(laserSat.x, laserSat.y);
                        laserLineGraphic.lineTo(closestCometOrLens.x, closestCometOrLens.y);
                    }
                }
            }

            

            // Draw Laser Satellites
            if (drawThisPlanet) {
                laserSat.pivot.visible = true;
                
                // 2. Sync the pivot to the math
                laserSat.pivot.rotation = laserSat.angle; 

                laserSat.graphic.x = laserSat.radius;
                
                // 4. THE FIX: Target Rotation MINUS Parent Rotation
                laserSat.graphic.rotation = laserSat.rotation - laserSat.angle; 
                
            } else {
                laserSat.pivot.visible = false;
            }
        }

        // railguns
        for (const l of planet.railguns) {
            // Converts railguns you placed while they still landed
            if (l.orbitSpeed === undefined) {
                Object.assign(l, { radius: planet.radius + 60, orbitSpeed: 0.005, rotation: l.angle, battery: 0 });
            }

            l.angle = (l.angle + l.orbitSpeed) % toRadians(360);
            polarToCartesianWrite(l.radius, l.angle, l);

            const canSee = c => Math.hypot(c.x - 500, c.y - 500) < 475 && !isLaserBlocked(l, c, planet);

            // Drop a target that has gone or is out of sight
            if (l.target && (!planet.comets.includes(l.target) || !canSee(l.target))) l.target = null;

            const firing = Boolean(l.target);

            // Only look for and turn towards comets when powered, like the lasers
            const aim = l.battery > 0 && (l.target || planet.comets
                .filter(c => c.timesSplit < 2 && canSee(c))
                .sort((a, b) => Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y))[0]);

            let turn = 0; // how far it still has to rotate
            if (aim) {
                const wanted = Math.atan2(aim.y - l.y, aim.x - l.x);
                turn = Math.atan2(Math.sin(wanted - l.rotation), Math.cos(wanted - l.rotation));
                l.rotation += turn * 0.2;
            }

            if (firing) {
                l.beamTime -= dt;
                l.battery = Math.max(0, l.battery - 0.01);

                if (l.beamTime <= 0) {
                    l.target.splittingAmount = 0; // your comet loop splits it
                    l.target = null;
                } else if (l.battery <= 0) {
                    l.target = null; // out of power
                } else if (drawThisPlanet) {
                    laserLineGraphic.lineStyle(Math.random() * 0.05 + Math.random() * 5, 0xEF233C, 1);
                    laserLineGraphic.moveTo(l.x, l.y);
                    laserLineGraphic.lineTo(l.target.x, l.target.y);
                }
            } else {
                l.reload += dt;

                // Fire once reloaded, powered and facing the comet
                if (aim && l.reload >= 3000 && Math.abs(turn) < 0.1) {
                    l.target = aim;
                    l.beamTime = 1000;
                    l.reload = 0;
                }
            }

            l.pivot.visible = drawThisPlanet;
            l.pivot.rotation = l.angle;
            l.graphic.x = l.radius;
            l.graphic.rotation = l.rotation - l.angle;
        }


        // Comets Loop
        for (let i = 0; i < planet.comets.length; i++) {
            let comet = planet.comets[i];

            

            // Comets don't orbit the planet, they pass by
            comet.progress += comet.speed;
            comet.rotation += comet.rotationSpeed;

            comet.currentX = comet.startX + (comet.finishX - comet.startX) * comet.progress;
            comet.currentY = comet.startY + (comet.finishY - comet.startY) * comet.progress;

            comet.x = comet.currentX;
            comet.y = comet.currentY;

            // if (frameCounter % 2 !== i % 2) {
            //     pushNewFireParticleTo(comet.x, comet.y, planet, comet.graphic.width);
            // }
            

            if (comet.progress >= 1.0) {
                if (comet.graphic) comet.graphic.destroy();
                planet.comets.splice(i, 1);
                i--;
                continue;
            }

            // Comet has been split!
            if (comet.splittingAmount <= 0) {

                // Spawn two new comets
                spawnSplitComet(planet, comet.currentX, comet.currentY, comet);
                spawnSplitComet(planet, comet.currentX, comet.currentY, comet);

                // Delete the original comet
                if (comet.graphic) {
                    comet.graphic.destroy();
                }
                
                planet.comets.splice(i, 1);
                i--; 
                continue; 
            }

            // Check if the comet is destroyed
            if (comet.material <= 0) {
                spawnCrystal(comet, planet);

                // spawnSplitComet(planet, comet.currentX, comet.currentY, comet);
                
                // NEW: Destroy the PixiJS graphic to free up memory
                if (comet.graphic) {
                    comet.graphic.destroy();
                }
                
                planet.comets.splice(i, 1);
                i--; 
                continue; 
            }   

            // --- NEW PIXIJS DRAWING LINK ---
            if (drawThisPlanet && comet.graphic) {
                comet.graphic.visible = true;
                comet.graphic.position.set(comet.currentX, comet.currentY);
                comet.graphic.rotation = comet.rotation;
                
                // 1. Get the 1.0 to 0.0 damage ratio
                let scaleRatio = comet.material / comet.initialMaterial;

                // 2. Calculate the intended visual size (Material / 3) divided by your base texture size (16)
                let visualMultiplier = (comet.initialMaterial / 3) / 16; 

                // 3. Apply both 
                comet.graphic.scale.set(scaleRatio * visualMultiplier);
                
            } else if (comet.graphic) {
                comet.graphic.visible = false;
            }
        }

        

    }

    // Ship
    shipGraphic.position.set(shipPosition.x, shipPosition.y);
    shipGraphic.rotation = shipRotation;

    
    

    // Fire
    for (let i = 0; i < MAX_FIRE; i++) {
        let sprite = fireSprites[i];
        
        if (sprite.life > 0) {
            sprite.life -= shipRotationSpeed;
            
            sprite.scale.x -= 0.02;
            sprite.scale.y -= 0.02;
            sprite.alpha -= 0.01;

            
            // let coords = polarToCartesian(sprite.flightRadius, sprite.flightAngle);
            // sprite.position.set(coords.x, coords.y);
            let cx = 500 + sprite.flightRadius * Math.cos(sprite.flightAngle);
            let cy = 500 + sprite.flightRadius * Math.sin(sprite.flightAngle);
            sprite.position.set(cx, cy);

            sprite.rotation = sprite.flightAngle;

            if (sprite.alpha <= 0 || sprite.scale.x <= 0 || sprite.life <= 0) {
                sprite.life = 0; 
                sprite.alpha = 0; 
            }
        }
    }

    for (let i = 0; i < fireParticles.length; i++) {
        fireParticle = fireParticles[i];

        if (currentPlanet != fireParticle.onPlanet) {
            fireParticle.graphic.visible = false;
            continue;
        };

        fireParticle.graphic.visible = true;

        fireParticle.life -= 0.05;

        fireParticle.graphic.scale.x -= 0.02;
        fireParticle.graphic.scale.y -= 0.02;
        fireParticle.graphic.alpha -= 0.01;

        if (fireParticle.graphic.alpha <= 0 || fireParticle.graphic.scale.x <= 0 || fireParticle.life <= 0) {
            fireParticle.graphic.destroy(); 
            fireParticles.splice(i, 1);
            i--;
            continue;
        }
    }

    // Alien Ships
        if (currentPlanet.name == "greenPlanet") {
            alienShipsContainer.visible = true;

            

            alienShipsContainer.rotation += changeShipSpeed(265);

            for (let i = 0; i < alienShips.length; i++) {
                let alienShip = alienShips[i];

                // When energy has been transferred, get new item and hide text
                if (alienShip.energyLeft <= 0 && alienShip.status == "waiting") {
                    if (alienShip.item.resourceType == "material") material += alienShip.item.reward;
                    if (alienShip.item.resourceType == "crystal") crystal += alienShip.item.reward;

                    alienShip.item = getRandomItem();
                    alienShip.energyLeft = alienShip.item.itemCost;

                    alienShipTextContainer.visible = false;

                    alienShip.status = "dropping";
                    continue;
                }

                if (alienShip.status == "dropping") {
                    alienShip.orbitRadius -= 0.5;
                    alienShip.graphic.x = alienShip.orbitRadius;

                    if (alienShip.orbitRadius < 50) alienShip.status = "rising";
                    continue;
                }

                if (alienShip.status == "rising") {
                    alienShip.orbitRadius += 0.5;
                    alienShip.graphic.x = alienShip.orbitRadius;

                    if (alienShip.orbitRadius >= 265) alienShip.status = "waiting";
                    continue;
                }

                alienShipOneText.text = alienShip.energyLeft;
                alienShipOneTextItem.text = alienShip.item.itemText;
                alienShipOneTextItem.style.fill = alienShip.item.textColour;

                alienShip.graphic.x = alienShip.orbitRadius;

                alienShipTextContainer.visible = true;

                
                

                polarToCartesianWrite(alienShip.orbitRadius, alienShipsContainer.rotation, alienShip);
                alienShipOneText.position.set(alienShip.x, alienShip.y + 40);
                alienShipOneTextItem.position.set(alienShip.x, alienShip.y - 45);
                
                if (alienShip.status !== "waiting") {
                    continue;
                }

                let dx = Math.abs(alienShip.x - shipPosition.x);
                let dy = Math.abs(alienShip.y - shipPosition.y);

                if (energy < 1) continue;
                if (dx > 300 && dy > 300) continue;

                let distanceSq = (dx * dx) + (dy * dy); 

                if (distanceSq <= 10000) {
                    let randomWidth = Math.random() * 5;
                    powerLineGraphic.lineStyle(randomWidth, 0xF5D752, 1);

                    // powerLineGraphic.lineStyle(3, 0xF5D752, 1);
                    powerLineGraphic.moveTo(alienShip.x, alienShip.y);
                    powerLineGraphic.lineTo(shipPosition.x, shipPosition.y);

                    alienShip.energyLeft -= 1;
                    energy -= 1;
                    alienShipOneText.text = alienShip.energyLeft;
                }

                
            }

            
        } else {
            alienShipsContainer.visible = false;
            alienShipTextContainer.visible = false;
        }

    // Probes
    for (let i = 0; i < probes.length; i++) {
        let p = probes[i];

        if (p.probeProgress < 1.0) {
            // Track the previous progress so we know exactly how much distance is left
            let prevProgress = p.probeProgress;
            
            p.probeProgress += p.probeSpeed;
            if (p.probeProgress > 1.0) p.probeProgress = 1.0; 

            // 1. UPDATE RADIUS
            let r1 = p.originPlanet.orbitRadius;
            let r2 = p.targetPlanet.orbitRadius;
            p.currentRadius = r1 + (r2 - r1) * p.probeProgress;

            // 2. CALCULATE SHORTEST PATH FROM PROBE TO TARGET
            let targetAngle = p.targetPlanet.currentOrbitRotation;
            let diff = targetAngle - p.currentAngle;

            // Force the difference to be between -180 and 180 degrees
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;

            // 3. APPLY ROTATION
            let remainingProgress = 1.0 - prevProgress;
            if (remainingProgress > 0) {
                // Calculate what fraction of the remaining angle we need to cover this frame
                let stepFraction = p.probeSpeed / remainingProgress;
                
                // Move the probe's angle by that fraction (capped at 1.0 so it snaps perfectly at the end)
                p.currentAngle += diff * Math.min(stepFraction, 1.0); 
            }

            p.productionTimer += dt;

            if (p.productionTimer >= 500) { 
                p.productionTimer = 0; // Reset the timer

                createProbeParticle(p);
            }
        }

        probePosition = polarToCartesian(p.currentRadius, p.currentAngle);
        p.graphic.rotation = p.currentAngle;
        p.graphic.position.set(probePosition.x, probePosition.y);

        if (p.probeProgress >= 1) {
            if (p.graphic) {
                p.graphic.destroy(); 
            }
            probes.splice(i, 1);
            i--;
            p.targetPlanet.landedProbes += 1;
        }
    }

    // Probe Particles
    for (let j = 0; j < probeParticles.length; j++) {
        let p = probeParticles[j];

        // Fade the graphic out directly
        // Note: I increased this from 0.002 to 0.02 so the tail isn't infinitely long
        p.graphic.alpha -= 0.002; 

        // Cleanup when it goes completely transparent
        if (p.graphic.alpha <= 0) {
            p.graphic.destroy(); // Safely removes it from memory
            probeParticles.splice(j, 1);
            j--;
        }
    }
});

loadGame();
drawPlanetAndShadow();
updateLabels();

currentPlanet.graphics.addChild(systemShipPivot);
