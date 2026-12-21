const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'drive-world.js'), 'utf8'), sandbox);
const DriveWorld = sandbox.window.VideoDriveWorld;

function drive(world, seconds, forward, reverse, steering) {
    for (let i = 0; i < seconds * 60; i += 1) {
        world.update(1 / 60, forward, reverse, steering);
    }
}

test('drives forward and backward in world coordinates', () => {
    const forward = new DriveWorld();
    const reverse = new DriveWorld();
    drive(forward, 2, true, false, 0);
    drive(reverse, 2, false, true, 0);
    assert.ok(forward.z > 0);
    assert.ok(reverse.z < 0);
    assert.equal(forward.x, 0);
    assert.equal(reverse.x, 0);
});

test('steering changes the actual path in both directions', () => {
    const left = new DriveWorld();
    const right = new DriveWorld();
    const reverseLeft = new DriveWorld();
    drive(left, 3, true, false, -1);
    drive(right, 3, true, false, 1);
    drive(reverseLeft, 3, false, true, -1);
    assert.ok(left.x < -1);
    assert.ok(right.x > 1);
    assert.ok(left.heading < 0);
    assert.ok(right.heading > 0);
    assert.ok(reverseLeft.heading > 0);
});

test('steering while stationary does not move the car', () => {
    const world = new DriveWorld();
    drive(world, 2, false, false, 1);
    assert.equal(world.x, 0);
    assert.equal(world.z, 0);
    assert.equal(world.heading, 0);
    assert.ok(world.steering > .9);
});

test('traffic moves in both directions along world roads even when the player is stationary', () => {
    const world = new DriveWorld();
    const before = world.traffic();
    world.update(2, false, false, 0);
    const after = new Map(world.traffic().map(car => [car.id, car]));
    for (const id of ['z:0:1:0', 'z:0:-1:0', 'x:0:1:0', 'x:0:-1:0']) {
        const start = before.find(car => car.id === id);
        const end = after.get(id);
        assert.ok(start && end);
        const [axis, , direction] = id.split(':');
        const delta = Number(direction) * 20;
        assert.equal(end[axis], start[axis] + delta);
        assert.equal(end[axis === 'x' ? 'z' : 'x'], start[axis === 'x' ? 'z' : 'x']);
    }
    assert.equal(world.x, 0);
    assert.equal(world.z, 0);
});

test('delivery requires loading, exiting, retrieving and reaching the assigned house', () => {
    const world = new DriveWorld(true);
    const delivery = world.delivery;
    world.speed = 10;
    assert.equal(world.interact(), false);
    world.speed = 0;
    assert.equal(world.interact(), true);
    assert.equal(delivery.onFoot, true);

    Object.assign(delivery.player, delivery.depot);
    assert.equal(world.interact(), true);
    assert.equal(delivery.carrying, 'depot');
    Object.assign(delivery.player, world.deliveryTarget());
    assert.equal(world.interact(), false);
    assert.equal(delivery.delivered, 0);

    Object.assign(delivery.player, world.carPoint(0, 3.2));
    assert.equal(world.deliveryAction().kind, 'car');
    assert.equal(world.transferGift('front'), false);
    delivery.hatches.front = true;
    assert.equal(world.transferGift('front'), true);
    assert.equal(delivery.cargo.front, 1);
    assert.equal(delivery.carrying, null);
    assert.equal(world.enterVehicle(), false);
    delivery.hatches.front = false;
    assert.equal(world.enterVehicle(), true);
    assert.equal(delivery.onFoot, false);
    assert.equal(delivery.hatches.front, false);
    world.update(1, true, false, 0);
    assert.ok(world.z > 0);

    const target = world.deliveryTarget();
    world.x = target.x;
    world.z = target.z - 10;
    world.speed = 0;
    world.interact();
    delivery.hatches.front = true;
    assert.equal(world.transferGift('front'), true);
    assert.equal(delivery.carrying, 'cargo');
    assert.equal(delivery.cargo.front, 0);
    Object.assign(delivery.player, target);
    assert.equal(world.interact(), true);
    assert.equal(delivery.delivered * 10, 10);
    assert.notEqual(world.deliveryTarget().x, target.x);
    assert.equal(delivery.carrying, null);
    assert.match(world.deliveryObjective().text, /Depot zurückfahren/);
});

