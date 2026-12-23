const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'frog-jump.js'), 'utf8'), sandbox);
const FrogJump = sandbox.window.FrogJump;

test('hops stay within the board and cars cost a life', () => {
    const game = new FrogJump();
    for (let i = 0; i < 20; i += 1) game.hop('left');
    assert.equal(game.x, 125);
    game.hop('down');
    assert.equal(game.row, 13);
    game.x = 125;
    game.row = 12;
    game.hop('up');
    assert.equal(game.lives, 4);
    assert.equal(game.row, 13);
});

test('logs carry the frog, while water without a platform costs a life', () => {
    const game = new FrogJump();
    game.row = 1;
    game.x = 145;
    game.update(.25);
    assert.equal(game.lives, 5);
    assert.equal(game.x, 154.5);
    game.x = 265;
    game.checkPosition();
    assert.equal(game.lives, 4);
    assert.equal(game.row, 13);
});

test('turtles carry the frog and cars can hit a stationary frog', () => {
    const game = new FrogJump();
    game.row = 2;
    game.x = 195;
    game.update(.25);
    assert.equal(game.x, 186.5);
    assert.equal(game.lives, 5);
    game.row = 7;
    game.x = 190;
    game.update(.5);
    assert.equal(game.lives, 4);
    assert.equal(game.row, 13);
});

test('reaching five distinct goals completes a level; occupied goals cost a life', () => {
    const game = new FrogJump();
    game.lives = 4;
    game.row = 1;
    game.x = 125;
    game.hop('up');
    assert.equal(game.score, 100);
    assert.equal(game.goals[0], true);
    assert.equal(game.level, 1);
    game.row = 1;
    game.x = 125;
    game.hop('up');
    assert.equal(game.lives, 3);
    for (let i = 1; i < 5; i += 1) {
        game.row = 1;
        game.x = 125 + 60 * i;
        game.hop('up');
    }
    assert.equal(game.level, 2);
    assert.equal(game.score, 1000);
    assert.ok(game.goals.every(goal => !goal));
    assert.equal(game.lives, 5);
    assert.equal(game.row, 13);
});

test('time runs out, resets after losing a life, and game ends at zero lives', () => {
    const game = new FrogJump();
    game.update(35);
    assert.equal(game.lives, 4);
    assert.equal(game.timeLeft, 35);
    game.lives = 1;
    game.update(35);
    assert.equal(game.lives, 0);
    assert.equal(game.finished, true);
    game.hop('up');
    game.update(1);
    assert.equal(game.row, 13);
    assert.equal(game.lives, 0);
});

test('collects a fly once per crossing', () => {
    const game = new FrogJump();
    game.row = 3;
    game.x = 110 + 35 + 50;
    game.checkPosition();
    assert.equal(game.score, 50);
    game.checkPosition();
    assert.equal(game.score, 50);
});

test('cars get faster each level while the river platforms keep their base speed', () => {
    const levelOne = new FrogJump();
    const levelTwo = new FrogJump();
    levelTwo.level = 2;
    levelOne.update(1);
    levelTwo.update(1);
    assert.ok(Math.abs(levelTwo.laneOffsets[7] - 63.8) < Number.EPSILON * 100);
    assert.equal(levelTwo.laneOffsets[7] > levelOne.laneOffsets[7], true);
    assert.equal(levelTwo.laneOffsets[1], levelOne.laneOffsets[1]);
});

test('finishing level 12 wins the game instead of starting a thirteenth level', () => {
    const game = new FrogJump();
    game.level = game.totalLevels;
    for (let slot = 0; slot < game.goals.length; slot += 1) {
        game.row = 1;
        game.x = 125 + slot * 60;
        game.hop('up');
    }
    assert.equal(game.level, 12);
    assert.equal(game.finished, true);
    assert.equal(game.won, true);
    assert.ok(game.goals.every(Boolean));
});

test('landing visually near a goal still counts as reaching it', () => {
    const game = new FrogJump();
    game.row = 1;
    game.x = 149;
    game.hop('up');
    assert.equal(game.goals[0], true);
    assert.equal(game.lives, 5);
});

test('draws road, water, platforms and the score panel', () => {
    const game = new FrogJump();
    const labels = [];
    let rectangles = 0;
    const noop = () => {};
    const ctx = {
        fillRect: () => { rectangles += 1; },
        fillText: text => labels.push(text),
        save: noop, restore: noop, translate: noop, scale: noop, beginPath: noop, closePath: noop, rect: noop, clip: noop,
        moveTo: noop, quadraticCurveTo: noop, lineTo: noop, stroke: noop,
        ellipse: noop, arc: noop, fill: noop, strokeRect: noop
    };
    game.draw(ctx);
    assert.ok(rectangles > 20);
    assert.ok(labels.includes('LEBEN 5'));
    assert.ok(labels.includes('ZEIT'));
    assert.ok(labels.includes('PUNKTE  0'));
    assert.ok(labels.includes('LEVEL  1 / 12'));
});
