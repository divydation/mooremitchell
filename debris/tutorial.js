// Interactive tutorial. Public functions:
//   shouldOfferTutorial()  true for a brand new save (or an unfinished tutorial)
//   startTutorial()
//   exitTutorial()
// A "tutorialend" event fires on window when it finishes or is exited.

// Checked as the page loads, before the first autosave
const IS_NEW_SAVE = !localStorage.getItem('debrisSave') && !localStorage.getItem('space_game_save');
const TUTORIAL_KEY = 'debrisTutorialRunning';
let tutorial = null;

const STEP_KEY = 'debrisTutorialStep';

// The step to resume from, or null if no tutorial is part-way through
function savedTutorialStep() {
    if (localStorage.getItem(TUTORIAL_KEY) !== 'yes') return null;
    return Number(localStorage.getItem(STEP_KEY)) || 0;
}

function shouldOfferTutorial() {
    return IS_NEW_SAVE || localStorage.getItem(TUTORIAL_KEY) === 'yes';
}

// ---- Coloured text ----
function cssColour(className, fallback) {
    const el = document.createElement('span');
    el.className = className + ' inlineSpan';
    document.body.appendChild(el);
    const colour = getComputedStyle(el).color;
    el.remove();
    const rgb = colour.match(/\d+/g);
    return rgb ? (rgb[0] << 16) + (rgb[1] << 8) + Number(rgb[2]) : fallback;
}

function writeText(box, message) {
    if (box.message === message) return;
    box.message = message;
    box.removeChildren().forEach(child => child.destroy());

    const colours = {
        material: cssColour('material', 0x2EBFA5),
        energy: cssColour('energy', 0xFFE347),
        crystal: cssColour('crystal', 0xD336F2)
    };

    message.split('\n').forEach((line, row) => {
        let x = 0;
        const words = line.split(/(material|energy|crystals?)/i).filter(Boolean).map(part => {
            const colour = colours[part.toLowerCase().replace(/s$/, '')] ?? 0xFFFFFF;
            const text = new PIXI.Text(part.toUpperCase(), {
                fontFamily: 'Silkscreen', fontSize: 30, fill: colour
            });
            text.position.set(x, row * 40);
            x += text.width;
            return text;
        });
        words.forEach(text => { text.x -= x / 2; box.addChild(text); });
    });
}

// ---- Where text goes (scene coordinates) ----
const onTop = () => {
    const screenTop = planetScene.toLocal(new PIXI.Point(app.screen.width / 2, 0)).y;
    return { x: 500, y: (screenTop + 500 - tutorial.planet.radius) / 2 };
};
const nextTo = thing => thing && { x: thing.x, y: thing.y, gap: 45 };
const atShip = () => nextTo(shipPosition);
const atDevice = list => () => nextTo(tutorial.planet[list][0]) || onTop();
const atComet = () => {
    const c = tutorial.planet.comets[0];
    return c ? nextTo({ x: c.currentX, y: c.currentY }) : onTop();
};
const atCrystal = () => {
    const c = tutorial.planet.crystals[0];
    return c ? nextTo(polarToCartesian(c.radius, c.angle)) : onTop();
};

// ---- Helpers ----
const touch = () => window.matchMedia('(pointer: coarse)').matches;
const visible = id => document.getElementById(id)?.offsetParent != null;
const has = list => tutorial.planet[list].length > 0;

// Tells the player which button to press next
const deployText = (id, name) => () =>
    visible(id) ? `Hold ${name} to deploy it` : 'Select DEPLOY';

// Makes sure the player can always afford the device being taught
function afford(costKey, alreadyDone) {
    if (!alreadyDone && material < tutorial.planet[costKey]) {
        material = tutorial.planet[costKey];
        updateLabels();
    }
}

// Keeps a comet around for the comet steps
function needComet() {
    const planet = tutorial.planet;
    if (planet.comets.length || planet.crystals.length) return;
    spawnComet(planet);
    tutorial.comet = planet.comets[planet.comets.length - 1];
}

const cometInView = () => tutorial.planet.comets.some(c => Math.hypot(c.currentX - 500, c.currentY - 500) < 420);

// The ship flies itself by "holding" the buttons, so flames appear as normal
function riseTo(radius) { tutorial.riseGoal = radius; }

