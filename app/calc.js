// Click math shared by the app and the landing page

const INCHES_PER_100_YARDS = { moa: 1.047, mil: 3.6 };

// Clicks needed to move the point of impact by offsetInches at distanceYards.
// Not rounded, and keeps the sign of the offset. unit is 'moa' or 'mil'.
function clicksForOffset(offsetInches, distanceYards, clickValue, unit) {
    const unitSizeAtTarget = (distanceYards / 100) * INCHES_PER_100_YARDS[unit];
    return offsetInches / unitSizeAtTarget / clickValue;
}

if (typeof module !== 'undefined') module.exports = { clicksForOffset };
