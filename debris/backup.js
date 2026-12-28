// Save backups. Load this BEFORE every other game script.
// It runs before anything can load, convert or overwrite a save.
(function () {
    try {
        // A save file the player chose to restore on the previous page
        const restore = localStorage.getItem('debrisRestore');
        if (restore) {
            localStorage.setItem('debrisSave', restore);
            localStorage.removeItem('debrisRestore');
        }

        // One time only: keep an untouched copy of the save from before the update
        if (!localStorage.getItem('debrisBackupDone')) {
            ['debrisSave', 'space_game_save'].forEach(key => {
                const save = localStorage.getItem(key);
                if (save) localStorage.setItem(key + '_preUpdate', save);
            });
            localStorage.setItem('debrisBackupDone', 'yes');
        }
    } catch (error) {
        console.error('Could not back up the save.', error);
    }
})();

// The save as readable text, or null if there isn't one
function readSave(suffix = '') {
    const save = localStorage.getItem('debrisSave' + suffix);
    if (save) return LZString.decompressFromUTF16(save);
    return localStorage.getItem('space_game_save' + suffix);
}

function downloadFile(text, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function downloadSave() {
    const save = readSave();
    if (!save) return alert('There is no save to back up yet.');
    downloadFile(save, `debris-save-${new Date().toISOString().slice(0, 10)}.json`);
}

// The copy taken before the update, for players who report problems
function downloadOldSave() {
    const save = readSave('_preUpdate');
    if (!save) return alert('There is no save from before the update.');
    downloadFile(save, 'debris-save-before-update.json');
}

// Lets the player pick a downloaded file and restores it
function loadSaveFile() {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.onchange = async () => {
        try {
            const text = await picker.files[0].text();
            if (!Array.isArray(JSON.parse(text).planets)) throw new Error('Not a DEBRIS save');
            if (!confirm('Replace your current save with this file?')) return;
            // Applied on the next load, so an autosave can't overwrite it first
            localStorage.setItem('debrisRestore', LZString.compressToUTF16(text));
            localStorage.removeItem('debrisNotStarted'); // so the title screen says Continue
            localStorage.removeItem('debrisTutorialRunning');
            location.reload();
        } catch (error) {
            alert('That file could not be loaded as a DEBRIS save.');
        }
    };
    picker.click();
}
