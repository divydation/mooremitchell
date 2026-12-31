const canvas = document.getElementById("gameCanvas");


const app = new PIXI.Application({
    view: canvas,
    resizeTo: window, 
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    // resolution: 2,
    backgroundColor: 0x141414,
    // antialias: true,
});

app.ticker.maxFPS = 60;

// 2. The Master Container (This replaces ctx.translate(500, 500))
const solarSystem = new PIXI.Container();
app.stage.addChild(solarSystem);


solarSystem.filterArea = app.screen;
solarSystem.pixelSnap = true;




const planetScene = new PIXI.Container();
const systemScene = new PIXI.Container();

solarSystem.addChild(planetScene);
solarSystem.addChild(systemScene);

planetScene.visible = true;
systemScene.visible = false;

function resizeGameWorld() {
    // 1. Get the actual physical pixels of the screen right now
    const screenWidth = app.screen.width;
    const screenHeight = app.screen.height;

    // 2. Your original internal dimension
    const gameSize = 1000;
    
    let scale;

    if (screenWidth > screenHeight) {
        // --- DESKTOP (Landscape) ---
        // The screen is wider than it is tall. We are limited by height.
        scale = screenHeight / gameSize;
        
        solarSystem.scale.set(scale);
        solarSystem.x = 0; // Pin to left edge
        solarSystem.y = 0; // Pin to top edge
        
    } else {
        // --- MOBILE (Portrait) ---
        // The screen is taller than it is wide. We are limited by width.
        scale = screenWidth / gameSize;
        
        solarSystem.scale.set(scale);
        solarSystem.x = 0; // Pin perfectly to the left edge
        solarSystem.y = 0; // Pin perfectly to the top edge
    }
}

// Run it once immediately to set the initial size
resizeGameWorld();

// Tell PixiJS to run this function every time it detects a window resize
app.renderer.on('resize', resizeGameWorld);


document.body.classList.add("stop-scrolling");

let probeText = null;
let tutorialText = null;
let style;
document.fonts.load('10px "Silkscreen"').then(() => {
    
    // 1. Configure the Style
    style = new PIXI.TextStyle({
        fontFamily: 'Silkscreen', // Must match the name from Google Fonts exactly
        fontSize: 30,
        fontWeight: '400',
        fill: '#ffffff', 
        // align: 'center'
    });

    // 2. Create the Text (v7 Syntax: Text string first, style object second)
    probeText = new PIXI.Text('Hello Silkscreen!', style);

    probeText.anchor.set(0, 0.6);

    systemScene.addChild(probeText);


    tutorialText = new PIXI.Text('Tutorial', style);

    tutorialText.anchor.set(0, 0.6);

    // planetScene.addChild(tutorialText);

}).catch((err) => {
    console.error("Google Font failed to load: ", err);
});




// Update Notification

const userHasSeenUpdate = localStorage.getItem("updateVerified");
// console.log(userHasSeenUpdate);

currentVersion = "3.6.1";

if (userHasSeenUpdate == currentVersion) {
    // document.getElementById("changelog").style.display = "none";
    returnStylesToNormal();
} else {
    document.getElementById("changelog").style.display = "flex";
    document.getElementById("gameCanvas").style.opacity = "0.2";
    document.getElementById("lowerHUD").style.opacity = "0.2";
    document.body.style.backgroundColor = "rgba(5,5,5)";
}

// Play button
document.getElementById("playButton").addEventListener('pointerdown', (event) => {
    document.getElementById("playButton").innerHTML = "WAIT"
    setTimeout(() => {
        // document.getElementById("changelog").style.display = "none";
        returnStylesToNormal();
        localStorage.setItem("updateVerified", currentVersion);
    }, 1000);
});

function returnStylesToNormal() {
    document.getElementById("changelog").style.display = "none";
    document.getElementById("gameCanvas").style.opacity = "1";
    document.getElementById("lowerHUD").style.opacity = "1";
    document.body.style.backgroundColor = "rgba(20,20,20)";
}






let flightRadius = 200;
let targetRadius = flightRadius;
let targetBoost = 0;
let boostAmount = 0;
let shipWidth = 25;
let shipHeight = 25;

let shipRotation = 0;
let shipRotationSpeed = 0.01;
shipRotationSpeed = changeShipSpeed(flightRadius);


let energy = 0;
let material = 10;
let crystal = 0;

function gm(amount) {
    material = amount;
}

window.gm = gm;

function gc(amount) {
    crystal = amount;
}

window.gc = gc;

function ge(amount) {
    energy = amount;
}

window.ge = ge;


offset = 0;
maxOffset = 10;

let shipX;
let shipY;
let shipPosition = {
    x: shipX,
    y: shipY
};



// Particles
let fireParticles = [];


// Stats
let materialsCollectedRecently = 0;
let materialsCollectedTimer = 0;

let smoothedMaterialsPerSecond = 0;
let smoothedRatePerDrill = 0;

let maxPerDrill = 0;

stats = {
    materialsPerSecondMax: 0,
}



view = "planet";



// COSTS
drillCostMaterial = 5;
satelliteCostMaterial = 25;
collectorCostMaterial = 50;
laserSatelliteCostMaterial = 50;
refineryCostMaterial = 250;
smartCollectorCostMaterial = 100000;

const baseCosts = {
    drillCostMaterial: 5,
    satelliteCostMaterial: 25,
    collectorCostMaterial: 50,
    laserSatelliteCostMaterial: 100,
    refinerCostMaterial: 5000,
    compactorCostMaterial: 10000,
    railgunCostMaterial: 2000,
};

const MAX_MATERIALS = 20000;

const getBaseDevices = () => ({
    drills: [],
    materialsToCollect: [],
    satellites: [],
    collectors: [],
    crystals: [],
    comets: [],
    laserSatellites: [],
    refiners: [],
    compactors: [],
    railguns: []
});




drillRateUpgradeCost = 10;
collectionRadiusUpgradeCost = 10;
boostSpeedUpgradeCost = 10;
materialValueUpgradeCost = 10;


// UPGRADES
drillProductionRate = 5000;
drillLevel = 1;
collectionRadius = 50;
collectionRadiusLevel = 1;

boostSpeedAdd = 5;
boostSpeedLevel = 1;

materialValue = 1.005;
materialValueLevel = 1;


// Better Upgrade System

upgrades = {
  refinerMultiplier: {
    level: 1,
    cost: 10,
    idLevel: "refinerMultiplierLevel",
    idCost: "refinerMultiplerUpgradeCost",
    upgradeID: "refinerMultiplier",
    menuID: "refinerUpgradeMenu",
  },
  satelliteBeamCount: {
    level: 1,
    cost: 10,
    idLevel: "satelliteBeamCountLevel",
    idCost: "satelliteBeamCountUpgradeCost",
    upgradeID: "satelliteBeamCount",
    menuID: "satelliteUpgradeMenu",
  },
  satelliteBeamDistance: {
    level: 1,
    cost: 10,
    idLevel: "satelliteBeamDistanceLevel",
    idCost: "satelliteBeamDistanceUpgradeCost",
    upgradeID: "satelliteBeamDistance",
    menuID: "satelliteUpgradeMenu",
  },
  satelliteEfficiency: {
    level: 1,
    cost: 10,
    idLevel: "satelliteEfficiencyLevel",
    idCost: "satelliteEfficiencyUpgradeCost",
    upgradeID: "satelliteEfficiency",
    menuID: "satelliteUpgradeMenu",
  },
  laserPower: {
    level: 1,
    cost: 10,
    idLevel: "laserPowerLevel",
    idCost: "laserPowerUpgradeCost",
    upgradeID: "laserPower",
    menuID: "laserUpgradeMenu",
  },
//   laserRange: {
//     level: 1,
//     cost: 10,
//     idLevel: "laserRangeLevel",
//     idCost: "laserRangeUpgradeCost",
//     upgradeID: "laserRange",
//     menuID: "laserUpgradeMenu",
//   },
};

function purchaseUpgrade(upgradeKey) {
    // Find the specific upgrade inside your upgrades object
    let selectedUpgrade = upgrades[upgradeKey];

    // Check if the player has enough crystals
    if (crystal >= selectedUpgrade.cost) {
        
        // Deduct cost and scale up for the next level
        crystal -= selectedUpgrade.cost;
        selectedUpgrade.cost = Math.floor(selectedUpgrade.cost * 1.5);
        selectedUpgrade.level++;
        
        // Update the UI so the player sees the changes immediately
        updateLabels(); 
    }
}


// Timing control
let lastTime = Date.now();
const TARGET_FPS = 60;
const MS_PER_FRAME = 1000 / TARGET_FPS; // ~16.66ms
setInterval(saveGame, 3000);

updating = true;


let planets = [];

planets.push({
    name: "bluePlanet",
    radius: 70,
    orbitRadius: 75,
    orbitSpeed: 0.006,
    currentOrbitRotation: Math.random()*toRadians(360),
    rotationSpeed: 0.01,
    currentRotation: 0,
    hasShip: false,
    selected: false,
    color: "#2375ef",
    description: "Closer to the sun - great for solar power.",
    unlocked: false,
    neededProbes: 15,
    landedProbes: 0,
    solarFactor: 2,
    cometFactor: 0.3,
    gravityFactor: 0.05,
    ...getBaseDevices(),
    ...baseCosts
});

