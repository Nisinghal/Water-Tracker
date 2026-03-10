document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const dateDisplay = document.getElementById('date-display');
    const countDisplay = document.getElementById('current-glasses');
    const motMessage = document.getElementById('motivational-message');
    const addBtn = document.getElementById('add-water-btn');
    const resetBtn = document.getElementById('reset-btn');
    const cups = document.querySelectorAll('.cup-wrapper');

    // Constants
    const DAILY_GOAL = 8;
    const STORAGE_KEY = 'waterTrackerData';

    // State
    let state = {
        cupStates: Array(DAILY_GOAL).fill(false), // Track each cup individually
        lastDate: new Date().toDateString()
    };

    // Initialize
    init();

    function init() {
        displayDate();
        loadState();
        checkDailyReset();
        updateUI(false);

        // Event Listeners
        addBtn.addEventListener('click', () => handleAddWater());
        resetBtn.addEventListener('click', handleReset);

        // Add click listeners to individual cups
        cups.forEach((cup, index) => {
            cup.addEventListener('click', () => handleCupClick(index));
        });
    }

    function playSlurpSound() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;

            const ctx = new AudioContext();

            // Oscillator for the "bloop" or liquid rising sound
            const osc = ctx.createOscillator();
            const gainNode = ctx.createGain();

            osc.type = 'sine';

            // Frequency sweep up mimics a bloop/slurp
            osc.frequency.setValueAtTime(300, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.1);
            osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.25);

            // Volume envelope
            gainNode.gain.setValueAtTime(0, ctx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
            gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);

            osc.connect(gainNode);
            gainNode.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.25);
        } catch (e) {
            console.log("Audio not supported or restricted", e);
        }
    }

    function displayDate() {
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        dateDisplay.textContent = new Date().toLocaleDateString('en-US', options).toLowerCase();
    }

    function loadState() {
        const savedData = localStorage.getItem(STORAGE_KEY);
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);
                // Migrate old state structure if necessary
                if (typeof parsed.count === 'number' && !parsed.cupStates) {
                    state.cupStates = Array(DAILY_GOAL).fill(false).map((_, i) => i < parsed.count);
                    state.lastDate = parsed.lastDate;
                } else if (parsed.cupStates) {
                    state = parsed;
                }
            } catch (e) {
                console.error("Error parsing local storage", e);
            }
        }
    }

    function saveState() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function checkDailyReset() {
        const currentDate = new Date().toDateString();
        if (state.lastDate !== currentDate) {
            // It's a new day, reset the cups
            state.cupStates = Array(DAILY_GOAL).fill(false);
            state.lastDate = currentDate;
            saveState();
        }
    }

    function handleAddWater() {
        // Find the first empty cup and fill it
        const firstEmptyIndex = state.cupStates.indexOf(false);
        if (firstEmptyIndex !== -1) {
            state.cupStates[firstEmptyIndex] = true;
            state.lastDate = new Date().toDateString();
            saveState();
            playSlurpSound();
            updateUI(true);
            triggerNumberPop();
        }
    }

    function handleCupClick(index) {
        // Toggle the specific cup
        const isFiling = !state.cupStates[index];
        state.cupStates[index] = isFiling;
        state.lastDate = new Date().toDateString();
        saveState();

        if (isFiling) {
            playSlurpSound();
            triggerNumberPop();
        }

        updateUI(true);
    }

    function handleReset() {
        const currentCount = state.cupStates.filter(Boolean).length;
        if (currentCount > 0 && confirm("Are you sure you want to empty all your cups?")) {
            state.cupStates = Array(DAILY_GOAL).fill(false);
            saveState();
            updateUI(false);
        }
    }

    function updateUI(animate) {
        // Calculate current count
        const count = state.cupStates.filter(Boolean).length;

        // Update count text
        countDisplay.textContent = count;

        // Update individual cups visual state
        cups.forEach((cup, index) => {
            if (state.cupStates[index]) {
                if (!cup.classList.contains('is-filled')) {
                    cup.classList.add('is-filled');
                    if (animate) cup.style.animationDelay = `0s`; // Instant animation on direct click
                }
            } else {
                cup.classList.remove('is-filled');
                cup.style.animationDelay = '0s';
            }
        });

        // Update messages and styles based on progress
        if (count === 0) {
            motMessage.textContent = "Tap a cup to drink!";
            addBtn.disabled = false;
            countDisplay.style.color = "var(--clr-blue-accent)";
        } else if (count > 0 && count < DAILY_GOAL / 2) {
            motMessage.textContent = "Great start! Keep sipping.";
            addBtn.disabled = false;
            countDisplay.style.color = "var(--clr-blue-accent)";
        } else if (count >= DAILY_GOAL / 2 && count < DAILY_GOAL) {
            motMessage.textContent = "Over halfway there!";
            addBtn.disabled = false;
            countDisplay.style.color = "var(--clr-blue-accent)";
        } else if (count === DAILY_GOAL) {
            motMessage.textContent = "Yay! All cups filled!";
            addBtn.disabled = true;
            countDisplay.style.color = "#4CAF50"; // Green success color
        }
    }

    function triggerNumberPop() {
        countDisplay.style.transform = 'scale(1.5)';
        setTimeout(() => {
            countDisplay.style.transform = 'scale(1)';
        }, 150);
        countDisplay.style.transition = 'transform 0.15s ease-out';
    }
});
