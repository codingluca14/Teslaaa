const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'car-parking.js'), 'utf8'), sandbox);
const CarParking = sandbox.window.CarParking;

test('selects cars on the board and moves only along their own axis', () => {
    const game = new CarParking();
    const board = CarParking.board;
    assert.equal(game.selectAt(board.x + 2.5 * board.cell, board.y + 1.5 * board.cell), true);
    assert.equal(game.selected, 1);
    assert.equal(game.move('left'), false);
    assert.equal(game.move('up'), true);
    assert.equal(game.cars[1].y, 0);
    assert.equal(game.move('up'), false);
    assert.equal(game.selectAt(0, 0), false);
    assert.equal(game.selected, 1);
    game.selectNext();
    assert.equal(game.selected, 2);
});

test('cars cannot pass through other cars or leave the parking area', () => {
    const game = new CarParking();
    assert.equal(game.move('right'), false);
    assert.equal(game.cars[0].x, 0);
    game.selected = 1;
    assert.equal(game.move('down'), true);
    assert.equal(game.move('down'), false);
    assert.equal(game.cars[1].y, 2);
    game.selected = 3;
    assert.equal(game.move('left'), false);
    assert.equal(game.cars[3].x, 0);
});

test('each 90 seconds costs one life without resetting the puzzle', () => {
    const game = new CarParking();
    game.selected = 1;
    game.move('up');
    game.update(89.5);
    assert.equal(game.lives, 3);
    assert.equal(game.timeLeft, .5);
    game.update(.5);
    assert.equal(game.lives, 2);
    assert.equal(game.timeLeft, 90);
    assert.equal(game.cars[1].y, 0);
    assert.ok(game.lifeLostMessage > 0);
    game.update(90);
    assert.equal(game.lives, 1);
    game.update(90);
    assert.equal(game.lives, 0);
    assert.equal(game.timeLeft, 0);
    assert.equal(game.finished, true);
    assert.equal(game.won, false);
    assert.equal(game.move('down'), false);
});

test('elapsed time can cross multiple deadlines and a new level gets 90 seconds', () => {
    const timedOut = new CarParking();
    timedOut.update(181);
    assert.equal(timedOut.lives, 1);
    assert.equal(timedOut.timeLeft, 89);

    const game = new CarParking();
    game.update(91);
    game.selected = 1;
    game.move('up');
    game.selected = 2;
    game.move('down');
    game.move('down');
    game.selected = 0;
    while (!game.advanceTime) assert.equal(game.move('right'), true);
    game.update(2);
    assert.equal(game.level, 2);
    assert.equal(game.timeLeft, 90);
    assert.equal(game.lives, 2);
});

test('the board displays remaining time and lives', () => {
    const game = new CarParking();
    game.update(76);
    const labels = [];
    const ctx = new Proxy({}, {
        get: (target, key) => key === 'fillText' ? text => labels.push(text) : () => {}
    });
    game.draw(ctx);
    assert.ok(labels.includes('ZEIT 14 s'));
    assert.ok(labels.includes('LEBEN 3'));
});

function shortestSolution(game) {
    const probe = new CarParking();
    probe.level = game.level;
    probe.loadLevel();
    const positions = () => probe.cars.map(car => car.axis === 'h' ? car.x : car.y);
    const restore = state => {
        probe.advanceTime = 0;
        probe.cars.forEach((car, index) => {
            if (car.axis === 'h') car.x = state[index];
            else car.y = state[index];
        });
    };
    const first = positions();
    const queue = [{ state: first, path: [] }];
    const seen = new Set([first.join(',')]);
    for (let head = 0; head < queue.length; head += 1) {
        const { state, path } = queue[head];
        for (let index = 0; index < probe.cars.length; index += 1) {
            const directions = probe.cars[index].axis === 'h' ? ['left', 'right'] : ['up', 'down'];
            for (const direction of directions) {
                restore(state);
                probe.selected = index;
                let distance = 0;
                while (probe.move(direction)) {
                    distance += 1;
                    const nextPath = [...path, { index, direction, distance }];
                    if (probe.advanceTime) return nextPath;
                    const next = positions();
                    const key = next.join(',');
                    if (!seen.has(key)) {
                        seen.add(key);
                        queue.push({ state: next, path: nextPath });
                    }
                }
            }
        }
    }
    return null;
}

test('all levels are solvable and only become difficult from level 10', () => {
    const game = new CarParking();
    assert.equal(game.totalLevels, 12);
    for (let level = 1; level <= game.totalLevels; level += 1) {
        assert.equal(game.level, level);
        const occupied = new Set();
        for (const car of game.cars) {
            for (let i = 0; i < car.length; i += 1) {
                const x = car.x + (car.axis === 'h' ? i : 0);
                const y = car.y + (car.axis === 'v' ? i : 0);
                assert.ok(x >= 0 && x < 6 && y >= 0 && y < 6, `level ${level}: outside board`);
                assert.ok(!occupied.has(`${x},${y}`), `level ${level}: overlapping cars`);
                occupied.add(`${x},${y}`);
            }
        }
        const solution = shortestSolution(game);
        assert.ok(solution, `level ${level}: no solution`);
        assert.ok(level < 10 ? solution.length <= 5 : solution.length >= 7,
            `level ${level}: ${solution.length} moves`);
        for (const { index, direction, distance } of solution) {
            game.selected = index;
            for (let step = 0; step < distance; step += 1) {
                assert.equal(game.move(direction), true, `level ${level}, car ${index}`);
            }
        }
        assert.ok(game.advanceTime > 0);
        assert.equal(game.cars[0].x, 5);
        game.selected = 0;
        assert.equal(game.move('left'), false);
        game.update(1.2);
    }
    assert.equal(game.finished, true);
    assert.equal(game.won, true);
});