// A tiny boost, so the ship sits just ahead of the newest satellite
function tinyBoost() {
    const satellite = tutorial.planet.satellites[0];
    satellite.rotationSpeed = changeShipSpeed(satellite.radius - 12.5); // so they don't drift apart
    tutorial.boostFrames = Math.round(105 / boostSpeedAdd);
}

function autoFly() {
    if (tutorial.riseGoal) {
        riseButtonHeld = targetRadius < tutorial.riseGoal - 2;
        dropButtonHeld = targetRadius > tutorial.riseGoal + 2;
        if (!riseButtonHeld && !dropButtonHeld) tutorial.riseGoal = 0;
    }
    if (tutorial.boostFrames > 0) {
        tutorial.boostFrames--;
        boostButtonHeld = tutorial.boostFrames > 0;
    }
}

// Tutorial only: lasers stay charged and burn through comets quickly
function superLaser() {
    const planet = tutorial.planet;
    planet.laserSatellites.forEach(l => l.battery = Math.max(l.battery, 10));
    planet.comets.forEach(c => {
        const onScreen = Math.hypot(c.currentX - 500, c.currentY - 500) < 475;
        if (onScreen && planet.laserSatellites.some(l => !isLaserBlocked(l, c, planet))) {
            c.material -= 0.6 * app.ticker.deltaTime;
        }
    });
}

// ---- Menus and the pointing hand ----
function goHome() {
    if (activeMenu === 'mainMenu') return;
    switchMenu(activeMenu, 'mainMenu');
    activeMenu = 'mainMenu';
}

// X = black outline, o = white fill
const HAND = [
    '.....XX.........', '....XooX........', '....XooX........', '....XooX........',
    '....XooXXX......', '....XooXooXXX...', '....XooXooXooXX.', '....XooXooXooXoX',
    'XXX.XooXooXooXoX', 'XooXXooooooooooX', 'XoooXooooooooooX', '.XoooooooooooooX',
    '..XooooooooooooX', '..XoooooooooooX.', '...XooooooooooX.', '....XooooooooX..',
    '.....XoooooooX..', '.....XXXXXXXXX..'
];

function createHand() {
    const pixels = HAND.flatMap((row, y) => [...row].map((p, x) => p === '.' ? '' :
        `<rect x="${x}" y="${y}" width="1.05" height="1.05" fill="${p === 'X' ? '#141414' : '#fff'}"/>`));
    const hand = document.createElement('div');
    hand.innerHTML = `<svg width="48" height="54" viewBox="0 0 16 18">${pixels.join('')}</svg>`;
    // scaleY(-1) points the finger down. Remove it to point up.
    hand.style.cssText = 'position:fixed; z-index:10000; pointer-events:none; transform:scaleY(-1); line-height:0; display:none';
    document.body.appendChild(hand);
    return hand;
}

// The button to press next, going through the menus if it's hidden
function findButton(id) {
    const shown = selector => [...document.querySelectorAll(selector)].find(el => el.offsetParent !== null);
    return shown('#' + id)
        || shown('#deviceButton')
        || (id === 'laserSatellite' && shown('#deviceMenu .deviceMenuTwoButton'))
        || shown('.returnButton');
}

const ease = t => (1 - Math.cos(Math.PI * Math.min(Math.max(t, 0), 1))) / 2;

function moveHand(step) {
    const id = typeof step.point === 'function' ? step.point() : step.point;
    const button = id && !tutorial.met && findButton(id);
    tutorial.hand.style.display = button ? 'block' : 'none';
    if (!button) return;

    const seconds = performance.now() / 1000;
    const hold = button.classList.contains('holdButton') || ['riseButton', 'dropButton', 'boostButton'].includes(button.id);
    let lift; // 1 = raised, 0 = touching the button
    if (hold) {
        const t = seconds % 2.8; // down, hold 1s, up, wait 1s
        lift = t < 1.4 ? 1 - ease(t / 0.4) : ease((t - 1.4) / 0.4);
    } else {
        lift = ease(1 - Math.abs((seconds % 1) * 2 - 1)); // smooth bob
    }

    const box = button.getBoundingClientRect();
    // sized from the screen width on phones
    const width = innerWidth < innerHeight ? innerWidth * 0.14 : 48;
    const height = width * 54 / 48;
    const svg = tutorial.hand.firstChild;
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    tutorial.hand.style.left = `${box.left + box.width / 2 - width * 6 / 16}px`;
    tutorial.hand.style.top = `${box.top + box.height / 2 - height - lift * width * 0.375}px`;
}