planets.push({
    name: "redPlanet",
    radius: 100,
    orbitRadius: 115,
    orbitSpeed: 0.0015,
    currentOrbitRotation: Math.random()*toRadians(360),
    rotationSpeed: 0.002,
    currentRotation: 0,
    hasShip: true,
    selected: false,
    color: "#EF233C",
    description: "Home",
    unlocked: true,
    neededProbes: 0,
    landedProbes: 0,
    solarFactor: 1,
    cometFactor: 1,
    gravityFactor: 0.1,
    ...getBaseDevices(),
    ...baseCosts,
});

planets.push({
    name: "orangePlanet",
    radius: 150,
    orbitRadius: 170,
    orbitSpeed: 0.0003,
    currentOrbitRotation: Math.random()*toRadians(360),
    rotationSpeed: 0.003,
    currentRotation: 0,
    hasShip: false,
    selected: true,
    color: "#ef6a23",
    description: "The large mass attracts more comets.",
    unlocked: false,
    neededProbes: 10,
    landedProbes: 0,
    solarFactor: 0.9,
    cometFactor: 3,
    gravityFactor: 0.2,
    ...getBaseDevices(),
    ...baseCosts
});

planets.push({
    name: "purplePlanet",
    radius: 75,
    orbitRadius: 220,
    orbitSpeed: -0.001,
    currentOrbitRotation: Math.random()*toRadians(360),
    rotationSpeed: 0.006,
    currentRotation: 0,
    hasShip: false,
    selected: false,
    color: "#9b5de5",
    description: "So pretty... is it made of Crystal?",
    unlocked: false,
    neededProbes: 7,
    landedProbes: 0,
    solarFactor: 0.7,
    cometFactor: 0.4,
    gravityFactor: 0.1,
    ...getBaseDevices(),
    ...baseCosts
});

planets.push({
    name: "greenPlanet",
    radius: 110,
    orbitRadius: 265,
    orbitSpeed: 0.0001,
    currentOrbitRotation: Math.random()*toRadians(360),
    rotationSpeed: 0.006,
    currentRotation: 0,
    hasShip: false,
    selected: false,
    color: "#29BF12",
    description: "Little light means no power... what could be found here?",
    unlocked: false,
    neededProbes: 25,
    landedProbes: 0,
    solarFactor: 0,
    cometFactor: 2,
    gravityFactor: 0.3,
    ...getBaseDevices(),
    ...baseCosts
});

planets.push({
    name: "sun",
    radius: 415,
    orbitRadius: 0,
    orbitSpeed: 0,
    currentOrbitRotation: 0,
    rotationSpeed: 0.006,
    currentRotation: 0,
    hasShip: false,
    selected: false,
    color: "#FFE347",
    description: "The sun. Unlock every planet first.",
    unlocked: false,
    neededProbes: 0,
    landedProbes: 0,
    solarFactor: 0,
    cometFactor: 0,
    gravityFactor: 0.5,
    ...getBaseDevices(),
    ...baseCosts,
});

let currentPlanet = planets[1];









// -----------------
// PIXIJS
// -----------------
const planetGraphic = new PIXI.Graphics();


const shadowGraphic = new PIXI.Graphics();
shadowGraphic.position.set(500, 500);


