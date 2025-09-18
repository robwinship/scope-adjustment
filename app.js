// Register the service worker for PWA offline capabilities
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then(reg => console.log('Service worker registered successfully', reg))
            .catch(err => console.log('Service worker registration failed', err));
    });
}

document.getElementById('calculate-btn').addEventListener('click', calculateAdjustment);

function calculateAdjustment() {
    // --- 1. GET AND CONVERT ALL INPUTS ---

    // Constants
    const INCHES_PER_CM = 0.393701;
    const YARDS_PER_METER = 1.09361;
    const MOA_INCHES_AT_100_YARDS = 1.047;
    const MIL_INCHES_AT_100_YARDS = 3.6;

    // Get distances and normalize to yards
    let targetDistance = parseFloat(document.getElementById('target-distance').value) || 0;
    if (document.getElementById('distance-units').value === 'meters') {
        targetDistance *= YARDS_PER_METER;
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

    let verticalClicks = 0;
    let horizontalClicks = 0;

    if (targetDistance === 0) {
        document.getElementById('result-text').textContent = "Enter a valid target distance.";
        return;
    }

    if (clickUnitType === 'moa') {
        const moaSizeAtTarget = (targetDistance / 100) * MOA_INCHES_AT_100_YARDS;
        verticalClicks = verticalOffset / moaSizeAtTarget / clickUnitValue;
        horizontalClicks = horizontalOffset / moaSizeAtTarget / clickUnitValue;
    } else if (clickUnitType === 'mil') {
        const milSizeAtTarget = (targetDistance / 100) * MIL_INCHES_AT_100_YARDS;
        verticalClicks = verticalOffset / milSizeAtTarget / clickUnitValue;
        horizontalClicks = horizontalOffset / milSizeAtTarget / clickUnitValue;
    }

    // --- 3. FORMAT AND DISPLAY THE OUTPUT ---

    // If your shot is high, you adjust DOWN. If it's left, you adjust RIGHT.
    const verticalDirection = document.getElementById('vertical-direction').value === 'high' ? 'DOWN' : 'UP';
    const horizontalDirection = document.getElementById('horizontal-direction').value === 'left' ? 'RIGHT' : 'LEFT';

    const verticalResult = verticalClicks > 0 ? `${Math.round(verticalClicks)} clicks ${verticalDirection}` : '';
    const horizontalResult = horizontalClicks > 0 ? `${Math.round(horizontalClicks)} clicks ${horizontalDirection}` : '';

    // Join the results with ' and ' only if both exist
    let resultText = [verticalResult, horizontalResult].filter(Boolean).join(' and ');

    if (!resultText) {
        resultText = "Enter offset values to calculate.";
    }

    document.getElementById('result-text').textContent = resultText;
}