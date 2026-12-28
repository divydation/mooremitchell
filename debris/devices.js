// Everything about devices. To add a new one:
//   1. add an entry to DEVICES
//   2. add its list to getBaseDevices() and its price to baseCosts (setup.js)
//   3. add its button (index.html) and its behaviour (loop.js)
// Saving, loading, deleting and resetting then work by themselves.

const DEVICES = {
    drill: {
        list: 'drills', cost: 'drillCostMaterial', growth: 1.2,
        data: () => ({ tangentVelocity: 0, inwardsVelocity: currentPlanet.gravityFactor, arrived: false, materialStored: 0, productionTimer: 0, randomTimeOffset: Math.random() * 50 }),
        draw() {
            const drillGraphic = new PIXI.Graphics();
            drillGraphic.beginFill(0xFFFFFF);
            drillGraphic.drawRect(0, -5, 10, 10); 
            drillGraphic.endFill();

            // 3. Nest them together and add to the solar system
            return { graphic: drillGraphic };
        }
    },

    satellite: {
        list: 'satellites', cost: 'satelliteCostMaterial', growth: 1.1,
        data: () => ({ rotationSpeed: shipRotationSpeed, powerStored: 0, productionTimer: 0 }),
        draw() {
            const satelliteGraphic = new PIXI.Graphics();

            const satelliteSize = 20;

            satelliteGraphic.beginFill(0xFFFFFF);
            satelliteGraphic.drawRect(-satelliteSize/8, -satelliteSize, satelliteSize/4, satelliteSize*2); 
            satelliteGraphic.endFill();
            satelliteGraphic.beginFill(0xFFFFFF);
            satelliteGraphic.drawCircle(0, 0, satelliteSize/2); 
            satelliteGraphic.endFill();
            return { graphic: satelliteGraphic };
        }
    },

    collector: {
        list: 'collectors', cost: 'collectorCostMaterial', growth: 1.1,
        data: () => ({ orbitSpeed: shipRotationSpeed, rotation: 0, rotationSpeed: 0.1, mineralsStored: 0, battery: 0 }),
        draw() {
            const collectorGraphic = new PIXI.Graphics();

            const collectorsize = 20;
            const wingSize = 15;

            collectorGraphic.beginFill(0xFFFFFF);
            collectorGraphic.drawRect(-(collectorsize/2), -(collectorsize/2), collectorsize, collectorsize);
            collectorGraphic.endFill();

            collectorGraphic.lineStyle(5, 0xffffff);
            collectorGraphic.moveTo(wingSize, -(wingSize));
            collectorGraphic.lineTo(-wingSize,wingSize);

            collectorGraphic.moveTo(-wingSize, -wingSize);
            collectorGraphic.lineTo(wingSize,wingSize);
            return { graphic: collectorGraphic };
        }
    },

    refiner: {
        list: 'refiners', cost: 'refinerCostMaterial', growth: 1.1,
        data: () => ({ orbitSpeed: shipRotationSpeed, rotation: 0, rotationSpeed: 0.1, mineralsStored: 0, battery: 0, animationScale: -1 }),
        draw() {
            const refinerGraphic = new PIXI.Graphics();
            const refinerGraphicArms = new PIXI.Graphics();

            // Configuration Parameters
            const circleRadius = 10; // Define the center circle size
            const lineLength = 17.5; // Total length of the main radiating lines (L)
            const crossbarWidth = 12.5; // Total width of the T crossbar (C)
            const lineColor = 0xFFFFFF; // White
            const lineThickness = 4;

            // Define the angles for 120-degree spacing
            const angles = [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3];

            // 1. Draw the central circle
            refinerGraphic.beginFill(lineColor);
            refinerGraphic.drawCircle(0, 0, circleRadius);
            refinerGraphic.endFill();

            // Set line style for lines and crossbars
            refinerGraphicArms.lineStyle(lineThickness, lineColor);

            angles.forEach((angle) => {
                // 2. Draw the main radiating lines (from center to end of L)
                const endX = Math.cos(angle) * lineLength;
                const endY = Math.sin(angle) * lineLength;
                refinerGraphicArms.moveTo(0, 0);
                refinerGraphicArms.lineTo(endX, endY);

                // 3. Draw the T crossbars
                // To be perpendicular to the line, the crossbar angle is shifted by 90 degrees (PI/2)
                const crossbarAngle = angle + Math.PI / 2;
                const halfC = crossbarWidth / 2;

                const c1X = endX + Math.cos(crossbarAngle) * halfC;
                const c1Y = endY + Math.sin(crossbarAngle) * halfC;
                const c2X = endX - Math.cos(crossbarAngle) * halfC;
                const c2Y = endY - Math.sin(crossbarAngle) * halfC;

                refinerGraphicArms.moveTo(c1X, c1Y);
                refinerGraphicArms.lineTo(c2X, c2Y);
            });
            

            refinerGraphic.addChild(refinerGraphicArms);

            return { graphic: refinerGraphic, arms: refinerGraphicArms };
        }
    },

    laserSatellite: {
        list: 'laserSatellites', cost: 'laserSatelliteCostMaterial', growth: 1.1,
        data: () => ({ orbitSpeed: shipRotationSpeed, rotation: 0, rotationSpeed: shipRotationSpeed, damageStored: 0, productionTimer: 0, timeSinceLastShot: 0, battery: 0 }),
        onDeploy: d => { d.graphic.x = d.radius - 6.5; },
        draw() {
            const laserGraphic = new PIXI.Graphics();

            const satelliteSize = 15;

            laserGraphic.beginFill(0xFFFFFF);
            laserGraphic.drawRect(-satelliteSize/8, -satelliteSize, satelliteSize/4, satelliteSize*2);
            laserGraphic.drawRect(-satelliteSize, -satelliteSize/2, satelliteSize, satelliteSize);
            laserGraphic.arc(satelliteSize/2,0,satelliteSize/2, toRadians(90), toRadians(270));
            laserGraphic.endFill();

            return { graphic: laserGraphic };
        }
    },

    

    compactor: {
        list: 'compactors', cost: 'compactorCostMaterial', growth: 1.3,
        data: () => ({ orbitSpeed: shipRotationSpeed, rotation: 0, rotationSpeed: 0.025, mineralsStored: 0, battery: 0 }),
        draw() {
            const compactorGraphic = new PIXI.Graphics();
            const compactorCometGraphic = new PIXI.Graphics();

            const wingSize = 10;

            // Center circle
            compactorGraphic.lineStyle(5, 0xffffff);
            compactorGraphic.drawCircle(0, 0, 1);

            // 1. Create the 4 individual corner graphics (drawn relative to local vertex 0,0)
            const topLeft = new PIXI.Graphics();
            topLeft.lineStyle(5, 0xffffff);
            topLeft.moveTo(0, -wingSize);
            topLeft.lineTo(0, 0);
            topLeft.lineTo(wingSize, 0);

            const topRight = new PIXI.Graphics();
            topRight.lineStyle(5, 0xffffff);
            topRight.moveTo(0, -wingSize);
            topRight.lineTo(0, 0);
            topRight.lineTo(-wingSize, 0);

            const bottomRight = new PIXI.Graphics();
            bottomRight.lineStyle(5, 0xffffff);
            bottomRight.moveTo(0, wingSize);
            bottomRight.lineTo(0, 0);
            bottomRight.lineTo(-wingSize, 0);

            const bottomLeft = new PIXI.Graphics();
            bottomLeft.lineStyle(5, 0xffffff);
            bottomLeft.moveTo(0, wingSize);
            bottomLeft.lineTo(0, 0);
            bottomLeft.lineTo(wingSize, 0);

            // Comet Square
            // compactorCometGraphic.beginFill(0x646464);
            compactorCometGraphic.beginFill(0x2EBFA5);
            compactorCometGraphic.drawRect(-1, -1, 2, 2);
            compactorCometGraphic.endFill();

            // Assemble hierarchy
            compactorGraphic.addChild(compactorCometGraphic);
            compactorGraphic.addChild(topLeft);
            compactorGraphic.addChild(topRight);
            compactorGraphic.addChild(bottomRight);
            compactorGraphic.addChild(bottomLeft);

            return { graphic: compactorGraphic, cometGraphic: compactorCometGraphic, corners: { topLeft, topRight, bottomRight, bottomLeft } };
        }
    },

    railgun: {
        list: 'railguns', cost: 'railgunCostMaterial', growth: 1.2,
        data: () => ({ orbitSpeed: shipRotationSpeed, rotation: shipRotation, battery: 0, reload: 0, beamTime: 0 }),
        draw() {
            const g = new PIXI.Graphics();

            const circleSize = 7;   // radius of the base circle
            const bladeLength = 20; // how far the prongs reach
            const bladeWidth = 7;   // thickness of each prong at its base
            const gap = 7;          // space between the prongs
            const satelliteSize = 15;

            g.beginFill(0xFFFFFF);
            // g.drawCircle(0, 0, circleSize);

            // one prong on each side
            for (const side of [-1, 1]) {
                const inner = side * gap / 2;
                const outer = side * (gap / 2 + bladeWidth);
                g.drawPolygon([0, inner, bladeLength, inner, 0, outer]);
            }

            g.drawRect(-satelliteSize/8, -satelliteSize, satelliteSize/4, satelliteSize*2);
            g.drawRect(-satelliteSize, -satelliteSize/2, satelliteSize, satelliteSize);
            g.endFill();

            return { graphic: g };
        }
    },
};

