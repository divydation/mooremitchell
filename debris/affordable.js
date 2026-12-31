// Fades out any buy button the player can't afford yet. Load this after loop.js.
(function () {
    // The price checks here match the ones the game uses when buying
    const canBuy = {
        drillRate: () => crystal >= drillRateUpgradeCost,
        materialValue: () => crystal >= materialValueUpgradeCost,
        collectionRadiusUpgrade: () => crystal >= collectionRadiusUpgradeCost,
        boostSpeedUpgrade: () => crystal >= boostSpeedUpgradeCost,
        unlockButton: () => energy >= 100 // a probe, see deployProbe()
    };
    // Every device in DEVICES, including any you add later
    Object.entries(DEVICES).forEach(([id, device]) => {
        canBuy[id] = () => material >= currentPlanet[device.cost];
    });
    // Every upgrade in your upgrades object
    Object.keys(upgrades).forEach(id => {
        canBuy[id] = () => crystal >= upgrades[id].cost;
    });

    setInterval(() => {
        Object.entries(canBuy).forEach(([id, check]) => {
            const button = document.getElementById(id);
            if (button) button.style.opacity = check() && !button.dataset.waiting ? '' : '0.4';
        });
    }, 100);
})();