function cometText() {
    const c = tutorial.planet.comets[0];
    if (!c) return 'This is a comet';
    const topLeft = planetScene.toLocal(new PIXI.Point(0, 0));
    const bottomRight = planetScene.toLocal(new PIXI.Point(app.screen.width, app.screen.height));
    const offScreen = c.currentX < topLeft.x || c.currentX > bottomRight.x
        || c.currentY < topLeft.y || c.currentY > bottomRight.y;
    if (!offScreen) return 'This is a comet';
    return c.currentX < 500 ? '< This is a comet' : 'This is a comet >';
}

// ---- The steps ----
// text: string or function. at: position. done: moves on when true.
// delay: pause after done. info: shows OK (once ready() is true, if given).
// enter: runs once. tick: runs every frame.
// A command waits for the player. An explanation waits for OK.
const press = (key, button, action) => () => `${touch() ? 'Hold ' + button : 'Press ' + key} to ${action}`;
const explain = (text, extra = {}) => ({ text, at: onTop, info: true, ...extra });

const STEPS = [
    { text: press('R', 'RISE', 'rise'), at: atShip, point: 'riseButton', done: () => flightRadius >= 440 },
    explain('Higher up,\nyou orbit slower'),

    { text: press('D', 'DROP', 'drop'), at: atShip, point: 'dropButton', done: () => flightRadius <= tutorial.planet.radius + 22 },
    explain('Lower down,\nyou orbit faster'),

    { text: press('B', 'BOOST', 'boost'), at: atShip, point: 'boostButton',
      enter: () => riseTo(200), // back to the starting orbit
      done: () => boostAmount > boostSpeedAdd * 0.6, delay: 2 },
    explain('Boosting moves you\nalong your orbit'),

    { text: deployText('drill', 'DRILL'), at: onTop,
      point: 'drill',
      tick: () => afford('drillCostMaterial', has('drills')), done: () => has('drills') },
    explain('The drill lands\nand mines Material', { ready: () => has('materialsToCollect') }),
    explain('Material is worth more\nthe longer it spends in space', {}),

    { text: 'Collect the Material', at: onTop,
      done: () => material > tutorial.start.material, delay: 3 },
    explain('We can automate\nthis collection\nusing Energy', { }),

    { text: () => visible('satellite') ? 'Hold SATELLITE to deploy it' : 'Deploy a satellite', at: onTop,
      enter: () => riseTo(440), // the edge, where the collector should go
      waitForFlight: true,
      point: 'satellite',
      tick: () => afford('satelliteCostMaterial', has('satellites')), done: () => has('satellites') },
    explain('Satellites store power', { enter: tinyBoost }),

    { text: 'Fly near the satellite\nto collect Energy', at: atDevice('satellites'),
      done: () => energy > tutorial.start.energy, delay: 4 },
    explain('A satellite can power\nother useful devices'),

    { text: 'Deploy a COLLECTOR\nnear the satellite', at: onTop,
      point: 'collector',
      tick: () => afford('collectorCostMaterial', has('collectors')), done: () => has('collectors') },
    explain('With enough battery,\nit collects Material', {
        // Rise out of the collector's way
        enter: () => riseTo(200) }), // halfway
    explain('Placing them in high orbit\nmight be beneficial', { }),

    { text: cometText, at: atComet, tick: needComet, done: cometInView, delay: 4 },
    explain('Comets contain Crystals', { tick: needComet }),

    { text: 'Deploy another satellite', at: onTop, point: 'satellite', stayInMenu: true,
      enter: () => riseTo(200), // back to the middle
      waitForFlight: true,
      tick: () => { needComet(); afford('satelliteCostMaterial', tutorial.planet.satellites.length > tutorial.start.satellites); },
      done: () => tutorial.planet.satellites.length > tutorial.start.satellites },
    { text: 'Now deploy a LASER\nnear the satellite', at: onTop, point: 'laserSatellite', enter: tinyBoost,
      tick: () => { needComet(); afford('laserSatelliteCostMaterial', has('laserSatellites')); },
      done: () => has('laserSatellites') },
    explain('With enough battery,\nthe laser will beam the comet', {
        enter: () => riseTo(320), // between halfway and the edge
        tick: () => { needComet(); superLaser(); },
        ready: () => has('crystals') || crystal > tutorial.start.crystal }),

    { text: 'Collect\nthe Crystal', at: atCrystal,
      hide: () => !has('crystals') || tutorial.planet.crystals[0].timeInTractorBeam > 0,
      done: () => !has('crystals') || crystal > tutorial.start.crystal },
    explain('Crystals can be used\nto upgrade devices', {
        enter: () => { crystal = Math.max(crystal, 10, drillRateUpgradeCost); updateLabels(); } }),

    { text: () => visible('drillRate') ? 'Upgrade the Drill Rate'
            : visible('drillUpgradeButton') ? 'Click the UPGRADE button\nfor the drill'
            : 'Click DEPLOY', at: onTop,
      enter: goHome,
      point: () => visible('drillRate') ? 'drillRate' : 'drillUpgradeButton',
      tick: () => { if (drillLevel === tutorial.start.drillLevel && crystal < drillRateUpgradeCost) { crystal = drillRateUpgradeCost; updateLabels(); } },
      done: () => drillLevel > tutorial.start.drillLevel },
    explain('Your drills now\nmine faster', { enter: () => setTimeout(goHome, 400) }),

    explain('There are many more devices\nto deploy and discover', { }),
    explain('There are many more planets\nto probe and travel to', { }),
    explain('Could there be something\nhidden beyond the sun?'),
    explain('Start by collecting more Material\nto place more drills\nand set up a system.\nGood luck!', { ok: 'OK >' })
];

