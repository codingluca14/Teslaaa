const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'game-2048.js'), 'utf8'), sandbox);
const Game2048 = sandbox.window.Game2048;

const fixedRandom = () => .01;

test('starts with two tiles and spawns only in empty cells', () => {
    const game = new Game2048(fixedRandom);
    assert.equal(game.grid.flat().filter(Boolean).length, 2);
    assert.deepEqual(Array.from(game.grid.flat().filter(Boolean)), [2, 2]);
    game.grid = [
        [2, 4, 8, 16],
        [32, 64, 128, 256],
        [512, 1024, 2, 4],
        [8, 16, 32, 0]
    ];
    assert.equal(game.spawnTile(), true);
    assert.equal(game.grid[3][3], 2);
});

test('moves and merges each pair only once', () => {
    const game = new Game2048(fixedRandom);
    game.grid = [
        [2, 2, 2, 2],
        [4, 0, 4, 4],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ];
    assert.equal(game.move('left'), true);
    assert.deepEqual(Array.from(game.grid[0]), [4, 4, 2, 0]);
    assert.deepEqual(Array.from(game.grid[1]), [8, 4, 0, 0]);
    assert.equal(game.score, 16);
});

test('does not merge or spawn when the board cannot move in that direction', () => {
    const game = new Game2048(fixedRandom);
    game.grid = [
        [2, 4, 8, 16],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ];
    assert.equal(game.move('left'), false);
    assert.equal(game.score, 0);
    assert.equal(game.grid.flat().filter(Boolean).length, 4);
});

test('wins at 2048 and detects a blocked board', () => {
    const game = new Game2048(fixedRandom);
    game.grid = [
        [1024, 1024, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ];
    game.move('left');
    assert.equal(game.won, true);
    assert.equal(game.finished, true);
    assert.equal(game.score, 2048);
    assert.equal(new Game2048(fixedRandom).best, 2048);

    game.finished = false;
    game.grid = [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2]
    ];
    assert.equal(game.canMove(), false);
    assert.equal(game.move('left'), false);
});
