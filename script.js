// Data storage
let data = JSON.parse(localStorage.getItem('ramadanData')) || {
    fasting: [],
    tarawih: [],
    quranJuz: [],
    sadaqah: [],
    deeds: {},
    journal: [],
    today: {}
};

const RAMADAN_DAYS = 30;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    updateCountdown();
    generateJuzGrid();
    loadTodayData();
    setupForms();
    renderAll();
});

// Countdown
function updateCountdown() {
    const countdown = document.getElementById('countdown');
    // For demo, assume we're in Ramadan
    const today = new Date();
    const dayOfRamadan = Math.min(Math.floor((today.getTime() - new Date(today.getFullYear(), today.getMonth(), 1).getTime()) / (1000 * 60 * 60 * 24)) + 1, 30);

    countdown.innerHTML = `<p>🌙 Day <span>${dayOfRamadan}</span> of Ramadan</p>`;
}

// Generate Juz Grid
function generateJuzGrid() {
    const grid = document.getElementById('juzGrid');
    grid.innerHTML = '';

    for (let i = 1; i <= 30; i++) {
        const div = document.createElement('div');
        div.className = 'juz-item' + (data.quranJuz.includes(i) ? ' completed' : '');
        div.textContent = i;
        div.onclick = () => toggleJuz(i);
        grid.appendChild(div);
    }
}

function toggleJuz(juz) {
    if (data.quranJuz.includes(juz)) {
        data.quranJuz = data.quranJuz.filter(j => j !== juz);
    } else {
        data.quranJuz.push(juz);
    }
    saveData();
    generateJuzGrid();
    updateStats();
}

// Today's tracker
function loadTodayData() {
    const today = getToday();
    if (data.today.date !== today) {
        data.today = { date: today, fasting: false, tarawih: false, fajr: false, quran: false };
    }

    document.getElementById('todayFast').checked = data.today.fasting;
    document.getElementById('todayTarawih').checked = data.today.tarawih;
    document.getElementById('todayFajr').checked = data.today.fajr;
    document.getElementById('todayQuran').checked = data.today.quran;

    // Load deeds
    const todayDeeds = data.deeds[today] || [];
    for (let i = 1; i <= 8; i++) {
        document.getElementById('deed' + i).checked = todayDeeds.includes(i);
    }
}

function updateToday() {
    const today = getToday();
    data.today = {
        date: today,
        fasting: document.getElementById('todayFast').checked,
        tarawih: document.getElementById('todayTarawih').checked,
        fajr: document.getElementById('todayFajr').checked,
        quran: document.getElementById('todayQuran').checked
    };

    // Update cumulative data
    if (data.today.fasting && !data.fasting.includes(today)) {
        data.fasting.push(today);
    } else if (!data.today.fasting) {
        data.fasting = data.fasting.filter(d => d !== today);
    }

    if (data.today.tarawih && !data.tarawih.includes(today)) {
        data.tarawih.push(today);
    } else if (!data.today.tarawih) {
        data.tarawih = data.tarawih.filter(d => d !== today);
    }

    saveData();
    updateStats();
}

// Save deed
function saveDeed(deedNum) {
    const today = getToday();
    if (!data.deeds[today]) data.deeds[today] = [];

    const checked = document.getElementById('deed' + deedNum).checked;
    if (checked && !data.deeds[today].includes(deedNum)) {
        data.deeds[today].push(deedNum);
    } else if (!checked) {
        data.deeds[today] = data.deeds[today].filter(d => d !== deedNum);
    }

    saveData();
}

// Setup forms
function setupForms() {
    // Sadaqah form
    document.getElementById('sadaqahForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('sadaqahAmount').value);
        const note = document.getElementById('sadaqahNote').value;

        if (!amount) return;

        data.sadaqah.unshift({
            id: Date.now(),
            amount,
            note: note || 'Sadaqah',
            date: getToday()
        });

        saveData();
        document.getElementById('sadaqahForm').reset();
        renderSadaqah();
        updateStats();
    });

    // Journal form
    document.getElementById('journalForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const entry = document.getElementById('journalEntry').value;

        if (!entry.trim()) return;

        data.journal.unshift({
            id: Date.now(),
            content: entry,
            date: getToday()
        });

        saveData();
        document.getElementById('journalEntry').value = '';
        renderJournal();
    });
}

// Render functions
function updateStats() {
    const fastingDays = data.fasting.length;
    const tarawihNights = data.tarawih.length;
    const quranJuz = data.quranJuz.length;
    const sadaqahTotal = data.sadaqah.reduce((sum, s) => sum + s.amount, 0);

    document.getElementById('fastingDays').textContent = fastingDays;
    document.getElementById('tarawihNights').textContent = tarawihNights;
    document.getElementById('quranJuz').textContent = quranJuz;
    document.getElementById('sadaqahTotal').textContent = sadaqahTotal.toFixed(2);

    document.getElementById('fastingProgress').style.width = (fastingDays / RAMADAN_DAYS * 100) + '%';
    document.getElementById('tarawihProgress').style.width = (tarawihNights / RAMADAN_DAYS * 100) + '%';
    document.getElementById('quranProgress').style.width = (quranJuz / 30 * 100) + '%';

    document.getElementById('juzCompleted').textContent = `${quranJuz}/30`;

    // Calculate if on track
    const today = new Date();
    const dayOfMonth = today.getDate();
    const onTrack = quranJuz >= dayOfMonth ? '✅ Yes!' : '⚠️ Behind';
    document.getElementById('onTrack').textContent = onTrack;
}

function renderSadaqah() {
    const container = document.getElementById('sadaqahHistory');

    if (data.sadaqah.length === 0) {
        container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 16px;">No sadaqah logged yet</p>';
        return;
    }

    container.innerHTML = data.sadaqah.slice(0, 5).map(s => `
        <div class="sadaqah-item">
            <div>
                <strong>${s.note}</strong>
                <small style="color: var(--text-muted); display: block;">${formatDate(s.date)}</small>
            </div>
            <span>$${s.amount.toFixed(2)}</span>
        </div>
    `).join('');
}

function renderJournal() {
    const container = document.getElementById('journalHistory');

    if (data.journal.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = data.journal.slice(0, 5).map(j => `
        <div class="journal-entry-item">
            <div class="date">${formatDate(j.date)}</div>
            <div class="content">${j.content}</div>
        </div>
    `).join('');
}

function renderAll() {
    updateStats();
    renderSadaqah();
    renderJournal();
}

// Helpers
function saveData() {
    localStorage.setItem('ramadanData', JSON.stringify(data));
}

function getToday() {
    return new Date().toISOString().split('T')[0];
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