function drawPlanetAndShadow() {
    shadowGraphic.clear();
    shadowGraphic.beginFill(0x000000, 0.8);
    shadowGraphic.drawRect(0, -currentPlanet.radius, 2000, 2 * currentPlanet.radius);
    shadowGraphic.endFill();

    planetGraphic.clear();
    hexColor = parseInt(currentPlanet.color.replace(/^#/, ''), 16);
    planetGraphic.beginFill(hexColor);
    planetGraphic.drawCircle(500, 500, currentPlanet.radius);
    planetGraphic.endFill();

    if (currentPlanet.name == "sun") {
        shadowGraphic.visible = false;
        // shipShadowGraphic.scale.set(0.5);
        // shipGraphic.scale.set(0.5);
        // fireContainer.visible = false;
    } else {
        shadowGraphic.visible = true;
        // shipShadowGraphic.scale.set(1);
        // shipGraphic.scale.set(1);
        // fireContainer.visible = true;
    }
}



const shipGraphic = new PIXI.Graphics();
shipGraphic.beginFill(0xffffff);
shipGraphic.drawRect(-12.5, -12.5, 25, 25);
// shipGraphic.drawRect(-25, -25, 25, 25);
shipGraphic.endFill();

shipColours = [0xffffff, 0xffbe0b, 0xfb5607, 0xff006e, 0x8338ec, 0x3a86ff];
currentShipColourIndex = 0;
shipGraphic.tint = shipColours[currentShipColourIndex];






const shipShadowGraphic = new PIXI.Graphics();
shipShadowGraphic.clear();
shipShadowGraphic.beginFill(0x000000, 0.8);
shipShadowGraphic.drawRect(0, -12.5, 2000, 25);
shipShadowGraphic.endFill();

const powerLineGraphic = new PIXI.Graphics();
const laserLineGraphic = new PIXI.Graphics();



// Add them to the system in the order you want them layered (bottom to top)
planetScene.addChild(shipShadowGraphic);
planetScene.addChild(shadowGraphic);



// Comet Graphics Sprite
const baseCometGraphic = new PIXI.Graphics();
baseCometGraphic.beginFill(0x646464);
baseCometGraphic.drawRect(-8, -8, 16, 16);
baseCometGraphic.endFill();
const cometTexture = app.renderer.generateTexture(baseCometGraphic);



// Material Graphics

const materialContainer = new PIXI.Container();
const bigMaterialContainer = new PIXI.Container();
planetScene.addChild(materialContainer);
planetScene.addChild(bigMaterialContainer);




// Planet ABOVE materials
planetScene.addChild(planetGraphic);

// 1. Draw a master material square ONCE and turn it into a texture
const baseMaterialGraphic = new PIXI.Graphics();
baseMaterialGraphic.beginFill(0xFFFFFF);
baseMaterialGraphic.drawRect(-4, -4, 8, 8); 
baseMaterialGraphic.endFill();
baseMaterialGraphic.tint = 0x2EBFA5;
const materialTexture = app.renderer.generateTexture(baseMaterialGraphic);


const bigMaterialGraphic = new PIXI.Graphics();
bigMaterialGraphic.beginFill(0xFFFFFF);
bigMaterialGraphic.drawRect(-4, -4, 8, 8); 
bigMaterialGraphic.endFill();
bigMaterialGraphic.tint = 0xff006e;
const bigMaterialTexture = app.renderer.generateTexture(bigMaterialGraphic);

// Lasers / Power above materials
planetScene.addChild(laserLineGraphic);
planetScene.addChild(powerLineGraphic);




// Fire Graphics

// 1. Create a white square texture for the fire
const fireBaseGraphic = new PIXI.Graphics();
fireBaseGraphic.beginFill(0xFFFFFF);
fireBaseGraphic.drawRect(-5, -5, 10, 10);
fireBaseGraphic.endFill();

const fireTexture = app.renderer.generateTexture(fireBaseGraphic);

const fireGlowWrapper = new PIXI.Container();
planetScene.addChild(fireGlowWrapper);


// 2. Create the Particle Container
const fireContainer = new PIXI.Container({
    scale: true,   // Enabled because fire shrinks
    position: true,
    rotation: true,
    alpha: true,
    tint: true     // Enabled to colorize the white texture
});

fireGlowWrapper.addChild(fireContainer); // Make sure it's added below the shadow/planet!


// 3. The Object Pool: Pre-allocate 500 sprites
const MAX_FIRE = 1000;
const fireSprites = [];

for (let i = 0; i < MAX_FIRE; i++) {
    let sprite = new PIXI.Sprite(fireTexture);
    sprite.anchor.set(0.5);
    // sprite.visible = false;
    sprite.alpha = 0;
    sprite.life = 0; // We will use this custom property to track if it's dead or alive

    
    
    fireSprites.push(sprite);
    fireContainer.addChild(sprite);
}

// 4. A fast array of Hex colors (Red to Yellow) to replace the HSL math
const fireColors = [0xFF0000, 0xFF4500, 0xFF8C00, 0xFFA500, 0xFFD700];


alienShips = [];

const alienShipsContainer = new PIXI.Container();
alienShipsContainer.position.set(500, 500);

const alienShipTextContainer = new PIXI.Container();


const alienShipGraphicOne = new PIXI.Graphics();
alienShipGraphicOne.beginFill(0x29BF12);
alienShipGraphicOne.drawRect(-12.5,-12.5, 25, 25)
alienShipGraphicOne.endFill();

planetScene.addChild(alienShipsContainer);
planetScene.addChild(alienShipTextContainer);
alienShipsContainer.addChild(alienShipGraphicOne);

let alienShipOneText;
document.fonts.load('20px "Silkscreen"').then(() => {
    
    // 1. Define your base style
    const baseStyle = new PIXI.TextStyle({
        fontFamily: 'Silkscreen',
        fontSize: 30,
        fontWeight: '400',
        fill: '#FFFFFF',
        align: 'center'
    });

    // 2. Clone the base style for each unique text
    alienShipOneText = new PIXI.Text('1000', baseStyle.clone());
    alienShipOneText.anchor.set(0.5, 0.55);
    alienShipOneText.style.fill = '#F5D752'; // This now only affects the clone!
    alienShipTextContainer.addChild(alienShipOneText);

    alienShipOneTextItem = new PIXI.Text('UPGRADE', baseStyle.clone());
    alienShipOneTextItem.anchor.set(0.5, 0.55);
    alienShipOneTextItem.style.fill = '#FFFFFF';
    alienShipTextContainer.addChild(alienShipOneTextItem);

}).catch((err) => {
    console.error("Google Font failed to load: ", err);
});

alienShips.push({
    x: 0,
    y: 0,
    orbitRadius: 265,
    orbitSpeed: 43051*(265**(-2.843)),
    orbitAngle: 0,
    energyLeft: 50,
    status: "waiting",
    graphic: alienShipGraphicOne,
});


const alienItems = [
    {
        itemText: "5M",
        itemCost: 1500,
        textColour: "#2EBFA5",
        resourceType: "material",
        reward: 5000000,
    },
    {
        itemText: "40",
        itemCost: 1000,
        textColour: "#d338f2",
        resourceType: "crystal",
        reward: 40,
    }
];

function getRandomItem() {
    const randomIndex = Math.floor(Math.random() * alienItems.length);
    return alienItems[randomIndex];
}

for (let i = 0; i < alienShips.length; i++) {
    let alienShip = alienShips[i];

    alienShip.item = getRandomItem();
    alienShip.energyLeft = alienShip.item.itemCost;
}



// ----------------------
// SOLAR SYSTEM
// ---------------------

const sunGraphic = new PIXI.Graphics();
sunGraphic.position.set(500,500);
sunGraphic.beginFill(0xFFE347);
sunGraphic.drawCircle(0, 0, 100); // scaled down for map
sunGraphic.endFill();
systemScene.addChild(sunGraphic);
sunGraphic.visible = false;

const systemShipPivot = new PIXI.Container();
systemScene.addChild(systemShipPivot);

const systemShipGraphic = new PIXI.Graphics();
systemShipGraphic.beginFill(0xFFFFFF);
systemShipGraphic.drawRect(-4, -4, 8, 8);
systemShipGraphic.endFill();
systemShipPivot.addChild(systemShipGraphic);

let probeParticles = [];
const probeParticleLayer = new PIXI.Container();
systemScene.addChild(probeParticleLayer);

let probes = [];

const probeLayer = new PIXI.Container();
systemScene.addChild(probeLayer);

planets.forEach(p => {

    let scaledRadius = p.radius * 0.2;
    p.orbitRadius = 50 + p.orbitRadius*1.5

    if (p.name == "sun") p.orbitRadius = 0;

    // The Pivot
    p.pivot = new PIXI.Container();

    p.pivot.position.set(500,500);

    // Planet Graphic
    p.graphics = new PIXI.Graphics();

    let hexColor = parseInt(p.color.replace(/^#/, ''), 16);
    p.graphics.beginFill(hexColor);
    p.graphics.drawCircle(0, 0, scaledRadius); // scaled down for map
    p.graphics.endFill();

    p.graphics.x = p.orbitRadius;

    // The Planet's Shadow

    if (p.name != "sun") {
        p.shadowGraphic = new PIXI.Graphics();

        p.shadowGraphic.beginFill(0x000000, 0.8);
        p.shadowGraphic.drawRect(0, -scaledRadius, 4000, 2 * scaledRadius);
        p.shadowGraphic.endFill();
        p.shadowGraphic.x = p.orbitRadius;

        p.pivot.addChild(p.shadowGraphic);
    }
    

    // Add to Scene
    systemScene.addChild(p.pivot);
    

    p.pivot.addChild(p.graphics);

    if (p.hasShip) currentPlanet = p;
});

// Gadgets
const altitudeGraphic = new PIXI.Graphics();
altitudeGraphic.position.set(500,500);
planetScene.addChild(altitudeGraphic);

const collectionGraphic = new PIXI.Graphics();
collectionGraphic.position.set(500,500);
planetScene.addChild(collectionGraphic);

// const dash = new PIXI.DashLine(collectionGraphic, {
//     dash: [10, 5], // 10px dash, 5px gap
//     width: 4,
//     color: 0x777777
// });

let altitudeText;
document.fonts.load('20px "Silkscreen"').then(() => {

    altitudeContainer = new PIXI.Container();
    planetScene.addChild(altitudeContainer);
    
    // 1. Define your base style
    const baseStyle = new PIXI.TextStyle({
        fontFamily: 'Silkscreen',
        fontSize: 30,
        fontWeight: '400',
        fill: '#FFFFFF',
        align: 'center'
    });

    // 2. Clone the base style for each unique text
    altitudeText = new PIXI.Text('Hello', baseStyle.clone());
    altitudeText.anchor.set(0.5, 0.55);
    altitudeText.style.fill = '#777'; // This now only affects the clone!

    // 4. Create the Background Graphic
    textBg = new PIXI.Graphics();
    
    // Calculate size with some padding so the text doesn't touch the edges
    const paddingX = 0;
    const paddingY = 10;
    const bgWidth = altitudeText.width + paddingX;
    const bgHeight = altitudeText.height + paddingY;

    // Draw the rectangle (e.g., black with 80% opacity)
    textBg.beginFill(0x141414, 0.9);
    // Because your text is anchored at ~0.5, we offset the rectangle to match
    textBg.drawRect(-bgWidth / 2, -bgHeight / 2, bgWidth, bgHeight);
    textBg.endFill();

    // 5. Add them to the Container (Order matters: Background FIRST!)
    altitudeContainer.addChild(textBg);

    altitudeContainer.addChild(altitudeText);

}).catch((err) => {
    console.error("Google Font failed to load: ", err);
});



altitudeOn = false;
snappingOn = false;
collectionOn = false;
shipPowerTransfer = false;



// BLOOM & GLOW

// const bloomFilter = new PIXI.filters.AdvancedBloomFilter({
//     bloomScale: 0.6,
//     blur: 1,
//     quality: 5,
//     threshold: 0.5
// });

// solarSystem.filters = [bloomFilter];

// glowDistance = 10;
// glowStrength = 1.5;

// const blueGlow = new PIXI.filters.GlowFilter({ distance: glowDistance, outerStrength: glowStrength, color: 0x3a94de });
// const orangeGlow = new PIXI.filters.GlowFilter({ distance: glowDistance, outerStrength: glowStrength, color: 0xef6a23 });
// const yellowGlow = new PIXI.filters.GlowFilter({ distance: glowDistance, outerStrength: glowStrength, color: 0xef6a23 });
// const greenGlow = new PIXI.filters.GlowFilter({ distance: 5, outerStrength: 1, color: 0x2EBFA5 });

// fireGlowWrapper.filters = [orangeGlow];
// powerLineGraphic.filters = [yellowGlow];
// laserLineGraphic.filters = [blueGlow];
// materialContainer.filters = [greenGlow];

planetScene.addChild(shipGraphic);

let lastEnergy = -1;
let lastMaterial = -1;
let lastCrystal = -1;

let frameCounter = 0;

//
//
// THIS IS THE APP
//
//



function lerpColor(color1, color2, t) {
    // Clamp 't' between 0 and 1 just to be safe
    t = Math.max(0, Math.min(1, t));

    // Extract RGB from color1
    const r1 = (color1 >> 16) & 0xFF;
    const g1 = (color1 >> 8) & 0xFF;
    const b1 = color1 & 0xFF;

    // Extract RGB from color2
    const r2 = (color2 >> 16) & 0xFF;
    const g2 = (color2 >> 8) & 0xFF;
    const b2 = color2 & 0xFF;

    // Interpolate each channel
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);

    // Recombine into a single hex code
    return (r << 16) | (g << 8) | b;
}




// Deploy Devices

function spawnFireParticle(radius, angle) {
    for (let i = 0; i < MAX_FIRE; i++) {
        let sprite = fireSprites[i];
        
        if (sprite.life <= 0) { 
            sprite.life = Math.random() * 40;
            sprite.scale.set(1);
            sprite.alpha = 1; 
            
            sprite.tint = fireColors[Math.floor(Math.random() * fireColors.length)];
            
            sprite.flightRadius = radius + 12.5 + Math.random() * 10 - 5;
            sprite.flightAngle = angle;
            
            break; 
        }
    }
}

function pushNewFireParticleTo(posX, posY, planet, spread) {

    spread = spread/3;

    randomisedSpreadX = Math.random() * 2 * spread - spread;
    randomisedSpreadY = Math.random() * 2 * spread - spread;

    randomisedPosX = posX + randomisedSpreadX;
    randomisedPosY = posY + randomisedSpreadY;

    const fireGraphic = new PIXI.Sprite(fireTexture);
    fireGraphic.anchor.set(0.5);
    fireGraphic.position.set(randomisedPosX, randomisedPosY);

    fireGraphic.scale.set(1);
    fireGraphic.alpha = 1; 
    fireGraphic.tint = fireColors[Math.floor(Math.random() * fireColors.length)];

    // Hide if not viewing the planet
    fireGraphic.visible = true;

    fireContainer.addChild(fireGraphic);

    


    fireParticles.push({
        x: randomisedPosX,
        y: randomisedPosY,
        life: Math.random() * 40,
        graphic: fireGraphic,
        onPlanet: planet
    });
}



function deleteMaterial(planet, index) {
    const materials = planet.materialsToCollect;
    const lastIndex = materials.length - 1;

    // Turn off the graphic
    materials[index].graphic.destroy();

    // If the item we are deleting is NOT the last item in the array, swap them
    if (index !== lastIndex) {
        materials[index] = materials[lastIndex];
    }
    
    // Remove the last item (which is now either the deleted item, or a duplicate of the swapped item)
    materials.pop();
}





function spawnComet(planet) {
    const margin = 100; // Spawn 100px off-screen
    
    // Calculate the true world-space bounds by dividing the physical screen
    // by the scale factor you apply in resizeGameWorld()
    width = app.screen.width / solarSystem.scale.x;
    height = app.screen.height / solarSystem.scale.y;

    if (height > width) height = 1000;

    // Define our valid sides (excluding bottom)
    const validSides = ['left', 'right'];
    
    // 1. Pick a random starting side
    const startSide = validSides[Math.floor(Math.random() * validSides.length)];
    
    // 2. Filter out the start side so it doesn't try to exit the same way it entered
    const availableFinishSides = validSides.filter(side => side !== startSide);
    
    // 3. Pick a random finish side from the remaining options
    const finishSide = availableFinishSides[Math.floor(Math.random() * availableFinishSides.length)];

    let startX, startY, finishX, finishY;

    // 4. Set starting coordinates based on startSide
    if (startSide === 'top') {
        startX = Math.random() * width;
        startY = -margin;
    } else if (startSide === 'left') {
        startX = -margin;
        startY = Math.random() * height;
    } else if (startSide === 'right') {
        startX = width + margin;
        startY = Math.random() * height;
    }

    // 5. Set finishing coordinates based on finishSide
    if (finishSide === 'top') {
        finishX = Math.random() * width;
        finishY = -margin;
    } else if (finishSide === 'left') {
        finishX = -margin;
        finishY = Math.random() * height;
    } else if (finishSide === 'right') {
        finishX = width + margin;
        finishY = Math.random() * height;
    }

    let startingMaterial = 50 + (Math.random() * 100);

    // const cometGraphic = new PIXI.Graphics();
    // cometGraphic.position.set(startX, startY);

    const cometGraphic = new PIXI.Sprite(cometTexture);
    cometGraphic.anchor.set(0.5);
    cometGraphic.position.set(startX, startY);

    // Hide if not viewing the planet
    cometGraphic.visible = false;

    planetScene.addChild(cometGraphic);

    

    planet.comets.push({
        startX, startY,
        finishX, finishY,
        currentX: startX,
        currentY: startY,
        x: startX,
        y: startY,
        progress: 0, // This goes from 0 to 1
        speed: 0.001, // Adjust for how fast they cross (0.01 is very fast)
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 0.05,
        material: startingMaterial,
        initialMaterial: startingMaterial,
        splittingAmount: 50,
        timesSplit: 0,
        graphic: cometGraphic
    });
}

function spawnSplitComet(planet, x, y, originalComet) {
    const margin = 100; // Spawn 100px off-screen


    startX = x;
    startY = y;

    finishX = originalComet.finishX;
    finishY = originalComet.finishY + (-350 + Math.random() * 700);

    let startingMaterial = originalComet.material/1.2;

    // If the comet has been split 4 times already, it can't split anymore
    if (originalComet.timesSplit >= 2) {
        return;
    }


    const cometGraphic = new PIXI.Sprite(cometTexture);
    cometGraphic.anchor.set(0.5);
    cometGraphic.position.set(startX, startY);

    // Hide if not viewing the planet
    cometGraphic.visible = false;

    planetScene.addChild(cometGraphic);


    planet.comets.push({
        startX, startY,
        finishX, finishY,
        currentX: startX,
        currentY: startY,
        x: startX,
        y: startY,
        progress: 0, // This goes from 0 to 1
        speed: 0.001, // Adjust for how fast they cross (0.01 is very fast)
        rotation: 0,
        rotationSpeed: originalComet.rotationSpeed*1.5,
        material: startingMaterial,
        initialMaterial: startingMaterial,
        graphic: cometGraphic,
        splittingAmount: 50,
        timesSplit: originalComet.timesSplit+1,
    });
}

function spawnCometAt(planet, x, y, startingMaterial) {
    const margin = 100; // Spawn 100px off-screen
    
    // Calculate the true world-space bounds by dividing the physical screen
    // by the scale factor you apply in resizeGameWorld()
    width = app.screen.width / solarSystem.scale.x;
    height = app.screen.height / solarSystem.scale.y;

    if (height > width) height = 1000;

    // Define our valid sides (excluding bottom)
    const validSides = ['left', 'right'];
    
    // 1. Pick a random starting side
    const startSide = validSides[Math.floor(Math.random() * validSides.length)];
    
    // 2. Filter out the start side so it doesn't try to exit the same way it entered
    const availableFinishSides = validSides.filter(side => side !== startSide);
    
    // 3. Pick a random finish side from the remaining options
    const finishSide = availableFinishSides[Math.floor(Math.random() * availableFinishSides.length)];

    let startX, startY, finishX, finishY;

    startX = x;
    startY = y;

    // 5. Set finishing coordinates based on finishSide
    if (finishSide === 'top') {
        finishX = Math.random() * width;
        finishY = -margin;
    } else if (finishSide === 'left') {
        finishX = -margin;
        finishY = Math.random() * height;
    } else if (finishSide === 'right') {
        finishX = width + margin;
        finishY = Math.random() * height;
    }

    // let startingMaterial = 50 + (Math.random() * 100);

    // const cometGraphic = new PIXI.Graphics();
    // cometGraphic.position.set(startX, startY);

    const cometGraphic = new PIXI.Sprite(cometTexture);
    cometGraphic.anchor.set(0.5);
    cometGraphic.position.set(startX, startY);

    // Hide if not viewing the planet
    cometGraphic.visible = false;

    planetScene.addChild(cometGraphic);

    

    planet.comets.push({
        startX, startY,
        finishX, finishY,
        currentX: startX,
        currentY: startY,
        x: startX,
        y: startY,
        progress: 0, // This goes from 0 to 1
        speed: 0.001, // Adjust for how fast they cross (0.01 is very fast)
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 0.05,
        material: startingMaterial,
        initialMaterial: startingMaterial,
        splittingAmount: 50,
        timesSplit: 0,
        graphic: cometGraphic
    });
}

function spawnCrystal(comet, planetToSpawnOn) {
    const crystalGraphic = new PIXI.Graphics();
    crystalGraphic.beginFill(0xd336f2);
    crystalGraphic.drawRect(-8, -8, 16, 16); 
    crystalGraphic.endFill();

    crystalGraphic.position.set(comet.currentX, comet.currentY);

    crystalGraphic.visible = false;

    planetScene.addChild(crystalGraphic);

    planetToSpawnOn.crystals.push({
        radius: cartesianToPolar(comet.currentX, comet.currentY).radius,
        angle: cartesianToPolar(comet.currentX, comet.currentY).angle,
        rotationSpeed: 0.1,
        crystalAmount: 1,
        timeInTractorBeam: 0,

        graphic: crystalGraphic
    });
}

function spawnMinedCrystal(drill, planetToSpawnOn) {
    const crystalGraphic = new PIXI.Graphics();
    crystalGraphic.beginFill(0xd336f2);
    crystalGraphic.drawRect(-8, -8, 16, 16); 
    crystalGraphic.endFill();

    crystalGraphic.position.set(drill.x, drill.y);

    crystalGraphic.visible = false;

    planetScene.addChild(crystalGraphic);

    planetToSpawnOn.crystals.push({
        radius: cartesianToPolar(drill.x, drill.y).radius,
        angle: cartesianToPolar(drill.x, drill.y).angle,
        rotationSpeed: 0.1,
        crystalAmount: 1,
        timeInTractorBeam: 0,
        wasMined: true,

        graphic: crystalGraphic
    });
}


function deployProbe() {
    price = 100;
    if (energy < price) return;
    energy -= price;

    // 1. Identify the origin and target
    let origin = planets.find(p => p.hasShip);
    let target = planets.find(p => p.selected);

    if (origin && target) {
        // 2. Calculate the shortest angle difference (Delta Theta)
        let startAngle = origin.currentOrbitRotation % (Math.PI * 2);
        let endAngle = target.currentOrbitRotation % (Math.PI * 2);

        if (startAngle < 0) startAngle += Math.PI * 2;
        if (endAngle < 0) endAngle += Math.PI * 2;

        let diff = endAngle - startAngle;
        if (diff > Math.PI) diff -= Math.PI * 2;
        else if (diff < -Math.PI) diff += Math.PI * 2;

        // 3. Approximate the physical distance of the spiral path
        let dr = target.orbitRadius - origin.orbitRadius;
        let avgRadius = (origin.orbitRadius + target.orbitRadius) / 2;
        
        let pathDistance = Math.sqrt((dr * dr) + Math.pow(avgRadius * diff, 2));

        // 4. Define your desired constant speed (pixels per frame)
        let constantSpeed = 0.3; 
        
        // 5. Calculate the fractional speed for 't'
        // Avoid division by zero if planets are perfectly aligned
        let calculatedSpeed = pathDistance > 0 ? (constantSpeed / pathDistance) : 0.001;


        const probe = new PIXI.Graphics();

        probe.beginFill(0xFFFFFF);
        probe.drawRect(-4, -4, 8, 8);
        probe.endFill();

        probeLayer.addChild(probe);

        probes.push({
            probeProgress: 0,
            probeSpeed: calculatedSpeed, 
            originPlanet: origin,       
            targetPlanet: target,       
            currentAngle: origin.currentOrbitRotation, 
            currentRadius: origin.orbitRadius,  
            productionTimer: 0, 
            particles: [],  
            graphic: probe,
        });
    
    }
}

function createProbeParticle(probe) {
    const particle = new PIXI.Graphics();

    // Your original Canvas green: rgb(50, 210, 150) -> Hex: 0x32D296
    particle.beginFill(0x32D296);
    
    // Draw the small square (centered)
    particle.drawRect(-1.5, -1.5, 3, 3); 
    particle.endFill();

    // THE FIX: Calculate the exact position and move the graphic there
    let pos = polarToCartesian(probe.currentRadius, probe.currentAngle);
    particle.position.set(pos.x, pos.y);
    
    // Rotate the particle to match the flight path
    particle.rotation = probe.currentAngle;

    probeParticleLayer.addChild(particle);

    // Push it to your array. We no longer need to store radius/angle/alpha 
    // in the array object because the PIXI graphic holds that data natively now!
    probeParticles.push({
        graphic: particle
    });
}


// ------ //
// MUSIC //
// ----- //


const bgMusic = new Howl({
  // 1. Order matters: Browser tries OGG first, falls back to MP3 for iOS
  src: ['background.mp3'], 
  sprite: {
    mainLoop: [32000, 32000, true] 
  },
  volume: 0.5,
  preload: true
});

// 2. Listen for both mouse clicks and mobile screen taps
const unlockEvents = ['click', 'touchstart'];

function startAudio() {
  if (!bgMusic.playing()) {
    bgMusic.play('mainLoop');
  }
  
  // Clean up: remove the listeners once the audio starts so it doesn't re-trigger
  unlockEvents.forEach(event => {
    document.removeEventListener(event, startAudio);
  });
}

// Attach the listeners to the document
unlockEvents.forEach(event => {
  document.addEventListener(event, startAudio, { once: true });
});


// 1. Load your single note
const sweepNote = new Howl({
  src: ['effect.mp3'],
  volume: 0.2 // Keep volume lower since notes will overlap rapidly
});

// 2. Define your orbital boundaries and rate limits
const MIN_RADIUS = 100; // Closest orbit
const MAX_RADIUS = 450; // Furthest orbit
const MAX_RATE = 2.5;   // High pitch/fast (closest to planet)
const MIN_RATE = 0.25;   // Low pitch/slow (furthest from planet)

// 3. Helper function: Map radius to rate (Linear Interpolation)
function getRateFromRadius(currentRadius) {
  // Clamp the radius just in case the ship overshoots
  const clampedRadius = Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, currentRadius));
  
  // Calculate how far along the radius the ship is (0.0 to 1.0)
  const progress = (clampedRadius - MIN_RADIUS) / (MAX_RADIUS - MIN_RADIUS);
  
  // Invert the mapping: closer radius = higher rate
  return MAX_RATE - (progress * (MAX_RATE - MIN_RATE));
}

// 4. Game loop execution variables
let lastNoteTime = 0;
const NOTE_INTERVAL = 125; // Trigger a note every 80ms while moving

// Call this inside your main update/movement function when the radius changes
function playRiserSweep(currentRadius) {
  const now = performance.now();
  
  // Only play the next note if enough time has passed (throttle)
  if (now - lastNoteTime > NOTE_INTERVAL) {
    const currentRate = getRateFromRadius(currentRadius);
    
    // Play the sound and capture its unique ID
    const soundId = sweepNote.play();
    
    // Apply the dynamically calculated rate specifically to this instance
    sweepNote.rate(currentRate, soundId);
    
    lastNoteTime = now;
  }
}



count = 0;



// Calculations

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function calculateDistance(objectOne, objectTwo) {

        // Calculate the difference in X and Y
        dx = objectOne.x - objectTwo.x;
        dy = objectOne.y - objectTwo.y;

        distanceSquared = (dx * dx) + (dy * dy);
        return(distanceSquared);
}

function toRadians(degrees) {
    return(degrees * Math.PI / 180);
}

function polarToCartesian(radius, angle, centerX = 500, centerY = 500) {
    return {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle)
    };
}