const CAMERA_LISTS = Object.values(DEVICES).map(t => t.list).filter(list => list !== 'drills');

// Draws a device and attaches its Pixi objects. Used for new and loaded devices.
function attachGraphics(type, device) {
    const pivot = new PIXI.Container();
    pivot.position.set(500, 500);
    const parts = DEVICES[type].draw();
    pivot.addChild(parts.graphic);
    planetScene.addChild(pivot);
    return Object.assign(device, parts, { pivot });
}

function deploy(type) {
    const { list, cost, growth, data, onDeploy } = DEVICES[type];
    const price = currentPlanet[cost];
    if (!(material >= price)) return;
    material -= price;
    currentPlanet[cost] = Math.floor(price * growth);

    const device = attachGraphics(type, {
        radius: flightRadius + 12.5,
        angle: shipRotation,
        deployedAt: Date.now(),
        ...data()
    });
    onDeploy?.(device);
    currentPlanet[list].unshift(device); // newest first
}

// Destroying a pivot with { children: true } removes everything drawn inside it
function removeGraphics(device) {
    device.pivot.destroy({ children: true });
}

function destroyDevice(device = focusedDevice) {
    if (!device) return;
    device.isBeingDestroyed = true;
    const planet = currentPlanet;

    // Allow time for goodbye
    setTimeout(() => {
        const list = CAMERA_LISTS.map(name => planet[name]).find(l => l.includes(device));
        if (!list) return;
        list.splice(list.indexOf(device), 1);
        removeGraphics(device);

        if (lastFocusedDevice === device) lastFocusedDevice = null;
        if (focusedDevice === device) cycleNextDevice();
    }, 1000);
}

