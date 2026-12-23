(() => {
    'use strict';

    const size = 4;
    const board = { x: 282, y: 40, size: 400, gap: 10 };
    let bestScore = 0;
    const colors = {
        2: ['#eee4da', '#776e65'],
        4: ['#ede0c8', '#776e65'],
        8: ['#f2b179', '#f9f6f2'],
        16: ['#f59563', '#f9f6f2'],
        32: ['#f67c5f', '#f9f6f2'],
        64: ['#f65e3b', '#f9f6f2'],
        128: ['#edcf72', '#f9f6f2'],
        256: ['#edcc61', '#f9f6f2'],
        512: ['#edc850', '#f9f6f2'],
        1024: ['#edc53f', '#f9f6f2'],
        2048: ['#edc22e', '#f9f6f2']
    };

    const copyGrid = grid => grid.map(row => [...row]);

    class Game2048 {
        constructor(random = Math.random) {
            this.random = random;
            this.best = bestScore;
            this.newGame();
        }

        newGame() {
            this.grid = Array.from({ length: size }, () => Array(size).fill(0));
            this.score = 0;
            this.won = false;
            this.finished = false;
            this.spawnTile();
            this.spawnTile();
        }

        emptyCells() {
            const cells = [];
            for (let row = 0; row < size; row += 1) {
                for (let column = 0; column < size; column += 1) {
                    if (this.grid[row][column] === 0) cells.push([row, column]);
                }
            }
            return cells;
        }

        spawnTile() {
            const empty = this.emptyCells();
            if (!empty.length) return false;
            const [row, column] = empty[Math.min(empty.length - 1, Math.floor(this.random() * empty.length))];
            this.grid[row][column] = this.random() < .9 ? 2 : 4;
            return true;
        }

        collapse(line) {
            const values = line.filter(Boolean);
            const merged = [];
            let gained = 0;
            for (let index = 0; index < values.length; index += 1) {
                if (values[index] === values[index + 1]) {
                    const value = values[index] * 2;
                    merged.push(value);
                    gained += value;
                    index += 1;
                } else {
                    merged.push(values[index]);
                }
            }
            while (merged.length < size) merged.push(0);
            return { values: merged, gained };
        }

        move(direction) {
            if (this.finished || !['left', 'right', 'up', 'down'].includes(direction)) return false;
            const previous = copyGrid(this.grid);
            let gained = 0;

            for (let line = 0; line < size; line += 1) {
                const coordinates = Array.from({ length: size }, (_, offset) => {
                    if (direction === 'left') return [line, offset];
                    if (direction === 'right') return [line, size - 1 - offset];
                    if (direction === 'up') return [offset, line];
                    return [size - 1 - offset, line];
                });
                const collapsed = this.collapse(coordinates.map(([row, column]) => this.grid[row][column]));
                collapsed.values.forEach((value, index) => {
                    const [row, column] = coordinates[index];
                    this.grid[row][column] = value;
                });
                gained += collapsed.gained;
            }

            const changed = this.grid.some((row, rowIndex) =>
                row.some((value, columnIndex) => value !== previous[rowIndex][columnIndex])
            );
            if (!changed) return false;

            this.score += gained;
            this.best = Math.max(this.best, this.score);
            bestScore = this.best;
            this.spawnTile();
            if (this.grid.some(row => row.some(value => value >= 2048))) {
                this.won = true;
                this.finished = true;
            } else if (!this.canMove()) {
                this.finished = true;
            }
            return true;
        }

        canMove() {
            if (this.emptyCells().length) return true;
            for (let row = 0; row < size; row += 1) {
                for (let column = 0; column < size; column += 1) {
                    const value = this.grid[row][column];
                    if ((column + 1 < size && value === this.grid[row][column + 1])
                        || (row + 1 < size && value === this.grid[row + 1][column])) return true;
                }
            }
            return false;
        }

        newGameAt(x, y) {
            if (x < 24 || x > 224 || y < 174 || y > 216) return false;
            const best = this.best;
            this.newGame();
            this.best = best;
            return true;
        }

        roundedRect(ctx, x, y, width, height, radius) {
            ctx.beginPath();
            ctx.roundRect(x, y, width, height, radius);
            ctx.fill();
        }

        draw(ctx) {
            ctx.fillStyle = '#faf8ef';
            ctx.fillRect(0, 0, 720, 480);
            ctx.fillStyle = '#776e65';
            ctx.font = 'bold 76px Arial';
            ctx.textAlign = 'left';
            ctx.fillText('2048', 24, 82);

            this.drawScoreBox(ctx, 24, 104, 'PUNKTE', this.score);
            this.drawScoreBox(ctx, 126, 104, 'BESTE', this.best);
            ctx.fillStyle = '#8f7a66';
            this.roundedRect(ctx, 24, 174, 200, 42, 4);
            ctx.fillStyle = '#f9f6f2';
            ctx.font = 'bold 18px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('NEUES SPIEL', 124, 202);

            ctx.fillStyle = '#776e65';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'left';
            ctx.fillText('SO WIRD GESPIELT', 24, 258);
            ctx.font = '15px Arial';
            const instructions = [
                'Bewege alle Felder mit den',
                'Pfeiltasten, WASD oder per Wisch.',
                'Gleiche Zahlen verschmelzen.',
                'Erreiche 2048, ohne dass das',
                'Spielfeld voll wird.'
            ];
            instructions.forEach((text, index) => ctx.fillText(text, 24, 285 + index * 22));

            ctx.fillStyle = '#bbada0';
            this.roundedRect(ctx, board.x, board.y, board.size, board.size, 8);
            const cellSize = (board.size - board.gap * 5) / size;
            for (let row = 0; row < size; row += 1) {
                for (let column = 0; column < size; column += 1) {
                    const x = board.x + board.gap + column * (cellSize + board.gap);
                    const y = board.y + board.gap + row * (cellSize + board.gap);
                    const value = this.grid[row][column];
                    const palette = colors[value] || ['#3c3a32', '#f9f6f2'];
                    ctx.fillStyle = value ? palette[0] : '#cdc1b4';
                    this.roundedRect(ctx, x, y, cellSize, cellSize, 4);
                    if (value) {
                        ctx.fillStyle = palette[1];
                        ctx.font = `bold ${value >= 1024 ? 34 : value >= 128 ? 42 : 50}px Arial`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(String(value), x + cellSize / 2, y + cellSize / 2 + 2);
                        ctx.textBaseline = 'alphabetic';
                    }
                }
            }
        }

        drawScoreBox(ctx, x, y, label, value) {
            ctx.fillStyle = '#bbada0';
            this.roundedRect(ctx, x, y, 94, 58, 4);
            ctx.fillStyle = '#eee4da';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(label, x + 47, y + 18);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 23px Arial';
            ctx.fillText(String(value), x + 47, y + 44);
        }
    }

    Game2048.board = board;
    window.Game2048 = Game2048;
})();
