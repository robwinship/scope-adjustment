// Register the service worker for PWA offline capabilities
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .catch(err => console.error('Service worker registration failed', err));
    });
}

document.getElementById('calculate-btn').addEventListener('click', calculateAdjustment);
document.getElementById('clear-btn').addEventListener('click', clearPointOfImpact);

// Once a result is showing, keep it in step with the inputs so it is never stale
document.querySelector('.container').addEventListener('input', () => {
    if (!['', '--'].includes(document.getElementById('result-text').textContent)) calculateAdjustment();
});

// The result also appears beside the photo, which can push the main one off screen
function showResult(text) {
    document.getElementById('result-text').textContent = text;
    document.getElementById('photo-result').textContent = text === '--' ? '' : text;
}

// Reset only the point of impact for the next shot. Distance, click value and units stay.
function clearPointOfImpact() {
    document.getElementById('vertical-offset').value = '';
    document.getElementById('horizontal-offset').value = '';
    document.getElementById('vertical-direction').value = 'high';
    document.getElementById('horizontal-direction').value = 'left';
    showResult('--');
}

// Hide the install steps when already running from the Home Screen
if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
    document.getElementById('install-help').hidden = true;
}

// The website is not saved for offline use, so say so instead of opening an error page
document.querySelectorAll('.website-link').forEach(link => link.addEventListener('click', event => {
    if (!navigator.onLine) event.preventDefault();
    document.getElementById('visit-status').textContent = navigator.onLine ? '' : 'You are offline. Connect to visit the website.';
}));

function calculateAdjustment() {
    // --- 1. GET AND CONVERT ALL INPUTS ---

    // Constants
    const INCHES_PER_CM = 0.393701;
    const YARDS_PER_METER = 1.09361;
    const FEET_PER_YARD = 3;

    // Get distances and normalize to yards
    let targetDistance = parseFloat(document.getElementById('target-distance').value) || 0;
    const distanceUnits = document.getElementById('distance-units').value;
    if (distanceUnits === 'meters') {
        targetDistance *= YARDS_PER_METER;
    } else if (distanceUnits === 'feet') {
        targetDistance /= FEET_PER_YARD;
    }

    // Get offsets and normalize to inches
    let verticalOffset = parseFloat(document.getElementById('vertical-offset').value) || 0;
    let horizontalOffset = parseFloat(document.getElementById('horizontal-offset').value) || 0;
    if (document.getElementById('offset-units').value === 'cm') {
        verticalOffset *= INCHES_PER_CM;
        horizontalOffset *= INCHES_PER_CM;
    }

    // Get scope click value
    const clickValueParts = document.getElementById('click-value').value.split('_');
    const clickUnitValue = parseFloat(clickValueParts[0]);
    const clickUnitType = clickValueParts[1]; // 'moa' or 'mil'

    // --- 2. PERFORM CALCULATIONS ---

    // Under 1 yard the click count becomes meaningless
    if (targetDistance < 1) {
        showResult("Enter a valid target distance.");
        return;
    }

    const verticalClicks = clicksForOffset(verticalOffset, targetDistance, clickUnitValue, clickUnitType);
    const horizontalClicks = clicksForOffset(horizontalOffset, targetDistance, clickUnitValue, clickUnitType);

    // --- 3. FORMAT AND DISPLAY THE OUTPUT ---

    // If your shot is high, you adjust DOWN. If it's left, you adjust RIGHT.
    // A negative offset means the opposite side, so it flips the direction.
    const isHigh = (document.getElementById('vertical-direction').value === 'high') === (verticalClicks >= 0);
    const isLeft = (document.getElementById('horizontal-direction').value === 'left') === (horizontalClicks >= 0);

    // Round first, so an offset under half a click is not shown as "0 clicks"
    const formatClicks = (clicks, direction) => {
        const count = Math.round(Math.abs(clicks));
        return count ? `${count} ${count === 1 ? 'click' : 'clicks'} ${direction}` : '';
    };

    // Join the results with ' and ' only if both exist
    let resultText = [
        formatClicks(verticalClicks, isHigh ? 'DOWN' : 'UP'),
        formatClicks(horizontalClicks, isLeft ? 'RIGHT' : 'LEFT')
    ].filter(Boolean).join(' and ');

    if (!resultText) {
        const hasOffset = ['vertical-offset', 'horizontal-offset']
            .some(id => document.getElementById(id).value !== '');
        resultText = hasOffset ? "No adjustment needed." : "Enter offset values to calculate.";
    }

    showResult(resultText);
}