const precision = 1000; // Multiplier for decimal precision
const sinLUT = new Float32Array(360 * precision);
const cosLUT = new Float32Array(360 * precision);

// Pre-calculate 360,000 values
for (let i = 0; i < 360 * precision; i++) {
    let radians = (i / precision) * (Math.PI / 180);
    sinLUT[i] = Math.sin(radians);
    cosLUT[i] = Math.cos(radians);
}

function fastSin(radians) {
    // Keep angle positive and within 0 to 2*PI
    let normalized = radians % (Math.PI * 2);
    if (normalized < 0) normalized += (Math.PI * 2);
    
    // Convert radians back to our array index
    let degrees = normalized * (180 / Math.PI);
    // let index = Math.floor(degrees * precision);
    let index = Math.floor(degrees * precision) % (360 * precision);
    
    return sinLUT[index];
}

function fastCos(radians) {
    let normalized = radians % (Math.PI * 2);
    if (normalized < 0) normalized += (Math.PI * 2);
    let degrees = normalized * (180 / Math.PI);
    // let index = Math.floor(degrees * precision);
    let index = Math.floor(degrees * precision) % (360 * precision);
    
    return cosLUT[index];
}

function polarToCartesianWrite(radius, angle, object, centerX = 500, centerY = 500) {
    object.x = centerX + radius * fastCos(angle),
    object.y = centerY + radius * fastSin(angle)
}

