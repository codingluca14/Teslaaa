const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'fruit-knight.js'), 'utf8'), sandbox);
const FruitKnight = sandbox.window.FruitKnight;

function fruit(x, y, bomb = false) {
    return { x, y, vx: 0, vy: 0, radius: 20, bomb, fruit: { color: '#f00', flesh: '#faa' } };
}

test('a swipe cuts crossed fruits once and gives combo points', () => {
    const game = new FruitKnight();
    game.objects = [fruit(100, 100), fruit(150, 100), fruit(200, 100), fruit(300, 180)];
    game.beginSwipe();
    game.slice(50, 100, 175, 100);
    game.slice(175, 100, 220, 100);
    assert.equal(game.score, 4);
    assert.equal(game.combo, 3);
    assert.equal(game.objects.length, 1);
    assert.equal(game.fragments.length, 6);
    game.slice(50, 100, 220, 100);
    assert.equal(game.score, 4);
    game.beginSwipe();
    assert.equal(game.combo, 0);
});

test('bombs cost a life and finish the game at zero lives', () => {
    const game = new FruitKnight();
    game.objects = [fruit(100, 100, true)];
    game.slice(50, 100, 150, 100);
    assert.equal(game.lives, 2);
    assert.equal(game.score, 0);
    assert.equal(game.splashes.length, 0);
    game.lives = 1;
    game.objects = [fruit(100, 100, true), fruit(140, 100)];
    game.slice(50, 100, 160, 100);
    assert.equal(game.finished, true);
    assert.equal(game.lives, 0);
    assert.equal(game.score, 0);
    game.slice(50, 100, 160, 100);
    assert.equal(game.score, 0);
});

test('cut fruit creates colored droplets and a stain that fades away', () => {
    const game = new FruitKnight();
    game.spawnTimer = 100;
    const melon = fruit(100, 100);
    melon.fruit.juice = '#e74e4a';
    game.objects = [melon];
    game.slice(50, 100, 150, 100);
    assert.equal(game.splashes.length, 1);
    const splash = game.splashes[0];
    assert.equal(splash.color, '#e74e4a');
    assert.equal(splash.x, 100);
    assert.equal(splash.y, 100);
    assert.ok(splash.droplets.length > 0);
    game.update(.2);
    assert.ok(splash.droplets.some(drop => drop.x !== 0 || drop.y !== 0));
    assert.ok(splash.life < 4);
    game.update(4);
    assert.equal(game.splashes.length, 0);
});

test('juice stains stay bounded during long games', () => {
    const game = new FruitKnight();
    for (let i = 0; i < 30; i += 1) {
        game.objects = [fruit(100, 100)];
        game.slice(50, 100, 150, 100);
    }
    assert.equal(game.splashes.length, 18);
});

test('only missed fruits cost lives and removed objects are not counted twice', () => {
    const game = new FruitKnight();
    game.spawnTimer = 100;
    game.objects = [fruit(100, 510), fruit(200, 510, true)];
    game.objects.forEach(object => { object.vy = 10; });
    game.update(.1);
    assert.equal(game.lives, 2);
    assert.equal(game.objects.length, 0);
    game.update(.1);
    assert.equal(game.lives, 2);
});

test('waves launch fruit upwards and effects expire', () => {
    const game = new FruitKnight();
    game.update(.3);
    assert.ok(game.objects.length >= 1);
    assert.ok(game.objects.some(object => !object.bomb));
    assert.ok(game.objects.every(object => object.vy < 0));
    game.trail.push({ x1: 0, y1: 0, x2: 1, y2: 1, life: .1 });
    game.update(.2);
    assert.equal(game.trail.length, 0);
});

test('launched fruits rise and then fall back down', () => {
    const game = new FruitKnight();
    game.spawnTimer = 100;
    const object = fruit(300, 300);
    object.vy = -200;
    game.objects = [object];
    game.update(.1);
    assert.ok(object.y < 300);
    game.update(.4);
    const highest = object.y;
    game.update(.2);
    assert.ok(object.y > highest);
});

test('all fruit varieties and their sliced halves render with valid coordinates', () => {
    const game = new FruitKnight();
    const check = (...args) => {
        for (const value of args) {
            if (typeof value === 'number') assert.ok(Number.isFinite(value));
        }
    };
    const context = {
        save: check, restore: check, translate: check, scale: check, rotate: check,
        beginPath: check, closePath: check, moveTo: check, lineTo: check,
        bezierCurveTo: check, quadraticCurveTo: check, arc: check, ellipse: check,
        fill: check, stroke: check, clip: check, fillRect: check,
        createRadialGradient: () => ({ addColorStop: check })
    };
    for (const type of ['apple', 'orange', 'watermelon', 'pineapple', 'banana']) {
        const variety = { type, color: '#b04', light: '#fd9', flesh: '#fea' };
        game.drawFruit(context, { x: 100, y: 120, radius: 30, fruit: variety });
        for (const side of [-1, 1]) {
            game.drawFragment(context, { x: 100, y: 120, radius: 30, fruit: variety, side, life: .8 });
        }
    }
});
