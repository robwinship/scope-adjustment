// Measure the point of impact from a photo of the printed target (target.html)

// Side of the square formed by the centres of the four corner marks, in inches
const MARK_SPACING = 6;
const MAX_PHOTO_SIDE = 2000;
// Shortest side allowed between corner marks, as a share of the photo's longest side
const MIN_MARK_SIDE = 0.05;
// With this many shots or more, one this far (inches) from the rest is flagged
const FLYER_MIN_SHOTS = 4;
const FLYER_DISTANCE = 4;

// Corners are tapped in this order, named as printed on the target
const CORNER_NAMES = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];

// True if the four taps go clockwise around a four-sided shape
function isClockwise(points) {
    return points.every((a, i) => {
        const b = points[(i + 1) % 4];
        const c = points[(i + 2) % 4];
        return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 0;
    });
}

// True if every side of the marked shape is long enough to measure from.
// Stray taps close together would otherwise give a wildly wrong result.
function isLargeEnough(points, photoSide) {
    return points.every((a, i) => {
        const b = points[(i + 1) % 4];
        return Math.hypot(b.x - a.x, b.y - a.y) >= photoSide * MIN_MARK_SIDE;
    });
}

// Index of the shot farthest from the centre of the others, if it is beyond
// FLYER_DISTANCE; otherwise -1. Shots are in inches.
function findFlyer(shots) {
    if (shots.length < FLYER_MIN_SHOTS) return -1;
    let flyer = -1;
    let farthest = FLYER_DISTANCE;
    shots.forEach((shot, i) => {
        const others = shots.filter((_, j) => j !== i);
        const x = others.reduce((sum, p) => sum + p.x, 0) / others.length;
        const y = others.reduce((sum, p) => sum + p.y, 0) / others.length;
        const distance = Math.hypot(shot.x - x, shot.y - y);
        if (distance > farthest) {
            flyer = i;
            farthest = distance;
        }
    });
    return flyer;
}

// Gaussian elimination for a square system; each row ends with its right-hand side
function solveLinear(rows) {
    const n = rows.length;
    for (let col = 0; col < n; col++) {
        let pivot = col;
        for (let r = col + 1; r < n; r++) {
            if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
        }
        [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
        for (let r = 0; r < n; r++) {
            if (r === col) continue;
            const factor = rows[r][col] / rows[col][col];
            for (let k = col; k <= n; k++) rows[r][k] -= factor * rows[col][k];
        }
    }
    return rows.map((row, i) => row[n] / row[i]);
}

// Perspective correction: returns a function that turns a photo pixel into
// inches from the target centre (x to the right, y down)
function makeMapper(corners) {
    const half = MARK_SPACING / 2;
    const targets = [[-half, -half], [half, -half], [half, half], [-half, half]];
    const rows = [];
    corners.forEach(({ x, y }, i) => {
        const [u, v] = targets[i];
        rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
        rows.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    });
    const h = solveLinear(rows);
    return ({ x, y }) => {
        const w = h[6] * x + h[7] * y + 1;
        return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w };
    };
}