function cartesianToPolar(objectX, objectY) {
    // 1. Get relative distance from the center (500, 500)
    const dx = objectX - 500;
    const dy = objectY - 500;

    // 2. Calculate the radius (distance from center)
    const radius = Math.sqrt(dx * dx + dy * dy);

    // 3. Calculate the angle in radians
    const angle = Math.atan2(dy, dx);

    polarCoordinates = {
        radius: radius,
        angle: angle,
    }

    return polarCoordinates;
}

function isLaserBlocked(sat, comet, planet) {
    // 1. Get the vector from Satellite to Comet
    const dx = comet.x - sat.x;
    const dy = comet.y - sat.y;
    
    // 2. Find the "t" parameter of the projection
    // This tells us how far along the segment the closest point is
    const l2 = dx * dx + dy * dy; // Squared length of the laser segment
    if (l2 === 0) return false;    // Satellite and comet are on the same spot
    
    let t = ((500 - sat.x) * dx + (500 - sat.y) * dy) / l2;
    
    // 3. Clamp 't' to the range [0, 1] 
    // This ensures we only care about the segment between the two points
    t = Math.max(0, Math.min(1, t));
    
    // 4. Find the coordinates of that closest point on the segment
    const closestX = sat.x + t * dx;
    const closestY = sat.y + t * dy;
    
    // 5. Calculate distance from planet center to this closest point
    const distDX = 500 - closestX;
    const distDY = 500 - closestY;
    const distanceSquared = distDX * distDX + distDY * distDY;
    
    // 6. If distance is less than radius, it's blocked!
    return distanceSquared < (planet.radius**2);
}






let ringOffset = 0;

function getProbePosition(planetA, planetB, t) {
    let sunX = 500;
    let sunY = 500;

    let r1 = planetA.orbitRadius;
    let r2 = planetB.orbitRadius;

    let startAngle = planetA.currentOrbitRotation % (Math.PI * 2);
    let endAngle = planetB.currentOrbitRotation % (Math.PI * 2);

    if (startAngle < 0) startAngle += Math.PI * 2;
    if (endAngle < 0) endAngle += Math.PI * 2;

    let diff = endAngle - startAngle;
    if (diff > Math.PI) {
        diff -= Math.PI * 2;
    } else if (diff < -Math.PI) {
        diff += Math.PI * 2;
    }
    
    let drawEnd = startAngle + diff;

    // Calculate exact coordinates based on progress 't'
    let currentAngle = startAngle + (drawEnd - startAngle) * t;
    let currentRadius = r1 + (r2 - r1) * t;

    return {
        x: sunX + Math.cos(currentAngle) * currentRadius,
        y: sunY + Math.sin(currentAngle) * currentRadius
    };
}


function upgradeDrillRate() {
    if (crystal < drillRateUpgradeCost) return;
    crystal -= drillRateUpgradeCost;
    drillRateUpgradeCost = Math.floor(drillRateUpgradeCost * 1.5);

    drillProductionRate = drillProductionRate / 1.25;
    drillLevel++;
}

function upgradeCollectionLevel() {
    if (crystal < collectionRadiusUpgradeCost) return;
    crystal -= collectionRadiusUpgradeCost;
    collectionRadiusUpgradeCost = Math.floor(collectionRadiusUpgradeCost * 1.5);

    collectionRadius = collectionRadius * 1.1;
    collectionRadiusLevel++;
}

function upgradeBoostSpeedLevel() {
    if (crystal < boostSpeedUpgradeCost) return;
    crystal -= boostSpeedUpgradeCost;
    boostSpeedUpgradeCost = Math.floor(boostSpeedUpgradeCost * 1.5);

    boostSpeedAdd += 1;

    boostSpeedLevel++;
}

