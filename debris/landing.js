// The DEBRIS title screen. Load this after tutorial.js.
(function () {
    // The game autosaves behind this screen, so remember that a new player hasn't started yet
    const NOT_STARTED = 'debrisNotStarted';
    if (IS_NEW_SAVE) localStorage.setItem(NOT_STARTED, 'yes');
    const hasSave = localStorage.getItem(NOT_STARTED) !== 'yes';

    // Patch notes is your changelog box, with BACK instead of PLAY
    returnStylesToNormal();
    const changelog = document.getElementById('changelog');
    const playButton = document.getElementById('playButton');
    const backButton = playButton.cloneNode(); // a copy without the old click code
    backButton.textContent = 'back';
    playButton.replaceWith(backButton);
    backButton.addEventListener('click', () => fadeOut(changelog, () => changelog.style.display = 'none'));
    changelog.style.zIndex = 10001;
    // dim the screen behind it, like the other popups
    Object.assign(changelog.style, { position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.7)' });
    // Your CSS scales this box by 1.5 in portrait, so 61vw shows as about 92vw
    const notesBox = changelog.querySelector('.changelog');
    function sizeNotes() {
        const tall = innerWidth < innerHeight;
        notesBox.style.width = tall ? '61vw' : '80vw';
        notesBox.style.border = `${tall ? 4 / 1.5 : 4}px solid #383838`;
    }

    // no sliding parts: the whole box only fades
    [changelog, ...changelog.querySelectorAll('*')].forEach(noMotion);

    // Your CSS has !important transitions, so these must be !important too
    function noMotion(element) {
        element.style.setProperty('transition', 'none', 'important');
        element.style.setProperty('animation', 'none', 'important');
    }
    function fadeIn(element) { element.animate([{ opacity: 0 }, { opacity: 1 }], 200); }
    function fadeOut(element, done) { element.animate([{ opacity: 1 }, { opacity: 0 }], 200).onfinish = done; }

    function showPatchNotes() {
        changelog.style.display = 'flex';
        sizeNotes();
        fadeIn(changelog);
    }

    const menu = document.getElementById('lowerHUD');
    menu.style.opacity = 0;
    menu.style.pointerEvents = 'none';

    const screen = document.createElement('div');
    screen.style.cssText = 'position:fixed; inset:0; z-index:10000; overflow:hidden; background:rgb(20,20,20); transition:opacity .4s';

    const planet = document.createElement('div');
    planet.style.cssText = 'position:absolute; border-radius:50%';
    planet.style.background = hasSave ? currentPlanet.color : '#EF233C';

    // The title copies the font of the DEBRIS heading in the changelog
    const gameFont = getComputedStyle(document.querySelector('.changelog .subtitle'));
    const title = document.createElement('div');
    title.textContent = 'DEBRIS';
    title.style.cssText = 'position:absolute; top:14vh; left:50%; transform:translateX(-50%); color:#fff; line-height:1; white-space:nowrap; font-size:20vh; transition:opacity .4s';
    title.style.fontFamily = gameFont.fontFamily;
    title.style.fontWeight = gameFont.fontWeight;

    // Like the game's shadow: a long dark strip starting at the planet's centre
    const shadow = document.createElement('div');
    shadow.style.cssText = 'position:absolute; background:rgba(0,0,0,0.8); transform-origin:0 50%; pointer-events:none';
    if (hasSave && currentPlanet.name === 'sun') shadow.style.display = 'none';

    const column = 'display:flex; justify-content:center; align-items:center; gap:14px';
    const content = document.createElement('div');
    content.style.cssText = `${column}; flex-direction:column; position:absolute; left:50%; transform:translateX(-50%); width:max-content; max-width:96vw; transition:opacity .4s`;
    const mainRow = document.createElement('div');
    const otherRow = document.createElement('div');
    content.append(mainRow, otherRow);

    // Phones and other tall screens get their own layout
    const isTall = () => innerWidth < innerHeight;

    function makeButton(label, onClick) {
        const button = document.createElement('button');
        button.className = 'redButton';
        button.textContent = label;
        // These override the square, oversized styling .redButton has in the game menu
        button.style.cssText = `flex:none; min-width:0; min-height:0; max-width:none; max-height:none;
            aspect-ratio:auto; margin:0; line-height:1; white-space:nowrap; border-radius:12px`;
        noMotion(button);
        button.addEventListener('click', onClick);
        return button;
    }

    function addButton(row, label, onClick) {
        const button = row.appendChild(makeButton(label, onClick));
        if (row === otherRow) button.style.background = '#262626'; // darker: not a main button
        return button;
    }

    function sizeButton(button, main) {
        const tall = isTall();
        const height = tall ? (main ? 'min(17vw, 9vh)' : 'min(13vw, 7vh)') : (main ? 'min(100px, 11vh)' : 'min(70px, 8vh)');
        Object.assign(button.style, {
            height,
            borderRadius: tall ? '4vw' : '12px', // vw so phones get the same rounding
            width: tall ? '75vw' : 'auto',
            padding: '0 22px',
            fontSize: tall ? (main ? '5.5vw' : '4.2vw') : (main ? 'clamp(14px, min(4.5vh, 5vw), 28px)' : 'clamp(12px, 2.6vh, 18px)')
        });
    }

    // A popup in the game's style. Returns the panel to fill.
    function popup(heading) {
        const back = document.createElement('div');
        back.style.cssText = 'position:fixed; inset:0; z-index:10002; background:rgba(0,0,0,0.7); display:flex; justify-content:center; align-items:center';
        const panel = document.createElement('div');
        panel.style.cssText = 'background:rgb(20,20,20); border:4px solid #383838; border-radius:24px; box-sizing:border-box; max-height:90%; overflow:auto; display:flex; flex-direction:column; align-items:stretch; gap:12px; color:#fff; text-align:center';
        panel.style.fontFamily = gameFont.fontFamily;
        const tall = isTall();
        Object.assign(panel.style, {
            width: tall ? '92vw' : 'min(90vw, 560px)',
            padding: tall ? '6vw' : '28px',
            borderRadius: tall ? '6vw' : '24px',
            fontSize: tall ? '4.5vw' : '20px',
            gap: tall ? '3vw' : '14px',
            lineHeight: '1.5',
            touchAction: 'pan-y' // your CSS turns touch scrolling off
        });
        panel.innerHTML = `<div style="font-size:1.5em">${heading}</div>`;
        back.appendChild(panel);
        back.addEventListener('click', event => { if (event.target === back) fadeOut(back, () => back.remove()); });
        document.body.appendChild(back);
        fadeIn(back);

        const addChoice = (label, onClick, main = true) => {
            const button = panel.appendChild(makeButton(label, onClick));
            sizeButton(button, false);
            button.style.width = '100%';
            if (!main) button.style.background = '#262626';
            return button;
        };
        return { panel, addChoice, close: () => fadeOut(back, () => back.remove()) };
    }

    const arrow = path => `<svg viewBox="0 0 24 24" style="display:inline-block; flex:none; width:1.3em; height:1.3em; margin:0; fill:none; stroke:#fff; stroke-width:2.5"><path d="${path}"/></svg>`;
    const downloadIcon = arrow('M12 3v12m-5-5 5 5 5-5M4 20h16');
    const uploadIcon = arrow('M12 15V3m-5 5 5-5 5 5M4 20h16');
    const withIcon = (icon, label) => `<div style="display:flex; justify-content:center; align-items:center; gap:0.6em">${icon}<span>${label}</span></div>`;

    // A copy of the game's resource bar, so your CSS styles it exactly as in the game
    function resourceBar(save) {
        const bar = document.querySelector('.resources').cloneNode(true);
        const amounts = [save.energy, save.material, save.crystal];
        [...bar.children].forEach((box, i) => box.querySelector('p').textContent = formatNumber(Math.floor(amounts[i] || 0)));
        [bar, ...bar.querySelectorAll('*')].forEach(el => { el.removeAttribute('id'); noMotion(el); });
        Object.assign(bar.style, { width: '100%', height: 'auto' });
        // In landscape the game shrinks its HUD to 0.35, so do the same here
        bar.style.zoom = innerWidth < innerHeight ? 0.9 : 0.35;
        return bar;
    }

    function showSaves() {
        const { addChoice, close } = popup('SAVES');

        const download = addChoice('', downloadSave);
        download.innerHTML = withIcon(downloadIcon, 'Download save');
        Object.assign(download.style, { height: 'auto', padding: '1em', display: 'flex', flexDirection: 'column', gap: '1em' });
        try {
            download.appendChild(resourceBar(JSON.parse(readSave())));
        } catch (error) {
            // no save yet, so there is nothing to show
        }

        addChoice('', loadSaveFile).innerHTML = withIcon(uploadIcon, 'Load save');
        if (readSave('_preUpdate')) addChoice('', downloadOldSave).innerHTML = withIcon(downloadIcon, 'Pre-update save');
        addChoice('Close', close, false);
    }

    function showCredits() {
        const { panel, addChoice, close } = popup('CREDITS');
        [
            'Created by Mitchell Moore © 2026',
            'Special thanks to Year 7, 8, 9, and 10 Students.',
            'Submit feedback, bugs, or music by email.'
        ].forEach(text => {
            const line = document.createElement('div');
            line.textContent = text;
            panel.appendChild(line);
        });
        addChoice('Copy email', () => navigator.clipboard.writeText('mitchellmooore@gmail.com'));
        addChoice('Close', close, false);
    }

    let spaceNeeded = 0;

    // Buttons sit halfway between the title and the planet
    function layout() {
        const tall = isTall();
        title.style.top = tall ? '10%' : '12vh';
        title.style.fontSize = tall ? 'min(18vw, 12vh)' : '16vh';
        [mainRow, otherRow].forEach(row => row.style.cssText = `${column}; flex-direction:${tall ? 'column' : 'row'}; flex-wrap:nowrap`);
        [...mainRow.children].forEach(button => sizeButton(button, true));
        [...otherRow.children].forEach(button => sizeButton(button, false));

        const titleBottom = title.getBoundingClientRect().bottom;
        // title, both button rows, the gap between them and some breathing room
        spaceNeeded = titleBottom + mainRow.offsetHeight + otherRow.offsetHeight + 14 + innerHeight * 0.07;
        const big = bigPlanet();
        content.style.top = `${titleBottom}px`;
        content.style.height = `${big.y - big.r - titleBottom}px`;
    }

    // Where the big planet sits: nearly as wide as the screen, with only its top showing
    function bigPlanet() {
        // Tall screens: wider than the screen, filling the bottom third
        if (isTall()) {
            const r = innerWidth * 1.5;
            const top = Math.min(Math.max(innerHeight * 2 / 3, spaceNeeded), innerHeight * 0.92);
            return { x: innerWidth / 2, y: top + r, r };
        }
        const r = innerWidth / 2 - 6; // 6px gap at each side
        const top = Math.min(Math.max(innerHeight * 0.65, innerHeight - r * 0.8, spaceNeeded), innerHeight * 0.92);
        return { x: innerWidth / 2, y: top + r, r };
    }

    function placePlanet({ x, y, r }) {
        Object.assign(planet.style, {
            left: `${x - r}px`, top: `${y - r}px`, width: `${2 * r}px`, height: `${2 * r}px`
        });
        Object.assign(shadow.style, {
            left: `${x}px`, top: `${y - r}px`, height: `${2 * r}px`, width: `${3 * (innerWidth + innerHeight)}px`
        });
    }
    function resize() {
        layout();
        placePlanet(bigPlanet());
    }

    // Where the game's own planet is on screen
    function gamePlanet() {
        const centre = planetScene.toGlobal(new PIXI.Point(500, 500));
        const edge = planetScene.toGlobal(new PIXI.Point(500 + currentPlanet.radius, 500));
        const canvasBox = app.view.getBoundingClientRect();
        return { x: canvasBox.left + centre.x, y: canvasBox.top + centre.y, r: edge.x - centre.x };
    }

    // Fades a definition of debris in and out, then calls next()
    function showDefinition(next) {
        const text = document.createElement('div');
        text.innerHTML = '<div style="white-space:nowrap"><span style="display:inline; color:#EF233C">DEBRIS</span>, <i style="display:inline">noun.</i></div><br>All the objects in orbit around the Earth that were created by human activity, but now have no useful purpose.';
        text.style.cssText = 'position:absolute; left:10%; width:80%; transform:translateY(-50%); color:#fff; text-align:center; line-height:1.6; opacity:0; transition:opacity 2s';
        text.style.fontFamily = gameFont.fontFamily;
        text.style.fontSize = isTall() ? '5vw' : 'min(2.5vw, 4vh)';
        const big = bigPlanet();
        text.style.top = `${(big.y - big.r) / 2}px`;
        screen.appendChild(text);

        setTimeout(() => { text.style.opacity = 1; }, 1000);  // slow 2s fade in
        setTimeout(() => { text.style.opacity = 0; }, 8000);  // after 5s of reading
        setTimeout(() => { text.remove(); next(); }, 10000);
    }

    // tutorialStep: null for no tutorial, otherwise the step to start from
    function play(tutorialStep, intro = false) {
        localStorage.removeItem(NOT_STARTED);
        window.removeEventListener('resize', resize);
        content.style.opacity = 0;
        title.style.opacity = 0;
        content.style.pointerEvents = 'none';

        if (intro) showDefinition(() => zoomIn(tutorialStep));
        else zoomIn(tutorialStep);
    }

    let zoom = null; // set while the planet is shrinking into the game

    // Turns the shadow, and runs the zoom once a button has been pressed
    function frame(now) {
        if (!screen.isConnected) return;
        let angle = Math.PI + now / 30000 * Math.PI * 2; // starts on the left // one turn every 30 seconds

        if (zoom) {
            const t = Math.min(Math.max((now - zoom.start) / 2000, 0), 1); // 2 seconds
            const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
            const from = bigPlanet();
            const to = gamePlanet();
            const amount = zoom.reverse ? 1 - eased : eased; // 0 = title, 1 = game
            const mix = key => from[key] + (to[key] - from[key]) * amount;
            placePlanet({ x: mix('x'), y: mix('y'), r: mix('r') });

            // Swing the shadow round (the short way) to match the game's
            const gap = (currentPlanet.currentOrbitRotation || 0) - angle;
            angle += Math.atan2(Math.sin(gap), Math.cos(gap)) * amount;
            if (t === 1 && zoom.reverse) showTitle();
            else if (t === 1 && !zoom.done) finish();
        }

        shadow.style.transform = `rotate(${angle}rad)`;
        requestAnimationFrame(frame);
    }

    function zoomIn(tutorialStep) {
        if (currentPlanet.name === 'sun') shadow.style.display = 'none';
        zoom = { start: performance.now(), tutorialStep };
    }

    // Cross-fade to the real game, then bring in the menu
    function finish() {
        zoom.done = true;
        screen.style.opacity = 0;
        menu.style.transition = 'opacity 1s';
        menu.style.opacity = 1;
        menu.style.pointerEvents = '';
        setTimeout(() => {
            screen.remove();
            if (zoom.tutorialStep !== null) startTutorial(zoom.tutorialStep);
        }, 400);
    }

    // The zoom out has finished, so bring the title and buttons back
    function showTitle() {
        zoom = null;
        content.style.opacity = 1;
        title.style.opacity = 1;
        content.style.pointerEvents = '';
        window.addEventListener('resize', resize);
    }

    // Called by the EXIT GAME button
    window.exitGame = function () {
        if (screen.isConnected) return; // already on the title screen

        mainRow.replaceChildren();
        addButton(mainRow, 'Continue', () => play(savedTutorialStep()));
        planet.style.background = currentPlanet.color;
        shadow.style.display = currentPlanet.name === 'sun' ? 'none' : '';
        content.style.opacity = 0;
        title.style.opacity = 0;

        screen.style.opacity = 0;
        document.body.appendChild(screen);
        resize();
        screen.offsetHeight; // makes the fade in start from invisible
        screen.style.opacity = 1;

        zoom = { start: performance.now() + 400, reverse: true }; // shrink back after the fade
        requestAnimationFrame(frame);

        // Tidy up only once the title screen covers the game, so nothing is seen changing
        setTimeout(() => {
            menu.style.transition = 'none';
            menu.style.opacity = 0;
            menu.style.pointerEvents = 'none';

            // Stop a running tutorial, but remember where it was up to
            const step = savedTutorialStep();
            exitTutorial();
            if (step !== null) {
                localStorage.setItem(TUTORIAL_KEY, 'yes');
                localStorage.setItem(STEP_KEY, step);
            }
            goHome(); // back to the main menu for next time
            resetCameraFocus();
            saveGame();
        }, 450);
    };

    if (hasSave) {
        addButton(mainRow, 'Continue', () => play(savedTutorialStep())); // resumes a part-finished tutorial
    } else {
        addButton(mainRow, 'New game', () => { exitTutorial(); play(null); });
        addButton(mainRow, 'Tutorial', () => { material = 0; updateLabels(); play(0, true); });
    }
    addButton(otherRow, 'Patch notes', showPatchNotes);
    addButton(otherRow, 'Configure saves', showSaves);

    addButton(otherRow, 'Credits', showCredits);

    screen.append(shadow, planet, title, content);
    document.body.appendChild(screen);
    resize();
    requestAnimationFrame(frame);
    document.fonts.ready.then(() => { if (content.style.opacity !== '0') resize(); });
    window.addEventListener('resize', resize);
})();