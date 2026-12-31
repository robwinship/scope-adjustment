// Live target: tap to place a shot, and the dials turn by the same math the app uses

const DEMO_YARDS = 100;
const DEMO_CLICK = 0.25;          // MOA per click
const CLICKS_PER_TURN = 60;       // a common 15 MOA turret
const LIMIT = 3;                  // the target reaches 3 inches from the centre
const SVG = 'http://www.w3.org/2000/svg';

const target = document.getElementById('target');
let shot = { x: 1.5, y: -2 };     // inches from the centre, y down

function add(parent, name, attributes, text) {
    const node = document.createElementNS(SVG, name);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    if (text !== undefined) node.textContent = text;
    parent.appendChild(node);
    return node;
}

for (let i = -LIMIT; i <= LIMIT; i++) {
    add(document.getElementById('grid'), 'path', { d: `M${i} -${LIMIT}V${LIMIT}M-${LIMIT} ${i}H${LIMIT}` });
}

// A turret seen from above, with a fixed mark at the top
function buildDial(id, letter) {
    const svg = document.getElementById(id);
    const turn = add(svg, 'g', { class: 'turn' });
    add(turn, 'circle', { r: 57, fill: '#14171a' });
    add(turn, 'circle', { r: 55.5, fill: 'none', stroke: '#3c4246', 'stroke-width': 3, 'stroke-dasharray': '2 1.87' });
    for (let i = 0; i < CLICKS_PER_TURN; i++) {
        const major = i % 4 === 0;
        add(turn, 'path', {
            d: `M0 -51V${major ? -43 : -47}`, stroke: '#fff', 'stroke-width': major ? 1.4 : 0.7,
            transform: `rotate(${i * 360 / CLICKS_PER_TURN})`
        });
        if (major) {
            add(turn, 'text', {
                y: -33, fill: '#fff', 'font-size': 8, 'font-weight': 700, 'text-anchor': 'middle',
                transform: `rotate(${i * 360 / CLICKS_PER_TURN})`
            }, i / 4);
        }
    }
    add(svg, 'circle', { r: 25, fill: '#23282c' });
    add(svg, 'text', { y: 7, fill: '#fff', 'font-size': 20, 'font-weight': 700, 'text-anchor': 'middle' }, letter);
    add(svg, 'path', { d: 'M-5 -65H5L0 -55Z', fill: '#ff6a13' });
    return turn;
}

const dials = { elevation: buildDial('elevation', 'U'), windage: buildDial('windage', 'R') };

// clicks is positive for up or right, which turns the dial counter-clockwise
function showDial(id, clicks, positive, negative) {
    const count = Math.abs(clicks);
    const direction = count === 0 ? 'No change' : clicks > 0 ? positive : negative;
    dials[id].style.transform = `rotate(${-clicks * 360 / CLICKS_PER_TURN}deg)`;
    document.getElementById(`${id}-clicks`).textContent = `${count} ${count === 1 ? 'click' : 'clicks'}`;
    document.getElementById(`${id}-direction`).textContent = direction;
    return count === 0 ? '' : `${count} ${count === 1 ? 'click' : 'clicks'} ${direction}`;
}

function placeShot(x, y) {
    const clamp = value => Math.max(-LIMIT, Math.min(LIMIT, value));
    shot = { x: clamp(x), y: clamp(y) };
    document.getElementById('shot').setAttribute('transform', `translate(${shot.x} ${shot.y})`);
    const clicks = inches => Math.round(clicksForOffset(inches, DEMO_YARDS, DEMO_CLICK, 'moa'));
    // A low shot (y above 0) needs up; a shot to the right needs left
    const parts = [
        showDial('elevation', clicks(shot.y), 'Up', 'Down'),
        showDial('windage', -clicks(shot.x), 'Right', 'Left')
    ].filter(Boolean);
    document.getElementById('demo-result').textContent = parts.join(' and ') || 'No adjustment needed';
}

target.addEventListener('click', event => {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(target.getScreenCTM().inverse());
    placeShot(point.x, point.y);
});

target.addEventListener('keydown', event => {
    const step = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.25], ArrowDown: [0, 0.25] }[event.key];
    if (!step) return;
    event.preventDefault();
    placeShot(shot.x + step[0], shot.y + step[1]);
});

placeShot(shot.x, shot.y);

// The fixed button appears once the one in the hero has scrolled away
new IntersectionObserver(([entry]) => {
    document.getElementById('bar').classList.toggle('away', entry.isIntersecting);
}).observe(document.getElementById('hero-button'));