function upgradeMaterialValueLevel() {
    if (crystal < materialValueUpgradeCost) return;
    crystal -= materialValueUpgradeCost;
    materialValueUpgradeCost = Math.floor(materialValueUpgradeCost * 1.5);

    materialValue += 0.0025;

    materialValue = Math.round(materialValue * 10000) / 10000;

    materialValueLevel++;
}



function upgradeRefinerMultiplier() {
    if (crystal < upgrades.refinerMultiplier.cost) return;
    crystal -= upgrades.refinerMultiplier.cost;
    upgrades.refinerMultiplier.cost = Math.floor(upgrades.refinerMultiplier.cost * 1.5);

    upgrades.refinerMultiplier.level++;
}

// Ship speed calculations

function changeShipSpeed(shipRadius) {
    // shipRotationSpeed = 43051*(flightRadius**(-2.843));
    return 43051*(shipRadius**(-2.843));
}








// --------- //
//  BUTTONS  //
// --------- //


function reset(element) {
    element.target.style.scale = "1";
    // element.target.style.backgroundColor = "rgba(100,100,100,0.5)";
    element.target.style.backgroundColor = "";
    element.target.style.boxShadow = "";
    element.target.style.textShadow = "";
    element.target.style.zIndex = "";
}

function setRedGlow(element) {
    element.target.style.scale = "0.9";
    element.target.style.backgroundColor = "#EF233C";
    element.target.style.boxShadow = "0 0 6vw 0.1vw #EF233C";
    element.target.style.textShadow = "0 0 3vw #fff";
    element.target.style.zIndex = "300";
}


const riseButton = document.getElementById("riseButton");

riseButtonHeld = false;
riseButton.addEventListener('pointerdown', (e) => {
  e.preventDefault(); 
  riseButtonHeld = true;
  setRedGlow(e);
});

riseButton.addEventListener('pointerup', (e) => {
  e.preventDefault(); 
  riseButtonHeld = false;
  reset(e);
});

riseButton.addEventListener('pointerleave', (e) => {
    if (riseButtonHeld) {
        riseButtonHeld = false;
        reset(e);
    }
});

riseButton.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});

document.addEventListener('keydown', (e) => {
  if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
    e.preventDefault();
    // Fires your existing 'pointerdown' listener directly on the element
    riseButton.dispatchEvent(new PointerEvent('pointerdown'));
  }

  if ((e.key === 'd' || e.key === 'D') && !e.repeat) {
    e.preventDefault();
    // Fires your existing 'pointerdown' listener directly on the element
    dropButton.dispatchEvent(new PointerEvent('pointerdown'));
  }

  if ((e.key === 'b' || e.key === 'B') && !e.repeat) {
    e.preventDefault();
    // Fires your existing 'pointerdown' listener directly on the element
    boostButton.dispatchEvent(new PointerEvent('pointerdown'));
  }

  if ((e.key === 'p' || e.key === 'P') && !e.repeat) {
    e.preventDefault();
    deployProbe(); 
  }
});

document.addEventListener('keyup', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    // Fires your existing 'pointerup' listener directly on the element
    riseButton.dispatchEvent(new PointerEvent('pointerup'));
  }

  if ((e.key === 'd' || e.key === 'D') && !e.repeat) {
    e.preventDefault();
    // Fires your existing 'pointerdown' listener directly on the element
    dropButton.dispatchEvent(new PointerEvent('pointerup'));
  }

  if ((e.key === 'b' || e.key === 'B') && !e.repeat) {
    e.preventDefault();
    // Fires your existing 'pointerdown' listener directly on the element
    boostButton.dispatchEvent(new PointerEvent('pointerup'));
  }
});


const dropButton = document.getElementById("dropButton");

dropButtonHeld = false;
dropButton.addEventListener('pointerdown', (e) => {
  e.preventDefault(); 
  dropButtonHeld = true;
  setRedGlow(e);
});

dropButton.addEventListener('pointerup', (e) => {
  e.preventDefault(); 
  dropButtonHeld = false;
  reset(e);
});

dropButton.addEventListener('pointerleave', (e) => {
    if (dropButtonHeld) {
        dropButtonHeld = false;
        reset(e);
    }
});



dropButton.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});

// Boost Button
const boostButton = document.getElementById("boostButton");

boostButtonHeld = false;
boostButton.addEventListener('pointerdown', (e) => {
  e.preventDefault(); 
  boostButtonHeld = true;
  setRedGlow(e);
});

boostButton.addEventListener('pointerup', (e) => {
  e.preventDefault(); 
  boostButtonHeld = false;
  reset(e);
});

boostButton.addEventListener('pointerleave', (e) => {
    if (boostButtonHeld) {
        boostButtonHeld = false;
        reset(e);
    }
});

boostButton.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});


// Peek button
const peekButton = document.getElementById("planetSelectButton");
peeking = false;

peekButton.addEventListener('pointerdown', (event) => {

    setTimeout(() => {
        planetScene.visible = false;
        systemScene.visible = true;
    }, 200);
        
});

// Cancel Peek button
const cancelPeekButton = document.getElementById("cancelPeekButton");

cancelPeekButton.addEventListener('pointerdown', (event) => {
        setTimeout(() => {
            planetScene.visible = true;
            systemScene.visible = false;
            clearHelp();
        }, 200);
});

// Next planet button
document.getElementById("nextPlanetButton").addEventListener('pointerdown', (event) => {
    setTimeout(() => {
        for (let i = 0; i < planets.length; i++) {
            if (planets[i].selected) {
                planets[i].selected = false;

                let nextIndex = i;

                // keep moving forward until we find a valid planet
                do {
                    nextIndex = (nextIndex + 1) % planets.length;
                } while (planets[nextIndex].hasShip);

                planets[nextIndex].selected = true;
                // updateHelp(planets[nextIndex].description);
                break;
            }
        }
    }, 100);
});

// Previous planet button
document.getElementById("previousPlanetButton").addEventListener('pointerdown', (event) => {
    setTimeout(() => {
        for (let i = 0; i < planets.length; i++) {
            if (planets[i].selected) {
                planets[i].selected = false;

                let prevIndex = i;

                // keep moving backward until we find a valid planet
                do {
                    prevIndex = (prevIndex - 1 + planets.length) % planets.length;
                } while (planets[prevIndex].hasShip);

                planets[prevIndex].selected = true;
                // updateHelp(planets[prevIndex].description);
                break;
            }
        }
    }, 100);
});

function travelToSelectedPlanet() {

    // for (let s = 0; s < MAX_MATERIALS; s++) {
    //     materialSprites[s].alpha = 0;
    // }


    // Get rid of the ship where it currently is
    for (let i = 0; i < planets.length; i++) {
        let p = planets[i];

        // Get rid of the ship where it currently is
        if (p.hasShip) {
            p.hasShip = false;
            break;
        }
    }

    // Find selected planet and give it the ship
    for (let i = 0; i < planets.length; i++) {
        let p = planets[i];
        
        if (p.selected) {
            p.hasShip = true;
            p.selected = false;

            // Change the selected planet to the NEXT planet
            planets[i].selected = false;

            let nextIndex = i;

            // keep moving forward until we find a valid planet
            do {
                nextIndex = (nextIndex + 1) % planets.length;
            } while (planets[nextIndex].hasShip);

            planets[nextIndex].selected = true;

            // Put view back to planet view (for new planet)
            view = "planet";
            peeking = false;

            planetScene.visible = true;
            systemScene.visible = false;



            // Set the current global planet
            currentPlanet = planets[i];

            // Put menu back to normal
            oldActiveMenuID = activeMenu;
            activeMenu = "mainMenu";
            switchMenu(oldActiveMenuID, activeMenu);

            // setTimeout(() => {
            //     switchMenu(oldActiveMenuID, activeMenu);
            // }, 200);


            // Update graphics
            shadowGraphic.clear();
            shadowGraphic.beginFill(0x000000, 0.8);
            shadowGraphic.drawRect(0, -currentPlanet.radius, 4000, 2 * currentPlanet.radius);
            shadowGraphic.endFill();

            if (currentPlanet.name == "sun") {
                shadowGraphic.visible = false;
                shipShadowGraphic.scale.set(0.5);
                shipGraphic.scale.set(0.5);
                fireContainer.visible = false;
            } else {
                shadowGraphic.visible = true;
                shipShadowGraphic.scale.set(1);
                shipGraphic.scale.set(1);
                fireContainer.visible = true;
            }

            let hexColor = parseInt(currentPlanet.color.replace(/^#/, ''), 16);
            planetGraphic.clear();
            planetGraphic.beginFill(hexColor);
            planetGraphic.drawCircle(500, 500, currentPlanet.radius);
            planetGraphic.endFill();

            currentPlanet.graphics.addChild(systemShipPivot);

            break;
        }
    }
}


// Resource Labels

function flashMaterialLabel() {
    label = document.getElementById("materialLabel");
    label.style.setProperty(
        '--label-bg', 
        'linear-gradient(to right, rgba(46, 191, 165, 0.2), rgba(46, 191, 165, 0.1) 50%)'
    );

    // 2. Revert the variable back to transparent after 300 milliseconds
    setTimeout(() => {
        label.style.setProperty('--label-bg', 'linear-gradient(to right, rgba(46, 191, 165, 0.1), rgba(46, 191, 165, 0.1) 50%)');
    }, 300);
}



// All buttons
const buttons = document.querySelectorAll('button');

buttons.forEach(button => {

  button.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    });
});