function initPhotoScoring() {
    const input = document.getElementById('photo-input');
    const panel = document.getElementById('photo-panel');
    const status = document.getElementById('photo-status');
    const undoButton = document.getElementById('undo-btn');
    const canvas = document.getElementById('photo-canvas');
    const context = canvas.getContext('2d');
    const photo = document.createElement('canvas'); // unmarked copy of the picture

    let corners = [];
    let shots = [];
    let mapper = null;
    let aim = null; // finger position while touching the photo
    let flyer = null; // shot currently flagged as a flyer
    const excludeButton = document.getElementById('exclude-btn');
    const includeButton = document.getElementById('include-btn');

    input.addEventListener('change', () => {
        const file = input.files[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(image.width, image.height));
            photo.width = canvas.width = Math.round(image.width * scale);
            photo.height = canvas.height = Math.round(image.height * scale);
            photo.getContext('2d').drawImage(image, 0, 0, photo.width, photo.height);
            URL.revokeObjectURL(url);
            corners = [];
            shots = [];
            mapper = null;
            panel.hidden = false;
            clearResult();
            describe();
            draw();
            panel.scrollIntoView({ behavior: 'smooth' });
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            panel.hidden = false;
            status.textContent = 'That photo could not be opened. Try another.';
        };
        image.src = url;
        input.value = ''; // lets the same photo be picked again
    });

    // Touch and drag to aim with the magnifier, lift to place the point
    const toPhoto = event => {
        const box = canvas.getBoundingClientRect();
        const clamp = (value, max) => Math.min(Math.max(value, 0), max);
        return {
            x: clamp((event.clientX - box.left) * canvas.width / box.width, canvas.width),
            y: clamp((event.clientY - box.top) * canvas.height / box.height, canvas.height)
        };
    };

    canvas.addEventListener('pointerdown', event => {
        canvas.setPointerCapture(event.pointerId);
        aim = toPhoto(event);
        draw();
    });
    canvas.addEventListener('pointermove', event => {
        if (!aim) return;
        aim = toPhoto(event);
        draw();
    });
    canvas.addEventListener('pointercancel', () => {
        aim = null;
        draw();
    });
    canvas.addEventListener('pointerup', event => {
        if (!aim) return;
        const point = toPhoto(event);
        aim = null;
        addPoint(point);
        draw();
    });

    function addPoint(point) {
        if (mapper) {
            shots.push(point);
            applyShots();
            return;
        }
        corners.push(point);
        if (corners.length === 4) {
            if (!isClockwise(corners)) {
                corners = [];
                status.textContent = 'Corners were out of order. Start again at the top-left mark and go clockwise.';
                return;
            }
            if (!isLargeEnough(corners, Math.max(canvas.width, canvas.height))) {
                corners = [];
                status.textContent = 'Corner marks were too close together. Start again at the top-left mark.';
                return;
            }
            mapper = makeMapper(corners);
        }
        describe();
    }

    undoButton.addEventListener('click', () => {
        if (shots.length) {
            shots.pop();
            applyShots();
        } else {
            corners.pop();
            mapper = null;
            describe();
        }
        draw();
    });

    excludeButton.addEventListener('click', () => {
        if (!flyer) return;
        flyer.excluded = true;
        applyShots();
        draw();
    });

    includeButton.addEventListener('click', () => {
        shots.forEach(shot => { shot.excluded = false; });
        applyShots();
        draw();
    });

    // The Clear button also removes marked shots, but keeps the corners
    document.getElementById('clear-btn').addEventListener('click', () => {
        if (panel.hidden) return;
        shots = [];
        describe();
        draw();
    });

    function showFlyerButtons() {
        excludeButton.hidden = !flyer;
        includeButton.hidden = !shots.some(shot => shot.excluded);
    }

    function describe() {
        if (!shots.length) flyer = null;
        showFlyerButtons();
        undoButton.disabled = !corners.length;
        status.textContent = mapper
            ? 'Now tap each shot hole.'
            : `Tap the ${CORNER_NAMES[corners.length]} corner mark (${corners.length + 1} of 4), as labelled TOP on the target.`;
    }

    function clearResult() {
        document.getElementById('vertical-offset').value = '';
        document.getElementById('horizontal-offset').value = '';
        showResult('--');
    }

    // Average the shots and hand the group centre to the calculator
    function applyShots() {
        undoButton.disabled = false;
        if (!shots.length) {
            clearResult();
            describe();
            return;
        }
        // Never leave nothing to average, for example after several undos
        if (shots.every(shot => shot.excluded)) shots.forEach(shot => { shot.excluded = false; });
        const used = shots.filter(shot => !shot.excluded);
        const measured = used.map(mapper);
        flyer = used[findFlyer(measured)] || null;
        showFlyerButtons();
        const x = measured.reduce((sum, p) => sum + p.x, 0) / measured.length;
        const y = measured.reduce((sum, p) => sum + p.y, 0) / measured.length;
        const vertical = Math.abs(y).toFixed(2);
        const horizontal = Math.abs(x).toFixed(2);
        const high = y < 0 ? 'high' : 'low';
        const left = x < 0 ? 'left' : 'right';

        document.getElementById('offset-units').value = 'in';
        document.getElementById('vertical-offset').value = vertical;
        document.getElementById('vertical-direction').value = high;
        document.getElementById('horizontal-offset').value = horizontal;
        document.getElementById('horizontal-direction').value = left;
        calculateAdjustment();

        const count = `${used.length} ${used.length === 1 ? 'shot' : 'shots'}`;
        const skipped = shots.length - used.length;
        let message = `${count}: ${vertical} in ${high}, ${horizontal} in ${left}.`;
        if (skipped) message += ` ${skipped} flyer excluded.`;
        if (flyer) message += ` Possible flyer (blue) is over ${FLYER_DISTANCE} in from the rest, and is still counted.`;
        status.textContent = message;
    }

    function draw() {
        context.drawImage(photo, 0, 0);
        const box = canvas.getBoundingClientRect();
        const pixel = box.width ? canvas.width / box.width : 1; // photo pixels per screen pixel
        const ring = (point, color) => {
            context.strokeStyle = color;
            context.lineWidth = 2 * pixel;
            context.beginPath();
            context.arc(point.x, point.y, 7 * pixel, 0, 2 * Math.PI);
            context.stroke();
        };
        corners.forEach(point => ring(point, '#ff6a13'));
        shots.forEach(point => ring(point, point.excluded ? '#8e8e93' : point === flyer ? '#0a84ff' : '#ff453a'));
        if (aim) drawMagnifier(pixel);
    }

    // Enlarged view in a top corner, away from the finger
    function drawMagnifier(pixel) {
        const size = 130 * pixel;
        const source = size / 3;
        const left = aim.x < canvas.width / 2 ? canvas.width - size : 0;
        context.fillStyle = '#000';
        context.fillRect(left, 0, size, size);
        context.drawImage(photo, aim.x - source / 2, aim.y - source / 2, source, source, left, 0, size, size);
        context.strokeStyle = '#34c759';
        context.lineWidth = pixel;
        context.strokeRect(left, 0, size, size);
        context.beginPath();
        context.moveTo(left + size / 2, 0);
        context.lineTo(left + size / 2, size);
        context.moveTo(left, size / 2);
        context.lineTo(left + size, size / 2);
        context.stroke();
    }
}

if (typeof document !== 'undefined') initPhotoScoring();
if (typeof module !== 'undefined') module.exports = { isClockwise, isLargeEnough, makeMapper, findFlyer };
