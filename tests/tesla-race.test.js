const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tesla-race.js'), 'utf8'), sandbox);
const TeslaRace = sandbox.window.TeslaRace;

test('accelerates, steers and brakes without moving backward', () => {
    const race = new TeslaRace('cybertruck');
    assert.ok(race.opponents.every(car => car.vehicle === 'tesla'));
    assert.ok(race.opponents.every(car => car.speed >= 34));
    race.update(1, true, false, 1);
    assert.ok(race.distance > 0);
    assert.ok(race.lane > 0);
    const speed = race.speed;
    race.update(1, false, true, 0);
    assert.ok(race.speed < speed);
    assert.equal(race.speed, 0);
});

test('boosts only when crossing a pickup in its lane', () => {
    const missed = new TeslaRace('tesla');
    missed.distance = 69;
    missed.speed = 36;
    missed.lane = .5;
    missed.update(.1, true, false, 0);
    assert.equal(missed.boost, 0);

    const collected = new TeslaRace('tesla');
    collected.distance = 69;
    collected.speed = 36;
    collected.lane = -.58;
    collected.update(.1, true, false, 0);
    assert.equal(collected.boost, 2.5);
    assert.ok(collected.speed >= 40);
    assert.ok(collected.collected.has(0));
});

test('a collision slows the player and has a cooldown', () => {
    const race = new TeslaRace('tesla');
    race.speed = 30;
    race.opponents[2].distance = 1;
    race.update(.05, true, false, 0);
    assert.ok(race.speed < 20);
    assert.ok(race.collisionCooldown > 0);
    const speed = race.speed;
    race.update(.05, true, false, 0);
    assert.ok(race.speed > speed);
});

test('collects a shell in its lane and throws only when available', () => {
    const race = new TeslaRace('tesla');
    assert.equal(race.throwShell(), false);
    race.distance = 44;
    race.speed = 32;
    race.lane = 0;
    race.update(.1, true, false, 0);
    assert.equal(race.hasShell, true);
    assert.equal(race.throwShell(), true);
    assert.equal(race.hasShell, false);
    assert.equal(race.throwShell(), false);
    assert.equal(race.shells.length, 1);

    const missed = new TeslaRace('tesla');
    missed.distance = 44;
    missed.speed = 32;
    missed.lane = .6;
    missed.update(.1, true, false, 0);
    assert.equal(missed.hasShell, false);

    const full = new TeslaRace('tesla');
    full.hasShell = true;
    full.distance = 44;
    full.speed = 32;
    full.update(.1, true, false, 0);
    assert.equal(full.hasShell, true);
    assert.equal(full.collectedShells.size, 0);
});

test('shells hit only an opponent in their path and slow it temporarily', () => {
    const race = new TeslaRace('tesla');
    race.opponents[0].distance = 20;
    race.opponents[0].lane = 0;
    race.opponents[0].phase = -20 * .018;
    race.opponents[1].distance = 20;
    race.opponents[1].lane = .9;
    race.opponents[1].phase = 0;
    race.opponents[2].distance = 120;
    race.hasShell = true;
    race.throwShell();
    race.update(.5, false, false, 0);
    assert.equal(race.shells.length, 0);
    assert.equal(race.opponents[0].stunned, 3);
    assert.equal(race.opponents[1].stunned, 0);
    const distance = race.opponents[0].distance;
    race.update(1, false, false, 0);
    assert.equal(race.opponents[0].distance, distance + 8);
    race.update(3, false, false, 0);
    assert.equal(race.opponents[0].stunned, 0);
    assert.ok(race.opponents[0].distance > distance + 24);
});

test('missed shells expire and cannot be thrown after finishing', () => {
    const race = new TeslaRace('tesla');
    race.opponents.forEach(car => { car.distance = 300; car.lane = .9; });
    race.opponents[0].distance = 20;
    race.hasShell = true;
    race.throwShell();
    race.update(.5, false, false, 0);
    assert.equal(race.shells.length, 1);
    assert.equal(race.opponents[0].stunned, 0);
    race.update(2, false, false, 0);
    assert.equal(race.shells.length, 0);
    race.finished = true;
    race.hasShell = true;
    assert.equal(race.throwShell(), false);
    assert.equal(race.hasShell, true);
});

test('renders shell pickups and thrown shells on the track', () => {
    const race = new TeslaRace('tesla');
    const shells = [];
    race.drawShell = (ctx, x, y, scale) => shells.push({ x, y, scale });
    race.hasShell = true;
    race.throwShell();
    race.update(.1, false, false, 0);
    const noop = () => {};
    const context = {
        beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop, fill: noop,
        fillRect: noop, save: noop, restore: noop, translate: noop, scale: noop,
        rotate: noop, ellipse: noop, clip: noop, arc: noop, stroke: noop, fillText: noop,
        createLinearGradient: () => ({ addColorStop: noop }), drawImage: noop
    };
    race.draw(context, { width: 720, height: 480 }, { naturalWidth: 1155, naturalHeight: 768 }, {});
    assert.ok(shells.length >= 2);
    assert.ok(shells.every(shell => Number.isFinite(shell.x) && shell.scale > 0));
});

test('finishes after three laps and preserves the final position', () => {
    const race = new TeslaRace('tesla');
    race.distance = 1349;
    race.speed = 36;
    race.opponents[0].distance = 1350;
    race.opponents[1].distance = 1000;
    race.opponents[2].distance = 900;
    assert.equal(race.lap(), 3);
    race.update(.1, true, false, 0);
    assert.equal(race.finished, true);
    assert.equal(race.position(), 2);
    assert.equal(race.distance, 1350);
    race.update(1, true, false, 0);
    assert.equal(race.position(), 2);
});

test('renders the selected cockpit and moves the road relative to the driver', () => {
    const cockpit = { naturalWidth: 1155, naturalHeight: 768 };
    const wheel = { naturalWidth: 1155, naturalHeight: 768 };
    const drawnImages = [];
    const rotations = [];
    const noop = () => {};
    const context = {
        beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop, fill: noop,
        fillRect: noop, save: noop, restore: noop, translate: noop, scale: noop,
        rotate: angle => rotations.push(angle), ellipse: noop, clip: noop, arc: noop,
        stroke: noop, fillText: noop,
        createLinearGradient: () => ({ addColorStop: noop }),
        drawImage: image => drawnImages.push(image)
    };
    const canvas = { width: 720, height: 480 };
    const race = new TeslaRace('cybertruck');
    let cars = [];
    race.drawCar = (ctx, x) => cars.push(x);
    race.draw(context, canvas, cockpit, wheel);
    assert.equal(cars.length, 3);
    const firstCarX = cars[0];
    assert.ok(drawnImages.includes(cockpit));
    assert.ok(drawnImages.includes(wheel));

    race.lane = .5;
    race.steering = 1;
    cars = [];
    race.draw(context, canvas, cockpit, wheel);
    assert.ok(cars[0] < firstCarX);
    assert.ok(rotations.some(angle => angle > 0));

    const model3 = new TeslaRace('tesla');
    drawnImages.length = 0;
    model3.draw(context, canvas, cockpit, wheel);
    assert.ok(drawnImages.includes(cockpit));
    assert.ok(!drawnImages.includes(wheel));
});