// Red buttons
const redButtons = document.querySelectorAll('.redButton');

redButtons.forEach(button => {
  button.addEventListener('pointerdown', (event) => {
    
    setRedGlow(event);

    setTimeout(() => {
        reset(event)
    }, 150);
    
  });
});

// Blue buttons
const blueButtons = document.querySelectorAll('.blueButton');

blueButtons.forEach(button => {
  button.addEventListener('pointerdown', (event) => {
    
    event.target.style.scale = "0.9";
    event.target.style.backgroundColor = "rgba(30,30,200,0.2)";
    
  });

  button.addEventListener('pointerup', (event) => {
    
    button.style.scale = "1";
    button.style.backgroundColor = "rgba(100,100,100,0.5)";
    
  });
});

// Tip button
const tipButtons = document.querySelectorAll('.tipButton');

tipButtons.forEach(button => {
  button.addEventListener('pointerdown', (event) => {
    
    updateHelp();
    
  });

  button.addEventListener('pointerup', (event) => {
    
    clearHelp();
    
  });
});


function resetToggle(element) {
    // element.target.style.backgroundColor = "rgba(100,100,100,0.5)";
    element.target.style.backgroundColor = "";
    element.target.style.boxShadow = "";
    element.target.style.textShadow = "";
}

function setGreenGlow(element) {
    try {
        element.target.style.backgroundColor = "rgb(20, 204, 146)";
        element.target.style.boxShadow = "0 0 6vw 0.1vw rgb(20, 204, 146)";
        element.target.style.textShadow = "0 0 3vw #fff";
    } catch {
        element.style.backgroundColor = "rgb(20, 204, 146)";
        element.style.boxShadow = "0 0 6vw 0.1vw rgb(20, 204, 146)";
        element.style.textShadow = "0 0 3vw #fff";
    }
    
}

// Toggle buttons
const toggleButtons = document.querySelectorAll('.toggleButton');

toggleButtons.forEach(button => {
  button.addEventListener('pointerdown', (event) => {
    
    // button is pressed down
    event.target.style.scale = "0.9";

    // Altitude
    if (event.currentTarget.id == "altitude") {
        if (altitudeOn) {
            resetToggle(event);
            altitudeOn = false;
        } else {
            setGreenGlow(event);
            altitudeOn = true;
        }
    }

    // Snapping
    if (event.currentTarget.id == "snapping") {
        if (snappingOn) {
            resetToggle(event);
            snappingOn = false;
        } else {
            setGreenGlow(event);
            snappingOn = true;
        }
    }

    // Collection
    if (event.currentTarget.id == "collection") {
        if (collectionOn) {
            resetToggle(event);
            collectionOn = false;
        } else {
            setGreenGlow(event);
            collectionOn = true;
        }
    }

    // Collection
    if (event.currentTarget.id == "powerTransfer") {
        if (shipPowerTransfer) {
            resetToggle(event);
            shipPowerTransfer = false;
        } else {
            setGreenGlow(event);
            shipPowerTransfer = true;
        }
    }
    
    
  });

  button.addEventListener('pointerup', (event) => {
    
    // Button is depressed
    event.target.style.scale = "1";
    
  });
});


// Reset current planet
// Ship Colour
function changeShipColour() {
    currentShipColourIndex++;
    currentShipColourIndex = currentShipColourIndex % (shipColours.length);
    // console.log(currentShipColourIndex);
    shipGraphic.tint = shipColours[currentShipColourIndex];
}

resolutions = [0.25, 0.5, 1, 2];
resolutionNames = ["RETRO", "LOW", "NORMAL", "SHARP"]
antialiasOn = [false, true, true, true]
currentResolutionIndex = 3;
// Resolution
function changeResolution() {
    currentResolutionIndex++;
    currentResolutionIndex = currentResolutionIndex % resolutions.length
    app.renderer.resolution = resolutions[currentResolutionIndex];
    app.renderer.resize(app.screen.width, app.screen.height);
    document.getElementById("resolutionButton").innerHTML = `RESOLUTION<br>${resolutionNames[currentResolutionIndex]}`;
    app.renderer.antialias = antialiasOn[currentResolutionIndex];
}


// STATS MENU BY CLICKING MATERIALS
const materialButton = document.getElementById("materialLabel");

materialButton.addEventListener('pointerdown', (event) => {

    oldActiveMenuID = activeMenu;
    activeMenu = "statsMenu";

    menuFade();

    setTimeout(() => {
        switchMenu(oldActiveMenuID, activeMenu);
    }, 200);

});


// Menu switching
activeMenu = "mainMenu";
document.getElementById("deviceMenu").style.display = "none";
document.getElementById("deviceMenuTwo").style.display = "none";
document.getElementById("upgradeMenu").style.display = "none";
document.getElementById("planetSelectMenu").style.display = "none";
document.getElementById("configMenu").style.display = "none";
document.getElementById("settingsMenu").style.display = "none";
document.getElementById("statsMenu").style.display = "none";
document.getElementById("gadgetMenu").style.display = "none";
document.getElementById("infoMenu").style.display = "none";
document.getElementById("creditsMenu").style.display = "none";
document.getElementById("cameraEditMenu").style.display = "none";

// Upgrade Menus
document.getElementById("drillUpgradeMenu").style.display = "none";
// document.getElementById("refinerUpgradeMenu").style.display = "none";
// document.getElementById("satelliteUpgradeMenu").style.display = "none";

Object.values(upgrades).forEach(upgrade => {
    // .slice(0, -4) takes everything from the start up to the 4th character from the end
    // let menuIdToHide = upgrade.idCost.slice(0, -4) + "Menu";

    let menuIdToHide = upgrade.menuID;
    
    const element = document.getElementById(menuIdToHide);
    if (element) {
        element.style.display = "none";
    }
});


function switchMenu(oldActiveMenuID, newActiveMenuID) {
    document.getElementById(oldActiveMenuID).style.display = "none";
    document.getElementById(newActiveMenuID).style.display = "flex";
}


// Info text paragraphs
const container = document.getElementById('infoTexts');
const paragraphs = container.querySelectorAll('p');

const menuButtons = document.querySelectorAll('.menuButton');

menuButtons.forEach(button => {
  button.addEventListener('pointerdown', (event) => {

    if (!acceptingInput) return;
    acceptingInput = false;
    
    extractedId = button.id.toString().slice(0, -6) + "Menu";
    oldActiveMenuID = activeMenu;
    activeMenu = extractedId;

    if (activeMenu == "cameraEditMenu") {
        enterCameraMode();
    }

    menuFade();

    setTimeout(() => {
        switchMenu(oldActiveMenuID, activeMenu);
        // console.log(button.dataset.info);
        acceptingInput = true;

        paragraphs.forEach(p => {
            p.style.display = 'none';
        });

        if (button.dataset.info) document.getElementById(button.dataset.info).style.display = "";

    }, 200);
  });
});


function menuFade() {
    setTimeout(() => {
        // buttons.forEach(currentbutton => {
        // currentbutton.style.opacity = "0";
        document.getElementById("disapearingDiv").style.opacity = "0";
    // });
    }, 100);
    

    setTimeout(() => {
        // buttons.forEach(currentbutton => {
        // currentbutton.style.opacity = "1";
        // });
        document.getElementById("disapearingDiv").style.opacity = "1";
    }, 250);
}

const returnButtons = document.querySelectorAll('.returnButton');

returnButtons.forEach(button => {
  button.addEventListener('pointerdown', (event) => {

    if (!acceptingInput) return;
    acceptingInput = false;
    
    oldActiveMenuID = activeMenu;
    activeMenu = "mainMenu";


    resetCameraFocus();


    menuFade();
    
    setTimeout(() => {
        switchMenu(oldActiveMenuID, activeMenu);
        acceptingInput = true;
    }, 200);
    
  });
});

document.querySelectorAll('.configButton').forEach(button => {
  button.addEventListener('pointerdown', () => {
    if (!acceptingInput) return;
    acceptingInput = false;

    const oldMenu = activeMenu;
    activeMenu = "configMenu";

    resetCameraFocus(); // zooms back out when leaving the delete screen
    menuFade();

    setTimeout(() => {
        switchMenu(oldMenu, activeMenu);
        acceptingInput = true;
    }, 200);
  });
});

acceptingInput = true;
const deviceMenuTwoButton = document.querySelectorAll('.deviceMenuTwoButton');

deviceMenuTwoButton.forEach(button => {
  button.addEventListener('pointerdown', (event) => {
    if (!acceptingInput) return;
    acceptingInput = false;
    
    oldActiveMenuID = activeMenu;
    activeMenu = "deviceMenuTwo";

    menuFade();
    
    setTimeout(() => {
        switchMenu(oldActiveMenuID, activeMenu);
        acceptingInput = true;
    }, 200);
    
  });
});

const deviceMenuOneButton = document.querySelectorAll('.deviceMenuOneButton');

deviceMenuOneButton.forEach(button => {
  button.addEventListener('pointerdown', (event) => {

    if (!acceptingInput) return;
    acceptingInput = false;
    
    oldActiveMenuID = activeMenu;
    activeMenu = "deviceMenu";

    menuFade();
    
    setTimeout(() => {
        switchMenu(oldActiveMenuID, activeMenu);
        acceptingInput = true;
    }, 200);
    
  });
});



