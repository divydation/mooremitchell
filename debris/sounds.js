// Button sounds, made in code so there are no audio files to load.
// Load this after setup.js.
(function () {
    if (!Howler.ctx) return; // no Web Audio support
    const audio = Howler.ctx;
    Howler.autoSuspend = false;
    let charge = null; // the hold sound that is currently playing

    // One tone sliding from one pitch to another
    function tone(type, from, to, seconds, volume, delay = 0) {
        const start = audio.currentTime + delay;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, start);
        oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
        oscillator.connect(gain).connect(Howler.masterGain); // obeys Howler's mute
        oscillator.start(start);
        oscillator.stop(start + seconds);
    }

    const clickSound = () => tone('triangle', 700, 420, 0.07, 0.2);

    // Two short, low notes stepping down: "nope"
    function deniedSound() {
        tone('square', 392, 370, 0.09, 0.12);
        tone('square', 294, 262, 0.16, 0.12, 0.11);
    }

    function cantAfford(id) {
        if (upgrades[id]) return crystal < upgrades[id].cost;
        if (DEVICES[id]) return material < currentPlanet[DEVICES[id].cost];
        const crystalPrices = {
            drillRate: () => drillRateUpgradeCost,
            materialValue: () => materialValueUpgradeCost,
            collectionRadiusUpgrade: () => collectionRadiusUpgradeCost,
            boostSpeedUpgrade: () => boostSpeedUpgradeCost
        };
        if (crystalPrices[id]) return crystal < crystalPrices[id]();
        return id === 'unlockButton' && energy < 100; // probe
    }

    function startCharge() {
        stopCharge();
        const seconds = HOLD_DURATION / 1000;
        const now = audio.currentTime;
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(110, now);
        oscillator.frequency.exponentialRampToValueAtTime(440, now + seconds);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.15, now + seconds);
        oscillator.connect(gain).connect(Howler.masterGain);
        oscillator.start(now);

        charge = { oscillator, gain };
        charge.timer = setTimeout(() => { // held long enough
            stopCharge(0.03);
            tone('sine', 180, 70, 0.18, 0.25);
            [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => {
                const delay = i * 0.035;
                tone('sine', note, note, 0.6, 0.09, delay);
                tone('sine', note * 2, note * 2, 0.25, 0.02, delay);
            });
        }, HOLD_DURATION);
    }

    // Fades the charge out. Used when the player lets go early.
    function stopCharge(fade = 0.18) {
        if (!charge) return;
        const { oscillator, gain, timer } = charge;
        charge = null;
        clearTimeout(timer);
        const now = audio.currentTime;
        const level = gain.gain.value;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(level, now);
        gain.gain.linearRampToValueAtTime(0, now + fade);
        oscillator.stop(now + fade);
    }

    // Replaces the game's rise and drop sound (same function name, so no other edits)
    let lastPulse = 0;
    window.playRiserSweep = function (radius) {
        const now = performance.now();
        if (now - lastPulse < 110) return;
        lastPulse = now;

        const pitch = 160 + Math.max(0, radius - 100) * 0.8; // higher orbit, higher note
        const bend = dropButtonHeld ? 0.75 : 1.35; // each pulse slides down or up
        tone('sine', pitch, pitch * bend, 0.16, 0.08);
        tone('triangle', pitch / 2, pitch * bend / 2, 0.16, 0.03); // a little body
    };

    // Boost: a steady rush of filtered noise, like a thruster
    const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    noise.getChannelData(0).forEach((_, i, data) => data[i] = Math.random() * 2 - 1);
    const thruster = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const thrust = audio.createGain();
    thruster.buffer = noise;
    thruster.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 500; // higher sounds hissier, lower sounds rumblier
    thrust.gain.value = 0;
    thruster.connect(filter).connect(thrust).connect(Howler.masterGain);
    thruster.start();

    // Follows the boost itself, so the B key works too
    let boosting = false;
    setInterval(() => {
        if (boostButtonHeld === boosting) return;
        boosting = boostButtonHeld;
        thrust.gain.setTargetAtTime(boosting ? 0.25 : 0, audio.currentTime, 0.08); // smooth fade
    }, 50);

    // Listening on the whole page also covers buttons created later
    document.addEventListener('pointerdown', event => {
        const button = event.target.closest?.('button');
        if (!button) return;
        audio.resume();
        if (['riseButton', 'dropButton', 'boostButton'].includes(button.id)) return;
        if (cantAfford(button.id)) return deniedSound();
        if (!button.classList.contains('holdButton')) return clickSound();
        startCharge();
        button.addEventListener('pointerleave', () => stopCharge(), { once: true });
    }, true);

    ['pointerup', 'pointercancel'].forEach(type =>
        document.addEventListener(type, () => { audio.resume(); stopCharge(); }, true));
    window.addEventListener('blur', () => stopCharge());
})();