function resetCurrentPlanet() {
    Object.values(DEVICES).forEach(({ list }) => {
        currentPlanet[list].forEach(removeGraphics);
        currentPlanet[list] = [];
    });
    ['materialsToCollect', 'crystals'].forEach(list => {
        currentPlanet[list].forEach(item => item.graphic.destroy());
        currentPlanet[list] = [];
    });

    currentPlanet.drillCostMaterial = 5;
    currentPlanet.satelliteCostMaterial = 25;
    currentPlanet.collectorCostMaterial = 50;
    currentPlanet.laserSatelliteCostMaterial = 50;
    currentPlanet.refinerCostMaterial = 5000;
    currentPlanet.compactorCostMaterial = 10000;
    currentPlanet.railgunCostMaterial = 2000;
}

// Camera Settings
let focusedDevice = null;
let lastFocusedDevice = null;
let allDevicesOnPlanet = [];
let currentDeviceIndex = 0;
let isZoomedIn = false;

// Every device except drills, newest first
function refreshDeviceList() {
    allDevicesOnPlanet = CAMERA_LISTS
        .flatMap(list => currentPlanet[list])
        .sort((a, b) => (b.deployedAt ?? 0) - (a.deployedAt ?? 0));
}

function focusDeviceAtIndex(index) {
    if (allDevicesOnPlanet.length === 0) {
        focusedDevice = null;
        isZoomedIn = false;
        return;
    }
    // Wrap in both directions (works for negative index too)
    currentDeviceIndex = ((index % allDevicesOnPlanet.length) + allDevicesOnPlanet.length) % allDevicesOnPlanet.length;
    focusedDevice = allDevicesOnPlanet[currentDeviceIndex];
    isZoomedIn = true;
}

// Called when camera mode is first opened - always lands on the newest device
function enterCameraMode() {
    if (view !== "planet" || !currentPlanet) return;
    refreshDeviceList();
    focusDeviceAtIndex(0);
}

function cycleNextDevice() {
    if (view !== "planet" || !currentPlanet) return;
    refreshDeviceList();
    focusDeviceAtIndex(currentDeviceIndex + 1);
}

function cyclePreviousDevice() {
    if (view !== "planet" || !currentPlanet) return;
    refreshDeviceList();
    focusDeviceAtIndex(currentDeviceIndex - 1);
}

function resetCameraFocus() {
    focusedDevice = null;
    isZoomedIn = false;
}

document.getElementById("nextDeviceButton").addEventListener('pointerdown', (event) => {
    if (focusedDevice.isBeingDestroyed) return;
    setTimeout(() => { cycleNextDevice(); }, 100);
});

document.getElementById("previousDeviceButton").addEventListener('pointerdown', (event) => {
    if (focusedDevice.isBeingDestroyed) return;
    setTimeout(() => { cyclePreviousDevice(); }, 100);
});