function updateLabels() {
    // DEPLOY
    document.getElementById("drillCostMaterial").textContent = formatNumber(currentPlanet.drillCostMaterial);
    document.getElementById("satelliteCostMaterial").textContent = formatNumber(currentPlanet.satelliteCostMaterial);
    document.getElementById("collectorCostMaterial").textContent = formatNumber(currentPlanet.collectorCostMaterial);
    document.getElementById("laserSatelliteCostMaterial").textContent = formatNumber(currentPlanet.laserSatelliteCostMaterial);
    document.getElementById("refinerCostMaterial").innerHTML = formatNumber(currentPlanet.refinerCostMaterial);
    document.getElementById("compactorCostMaterial").innerHTML = formatNumber(currentPlanet.compactorCostMaterial);
    document.getElementById("railgunCostMaterial").innerHTML = formatNumber(currentPlanet.railgunCostMaterial);
    // document.getElementById("smartCollectorCostMaterial").innerHTML = formatNumber(currentPlanet.smartCollectorCostMaterial);
    

    // UPGRADES
    document.getElementById("drillRateUpgradeCost").textContent = formatNumber(drillRateUpgradeCost);
    document.getElementById("drillLevel").textContent = "LVL " + formatNumber(drillLevel).toString();

    document.getElementById("collectionRadiusUpgradeCost").textContent = formatNumber(collectionRadiusUpgradeCost);
    document.getElementById("collectionRadiusLevel").textContent = "LVL " + formatNumber(collectionRadiusLevel).toString();

    document.getElementById("boostSpeedUpgradeCost").textContent = formatNumber(boostSpeedUpgradeCost);
    document.getElementById("boostSpeedLevel").textContent = "LVL " + formatNumber(boostSpeedLevel).toString();

    document.getElementById("materialValueUpgradeCost").textContent = formatNumber(materialValueUpgradeCost);
    document.getElementById("materialValueLevel").textContent = "LVL " + formatNumber(materialValueLevel).toString();

    Object.values(upgrades).forEach(upgrade => {
        document.getElementById(upgrade.idCost).textContent = formatNumber(upgrade.cost);
        document.getElementById(upgrade.idLevel).textContent = "LVL " + formatNumber(upgrade.level).toString();
    });
}




const holdButtons = document.querySelectorAll('.holdButton');
const HOLD_DURATION = 750;

holdButtons.forEach(button => {
    let animationFrameId;
    let startTime;

    // Function to completely reset the button state and stop the loop
    const resetBar = () => {
        cancelAnimationFrame(animationFrameId);
        button.style.background = ""; // Resets to the default CSS background
        button.style.scale = "1";
        button.style.width = "";
        button.style.height = "";
        button.style.boxShadow = "";
        button.style.textShadow = "";
        button.style.zIndex = "";
        button.style.margin = "";
        button.style.borderRadius = "";

        
        svg = button.querySelector("svg");
        if (svg) {
            svg.style.filter = "";
        }

        span = button.querySelector("span");
        if (span) {
            span.style.scale = "1";
        }

        
        // updating = true;
        updateLabels();
    };

    // The animation loop that runs every frame while held
    const updateBar = (timestamp) => {
        // Set the start time on the very first frame
        if (!startTime) startTime = timestamp;
        
        const elapsed = timestamp - startTime;
        let holdPercentage = (elapsed / HOLD_DURATION) * 100;


        // If the user has held for the full 3 seconds (100%+)
        if (holdPercentage >= 100) {

            const buttonId = button.id;

            if (upgrades.hasOwnProperty(buttonId)) {
                // 2. Pass the dynamic key to your purchase function
                purchaseUpgrade(buttonId);
            }
            

            if (button.id == "drill") {
                deploy('drill');
            } else if (button.id == "satellite") {
                deploy('satellite');
            } else if (button.id == "collector") {
                deploy('collector');
            } else if (button.id == "laserSatellite") {
                deploy('laserSatellite');
            } else if (button.id == "refiner") {
                deploy('refiner');
            } else if (button.id == "compactor") {
                deploy('compactor');
            } else if (button.id == "railgun") {
                deploy('railgun');
            } else if (button.id == "drillRate") {
                upgradeDrillRate();
            } else if (button.id == "collectionRadiusUpgrade") {
                upgradeCollectionLevel();
            } else if (button.id == "boostSpeedUpgrade") {
                upgradeBoostSpeedLevel();
            } else if (button.id == "materialValue") {
                upgradeMaterialValueLevel();
            } else if (button.id == "resetButton") {
                // localStorage.removeItem("space_game_save");
                localStorage.removeItem("debrisSave");
                window.location.reload();
                return;
            } else if (button.id == "resetPlanetButton") {
                resetCurrentPlanet();
            } else if (button.id == "resetMaterialButton") {
                material = 0;
            }else if (button.id == "shipColourButton") {
                changeShipColour();
            } else if (button.id == "resolutionButton") {
                changeResolution();
            } else if (button.id == "travelButton") {
                clearHelp();
                travelToSelectedPlanet();
            } else if (button.id == "unlockButton") {
                deployProbe();
            } else if (button.id == "destroyDeviceButton") {
                destroyDevice();
            }

            resetBar();
            return; // Exit the loop so it doesn't keep running
        }

        updating = false;

        // button.style.scale = "0.9";
        
        button.style.zIndex = "1000";
        // button.target.style.backgroundColor = "#EF233C";
        button.style.boxShadow = "0 0 8vw 0.1vw #3083DC";
        button.style.textShadow = "0 0 3vw #fff";

        svg = button.querySelector("svg");
        if (svg) {
            svg.style.filter = "drop-shadow(0 0 2.5vw #fff)";
        }

        span = button.querySelector("span");
        if (span) {
            span.style.scale = "0.85";
        }



        // Apply the gradient visually using template literals for cleaner syntax
        button.style.backgroundImage = `linear-gradient(to right, #96c4f6 0%, #96c4f6 ${holdPercentage}%, #3083DC ${holdPercentage}%, #3083DC 100%)`;
        // button.style.backgroundImage = `linear-gradient(to right, #3083DC 0%, #3083DC ${holdPercentage}%, #222222 ${holdPercentage}%, #222222 100%)`;


        // Loop the function for the next frame
        animationFrameId = requestAnimationFrame(updateBar);
    };

    // When the user presses down
    button.addEventListener('pointerdown', (event) => {
        startTime = null; // Reset the timer
        button.style.width = `calc(${getComputedStyle(button).width} - 3vw)`;
        button.style.height = `calc(${getComputedStyle(button).height} - 3vw)`;
        button.style.margin = "1.5vw";
        button.style.borderRadius = "3vw";
        animationFrameId = requestAnimationFrame(updateBar);
    });

    // When the user lets go
    button.addEventListener('pointerup', resetBar);

    // Cancel if the cursor drags off the button or the system interrupts the touch
    button.addEventListener('pointerleave', resetBar);
    button.addEventListener('pointercancel', resetBar);
});


// Text formatting
function formatNumber(num) {
  // Added: q (quadrillion), Q (quintillion), s (sextillion), 
  // S (septillion), o (octillion), n (nonillion), d (decillion)
  const suffixes = ['', 'k', 'm', 'b', 't', 'qd', 'qn', 'sx', 'Sp', 'o', 'n', 'd'];
  let suffixIndex = 0;

  // Scale the number down by 1000s until it's under 1000
  while (num >= 1000 && suffixIndex < suffixes.length - 1) {
    num /= 1000;
    suffixIndex++;
  }

  // Handle formatting based on the size of the resulting number
  if (num >= 100 || suffixIndex === 0) {
    return Math.floor(num) + suffixes[suffixIndex];
  } else if (num >= 10) {
    return num.toFixed(1).replace(/\.0$/, '') + suffixes[suffixIndex];
  } else {
    return num.toFixed(2).replace(/\.?0+$/, '') + suffixes[suffixIndex];
  }

  
}


// Info help
let helpNumber = 0;
document.getElementById("tipsContainer").style.visibility = "hidden";

let help = [
    "Welcome to DEBRIS!",
    "Drills mine minerals from the planet and shoot them to space.",
    "Use the RISE and DROP controls to fly around and collect minerals.",
    "The closer your orbit, the faster you circle the planet.",
    "Materials increase in value as they oxidise in space.",
    "Satellites use solar panels to harvest energy.",
    "Fly near a satellite to collect its energy."
]

function updateHelp(text) {
    document.getElementById("tipsContainer").style.visibility = "visible";
    document.getElementById("tips").textContent = text;
    helpNumber++;
    if (helpNumber == 7) helpNumber = 0;
}

function clearHelp() {
    document.getElementById("tipsContainer").style.visibility = "hidden";
}


function updateLevel(parent) {
//   const parent = document.getElementById(parentId);


  const immediateChildren = parent.querySelectorAll(':scope #level');

  immediateChildren.forEach(child => {
    oldLevel = child.textContent;
    oldLevel = parseInt(oldLevel.at(-1));
    newLevel = oldLevel + 1;
    child.textContent = "LVL " + newLevel.toString();
  });
}


// shipGraphic.tint = shipColours[currentShipColourIndex];