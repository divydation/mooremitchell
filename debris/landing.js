// The DEBRIS title screen. Load this after tutorial.js.
(function () {
    // The game autosaves behind this screen, so remember that a new player hasn't started yet
    const NOT_STARTED = 'debrisNotStarted';
    if (IS_NEW_SAVE) localStorage.setItem(NOT_STARTED, 'yes');
    const hasSave = localStorage.getItem(NOT_STARTED) !== 'yes';

    // Changelog: only opened from this screen now, with BACK instead of PLAY
    returnStylesToNormal();
    const changelog = document.getElementById('changelog');
    const playButton = document.getElementById('playButton');
    const backButton = playButton.cloneNode(); // a copy without the old click code
    backButton.textContent = 'back';
    playButton.replaceWith(backButton);
    backButton.addEventListener('click', () => changelog.style.display = 'none');
    changelog.style.zIndex = 10001;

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

    // Buttons sit in a row (wrapping only if the screen is too narrow)
    const content = document.createElement('div');
    content.style.cssText = 'position:absolute; left:50%; transform:translateX(-50%); width:max-content; max-width:96vw; padding-bottom:10vh; display:flex; flex-wrap:wrap; justify-content:center; gap:14px; transition:opacity .4s';

    const stars = document.createElement('div');
    stars.style.cssText = 'position:absolute; inset:0; pointer-events:none; transition:opacity .8s';

    // Scatter small stars, leaving space around the title, buttons and planet
    function placeStars(big) {
        const gap = 35;
        const boxes = [title, content].map(el => el.getBoundingClientRect());
        const clear = (x, y) => Math.hypot(x - big.x, y - big.y) > big.r + gap
            && boxes.every(b => x < b.left - gap || x > b.right + gap || y < b.top - gap || y > b.bottom + gap);

        stars.replaceChildren();
        const count = Math.round(innerWidth * innerHeight / 5000);
        for (let i = 0; i < count; i++) {
            const x = Math.random() * innerWidth, y = Math.random() * innerHeight;
            if (!clear(x, y)) continue;
            const star = document.createElement('div');
            star.style.cssText = `position:absolute; width:2px; height:2px; background:#fff; left:${x}px; top:${y}px; opacity:${0.3 + Math.random() * 0.7}`;
            stars.appendChild(star);
        }
    }

    function addButton(label, onClick) {
        const button = document.createElement('button');
        button.className = 'redButton';
        button.textContent = label;
        // These override the square, oversized styling .redButton has in the game menu
        button.style.cssText = `flex:none; width:auto; height:min(100px, 11vh); min-width:0;
            min-height:0; max-width:none; max-height:none; aspect-ratio:auto; margin:0; padding:0 22px;
            font-size:clamp(14px, min(4.5vh, 5vw), 28px); line-height:1; white-space:nowrap; border-radius:12px`;
        button.addEventListener('click', onClick);
        content.appendChild(button);
    }

    // Phones and other tall screens get their own layout
    const isTall = () => innerWidth < innerHeight;

    function layout() {
        const tall = isTall();
        title.style.top = tall ? '12%' : '14vh';
        title.style.fontSize = tall ? 'min(21vw, 14vh)' : '20vh';
        content.style.flexDirection = tall ? 'column' : 'row';
        content.style.width = tall ? '75vw' : 'max-content';
        content.style.paddingBottom = tall ? '6vh' : '10vh';
        content.style.gap = tall ? '4vw' : '14px';
        // On phones, size from the screen width (px values can come out tiny there)
        [...content.children].forEach(button => Object.assign(button.style, {
            height: tall ? '17vw' : 'min(100px, 11vh)',
            fontSize: tall ? '5.5vw' : 'clamp(14px, min(4.5vh, 5vw), 28px)',
            borderRadius: tall ? '3vw' : '12px'
        }));
    }

    // Where the big planet sits: nearly as wide as the screen, with only its top showing
    function bigPlanet() {
        // Tall screens: wider than the screen, filling the bottom third
        if (isTall()) {
            const r = innerWidth * 1.5;
            return { x: innerWidth / 2, y: innerHeight * 2 / 3 + r, r };
        }
        const r = innerWidth / 2 - 6; // 6px gap at each side
        const top = Math.max(innerHeight * 0.65, innerHeight - r * 0.8);
        return { x: innerWidth / 2, y: top + r, r };
    }

    function placePlanet({ x, y, r }) {
        Object.assign(planet.style, {
            left: `${x - r}px`, top: `${y - r}px`, width: `${2 * r}px`, height: `${2 * r}px`
        });
    }
    function resize() {
        layout();
        const big = bigPlanet();
        placePlanet(big);
        content.style.bottom = `${innerHeight - (big.y - big.r)}px`; // buttons sit above it
        placeStars(big);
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
        stars.style.opacity = 0;
        content.style.pointerEvents = 'none';

        if (intro) showDefinition(() => zoomIn(tutorialStep));
        else zoomIn(tutorialStep);
    }

    function zoomIn(tutorialStep) {
        const from = bigPlanet();
        const start = performance.now();

        requestAnimationFrame(function zoom(now) {
            const t = Math.min(Math.max((now - start) / 2000, 0), 1); // 2 seconds
            const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
            const to = gamePlanet();
            const mix = key => from[key] + (to[key] - from[key]) * eased;
            placePlanet({ x: mix('x'), y: mix('y'), r: mix('r') });
            if (t < 1) return requestAnimationFrame(zoom);

            // Cross-fade to the real game, then bring in the menu
            screen.style.opacity = 0;
            menu.style.transition = 'opacity 1s';
            menu.style.opacity = 1;
            menu.style.pointerEvents = '';
            setTimeout(() => {
                screen.remove();
                if (tutorialStep !== null) startTutorial(tutorialStep);
            }, 400);
        });
    }

    if (hasSave) {
        addButton('Continue', () => play(savedTutorialStep())); // resumes a part-finished tutorial
    } else {
        addButton('New game', () => { exitTutorial(); play(null); });
        addButton('Tutorial', () => { material = 0; updateLabels(); play(0, true); });
    }
    addButton('View changelog', () => changelog.style.display = 'flex');

    // if (readSave()) addButton('Download save', downloadSave);
    // if (readSave('_preUpdate')) addButton('Old save', downloadOldSave);
    // addButton('Load save', loadSaveFile);

    screen.append(stars, planet, title, content);
    document.body.appendChild(screen);
    resize();
    document.fonts.ready.then(() => { if (content.style.opacity !== '0') resize(); });
    window.addEventListener('resize', resize);
})();