// ---- Running it ----
function goToStep(index) {
    if (index >= STEPS.length) return exitTutorial();
    tutorial.index = index;
    localStorage.setItem(STEP_KEY, index);
    saveGame(); // keeps the game save in step with the tutorial
    tutorial.time = 0;
    tutorial.met = false;
    tutorial.after = 0;
    tutorial.clicked = false;
    tutorial.start = { material, energy, crystal, drillLevel, satellites: tutorial.planet.satellites.length };
    STEPS[index].enter?.();
}

// Positions text, keeping it on the screen
// Phones get bigger text, but never wider than the screen
const textScale = () => innerWidth < innerHeight ? 1.6 : 1;
function sizeText(box, wanted = textScale()) {
    box.scale.set(1);
    const room = planetScene.toLocal(new PIXI.Point(app.screen.width, 0)).x
        - planetScene.toLocal(new PIXI.Point(0, 0)).x - 30;
    box.scale.set(Math.min(wanted, room / (box.width || 1)));
}

function placeText(box, { x, y, gap }, extra = 0) {
    const topLeft = planetScene.toLocal(new PIXI.Point(0, 0));
    const bottomRight = planetScene.toLocal(new PIXI.Point(app.screen.width, app.screen.height));
    const half = box.width / 2 + 10;
    const height = box.height + extra;
    const top = gap ? y - gap - height : y - height / 2;
    box.position.set(
        Math.max(topLeft.x + half, Math.min(bottomRight.x - half, x)),
        Math.max(topLeft.y + 10, Math.min(bottomRight.y - height - 10, top))
    );
}

// Removes every comet except the tutorial's own, for the whole tutorial
function clearOtherComets() {
    const { planet, index } = tutorial;
    // After a refresh, take over the saved comet
    if (tutorial.comet === undefined && index >= STEPS.findIndex(s => s.at === atComet)) {
        tutorial.comet = planet.comets[0];
    }
    planet.comets.filter(c => c !== tutorial.comet).forEach(c => c.graphic.destroy());
    planet.comets = planet.comets.filter(c => c === tutorial.comet);
}

const deviceCount = () => Object.values(DEVICES).reduce((total, { list }) => total + tutorial.planet[list].length, 0);

// Locks the satellite button while the ship is still flying to its new height
function lockSatellite(locked) {
    const button = document.getElementById('satellite');
    button.style.pointerEvents = locked ? 'none' : '';
    if (locked) button.dataset.waiting = 'yes'; // affordable.js fades it
    else delete button.dataset.waiting;
}