test('delivery supports rear storage and walking without moving the parked car', () => {
    const world = new DriveWorld(true);
    world.interact();
    const car = { x: world.x, z: world.z };
    world.update(1, true, false, 1);
    assert.deepEqual({ x: world.x, z: world.z }, car);
    assert.equal(world.depotPickup(), true);
    assert.equal(world.depotPickup(), false);
    assert.equal(world.transferGift('rear'), false);
    world.delivery.hatches.rear = true;
    assert.equal(world.transferGift('rear'), true);
    assert.equal(world.delivery.cargo.rear, 1);
    assert.equal(world.transferGift('rear'), true);
    assert.equal(world.delivery.carrying, 'cargo');
    assert.equal(world.delivery.cargo.rear, 0);
});

test('renders the textured world from different positions and headings', () => {
    const world = new DriveWorld();
    const cockpit = {};
    const road = {};
    const playerCarImage = { width: 720, height: 329 };
    const playerCarAngleImage = { width: 466, height: 228 };
    let cockpitDraws = 0;
    let roadDraws = 0;
    let playerCarDraws = 0;
    let playerCarAngleDraws = 0;
    let stopSigns = 0;
    const check = (...args) => {
        for (const value of args) {
            if (typeof value === 'number') assert.ok(Number.isFinite(value));
        }
    };
    const context = {
        beginPath: check, moveTo: check, lineTo: check, closePath: check, fill: check,
        fillRect: check, save: check, restore: check, translate: check, scale: check,
        rotate: check, ellipse: check, clip: check, transform: check,
        fillText: (...args) => {
            check(...args);
            if (args[0] === 'STOP') stopSigns += 1;
        },
        createLinearGradient: () => ({ addColorStop: check }),
        createRadialGradient: () => ({ addColorStop: check }),
        drawImage: (...args) => {
            check(...args);
            if (args[0] === cockpit) cockpitDraws += 1;
            if (args[0] === road) roadDraws += 1;
            if (args[0] === playerCarImage) playerCarDraws += 1;
            if (args[0] === playerCarAngleImage) playerCarAngleDraws += 1;
        }
    };
    const canvas = {
        width: 720,
        height: 400,
        ownerDocument: { createElement: () => ({ getContext: () => context }) }
    };
    for (const [x, z, heading] of [
        [5.9, 6.1, 0], [5.9, 6.1, Math.PI / 2],
        [-145, -212, Math.PI], [-145, -212, -Math.PI / 2]
    ]) {
        world.heading = heading;
        world.x = x;
        world.z = z;
        world.draw(context, canvas, cockpit, road);
        assert.equal(world.x, x);
        assert.equal(world.z, z);
    }
    assert.equal(cockpitDraws, 4);
    assert.ok(roadDraws > 0);
    assert.ok(stopSigns > 0);
    const deliveryWorld = new DriveWorld(true);
    deliveryWorld.interact();
    deliveryWorld.delivery.carrying = 'depot';
    for (const [x, z] of [[-8, -8], [8, 8], [-2, 0]]) {
        Object.assign(deliveryWorld.delivery.player, { x, z, heading: Math.atan2(-x, -z) });
        const before = playerCarDraws;
        deliveryWorld.draw(context, canvas, cockpit, road, {}, playerCarImage, playerCarAngleImage);
        assert.ok(playerCarDraws > before);
    }
    Object.assign(deliveryWorld.delivery.player, { x: -3, z: 8, heading: Math.atan2(3, -8) });
    deliveryWorld.draw(context, canvas, cockpit, road, {}, playerCarImage, playerCarAngleImage);
    assert.ok(playerCarAngleDraws > 0);
    assert.equal(cockpitDraws, 4);
});