function updateTutorial() {
    const { box, valueBox, okBox, planet } = tutorial;
    const onPlanet = view === 'planet' && currentPlanet === planet;
    box.visible = valueBox.visible = okBox.visible = onPlanet;
    if (!onPlanet) tutorial.hand.style.display = 'none';
    if (!onPlanet) return; // paused while the player is elsewhere

    const step = STEPS[tutorial.index];
    tutorial.time += app.ticker.deltaMS / 1000;
    autoFly();
    clearOtherComets();

    const devices = deviceCount();
    if (devices > tutorial.devices && !step.stayInMenu) setTimeout(goHome, 400); // lets the button finish first
    tutorial.devices = devices;
    step.tick?.();

    const flying = Boolean(step.waitForFlight && (tutorial.riseGoal || Math.abs(flightRadius - targetRadius) > 3));
    lockSatellite(flying);
    writeText(box, flying ? '' : typeof step.text === 'function' ? step.text() : step.text);
    writeText(okBox, step.ok || 'OK >');
    okBox.visible = Boolean(step.info) && (step.ready?.() ?? true);
    box.visible = !step.hide?.();
    sizeText(box);
    sizeText(okBox, textScale() * (textScale() > 1 ? 1.25 : 1));
    placeText(box, step.at(), okBox.visible ? okBox.height + 12 : 0);
    okBox.position.set(box.x, box.y + box.height + 12);
    planetScene.addChild(box, okBox); // keeps them above newer objects

    const stepFor = id => STEPS.findIndex(s => s.point === id);
    showValues(tutorial.index >= stepFor('drill') && tutorial.index < stepFor('satellite'));
    moveHand(flying ? {} : step);

    if (step.info) {
        if (tutorial.clicked) goToStep(tutorial.index + 1);
        return;
    }
    if (step.done()) tutorial.met = true;
    if (tutorial.met) tutorial.after += app.ticker.deltaMS / 1000;
    if (tutorial.met && tutorial.after >= (step.delay ?? 0)) goToStep(tutorial.index + 1);
}

// One label per piece of material
function showValues(show) {
    const { valueBox, labels, planet } = tutorial;
    const minerals = show ? planet.materialsToCollect : [];

    labels.forEach((label, mineral) => {
        if (!minerals.includes(mineral)) {
            label.destroy();
            labels.delete(mineral);
        }
    });

    minerals.forEach(mineral => {
        if (!labels.has(mineral)) {
            const label = new PIXI.Text('', { fontFamily: 'Silkscreen', fontSize: 24, fill: cssColour('material', 0x2EBFA5) });
            label.anchor.set(0.5, 1);
            labels.set(mineral, valueBox.addChild(label));
        }
        const label = labels.get(mineral);
        label.text = Math.floor(mineral.value);
        label.scale.set(textScale());
        label.position.set(mineral.graphic.x, mineral.graphic.y - 10);
    });
    planetScene.addChild(valueBox);
}

function startTutorial(fromStep = 0) {
    if (tutorial) return;
    localStorage.setItem(TUTORIAL_KEY, 'yes');
    tutorial = { planet: currentPlanet, box: new PIXI.Container(), valueBox: new PIXI.Container(), okBox: new PIXI.Container(), labels: new Map(), hand: createHand() };
    writeText(tutorial.okBox, 'OK >');
    tutorial.okBox.interactive = true;
    tutorial.okBox.eventMode = 'static';
    tutorial.okBox.cursor = 'pointer';
    tutorial.okBox.hitArea = new PIXI.Rectangle(-120, -10, 240, 60); // easy to tap
    tutorial.okBox.on('pointertap', () => { tutorial.clicked = true; });
    planetScene.addChild(tutorial.box, tutorial.valueBox, tutorial.okBox);
    tutorial.devices = deviceCount();
    goToStep(fromStep);
    app.ticker.add(updateTutorial);
}

function exitTutorial() {
    localStorage.removeItem(TUTORIAL_KEY);
    localStorage.removeItem(STEP_KEY);
    if (!tutorial) return;
    app.ticker.remove(updateTutorial);
    lockSatellite(false);
    tutorial.box.destroy({ children: true });
    tutorial.valueBox.destroy({ children: true });
    tutorial.okBox.destroy({ children: true });
    tutorial.hand.remove();
    riseButtonHeld = dropButtonHeld = boostButtonHeld = false;
    tutorial = null;
    goHome();
    window.dispatchEvent(new Event('tutorialend'));
}