(() => {
    'use strict';

    const board = { x: 186, y: 58, cell: 60, size: 6 };
    const levelTime = 90;
    const layouts = [
        [
            ['h', 0, 2, 2], ['v', 2, 1, 2], ['v', 4, 1, 2],
            ['h', 0, 0, 2], ['h', 3, 0, 3], ['h', 0, 3, 2],
            ['h', 2, 4, 2], ['v', 5, 3, 3], ['h', 0, 5, 2]
        ],
        [
            ['h', 0, 2, 2], ['v', 2, 0, 3], ['v', 4, 1, 2],
            ['h', 0, 0, 2], ['h', 3, 0, 3], ['h', 0, 3, 2],
            ['h', 2, 4, 2], ['v', 5, 3, 3], ['h', 0, 5, 2]
        ],
        [
            ['h', 0, 2, 2], ['v', 2, 1, 3], ['h', 0, 5, 2],
            ['v', 5, 0, 2], ['v', 4, 0, 2], ['h', 3, 5, 2],
            ['h', 1, 4, 2], ['h', 1, 0, 2], ['v', 4, 3, 2]
        ],
        [
            ['h', 0, 2, 2], ['v', 3, 4, 2], ['v', 4, 4, 2],
            ['h', 4, 3, 2], ['v', 1, 0, 2], ['h', 1, 5, 2],
            ['v', 2, 2, 3], ['v', 0, 3, 2], ['v', 0, 0, 2]
        ],
        [
            ['h', 0, 2, 2], ['v', 2, 4, 2], ['v', 1, 4, 2],
            ['h', 0, 3, 2], ['v', 5, 2, 2], ['h', 2, 0, 2],
            ['h', 3, 4, 3], ['v', 4, 2, 2], ['h', 2, 1, 2]
        ],
        [
            ['h', 0, 2, 2], ['v', 5, 3, 2], ['v', 3, 1, 2],
            ['v', 1, 0, 2], ['h', 4, 1, 2], ['h', 3, 3, 2],
            ['v', 0, 0, 2], ['v', 0, 4, 2], ['v', 2, 1, 3]
        ],
        [
            ['h', 0, 2, 2], ['v', 4, 3, 2], ['h', 0, 4, 2],
            ['h', 2, 5, 3], ['v', 5, 2, 2], ['v', 4, 1, 2],
            ['h', 2, 1, 2], ['v', 3, 2, 2], ['v', 5, 4, 2]
        ],
        [
            ['h', 0, 2, 2], ['v', 2, 0, 3], ['h', 2, 5, 2],
            ['h', 0, 0, 2], ['v', 3, 2, 2], ['h', 4, 4, 2],
            ['h', 3, 0, 2], ['v', 1, 3, 3], ['v', 5, 0, 2]
        ],
        [
            ['h', 0, 2, 2], ['h', 0, 5, 3], ['h', 1, 1, 3],
            ['v', 5, 2, 2], ['h', 2, 0, 2], ['v', 1, 3, 2],
            ['v', 5, 4, 2], ['h', 4, 1, 2], ['h', 2, 3, 2]
        ],
        [
            ['h', 0, 2, 2], ['h', 1, 3, 3], ['v', 3, 0, 3],
            ['v', 0, 3, 2], ['v', 4, 2, 2], ['v', 5, 3, 2],
            ['h', 1, 0, 2], ['h', 2, 4, 3], ['h', 0, 5, 2]
        ],
        [
            ['h', 0, 2, 2], ['v', 2, 2, 3], ['h', 3, 3, 2],
            ['v', 5, 2, 2], ['h', 1, 1, 3], ['h', 1, 5, 3],
            ['v', 0, 4, 2], ['v', 4, 4, 2], ['v', 0, 0, 2]
        ],
        [
            ['h', 0, 2, 2], ['h', 2, 4, 3], ['h', 4, 5, 2],
            ['h', 3, 0, 3], ['v', 3, 1, 2], ['v', 5, 3, 2],
            ['v', 1, 3, 2], ['h', 0, 1, 3], ['h', 4, 1, 2], ['v', 2, 2, 2]
        ]
    ];
    const colors = ['#e85a4f', '#72c9de', '#f4c655', '#94d3bc', '#90b4e5', '#d2a4d5', '#f3a965', '#78b7b1', '#a8bed2', '#c4cd85'];

    class CarParking {
        constructor() {
            this.level = 1;
            this.totalLevels = layouts.length;
            this.lives = 3;
            this.finished = false;
            this.won = false;
            this.loadLevel();
        }

        loadLevel() {
            this.cars = layouts[this.level - 1].map(([axis, x, y, length], index) => ({
                axis, x, y, length, color: colors[index]
            }));
            this.selected = 0;
            this.advanceTime = 0;
            this.timeLeft = levelTime;
            this.lifeLostMessage = 0;
        }

        selectAt(x, y) {
            if (this.advanceTime || this.finished) return false;
            const column = Math.floor((x - board.x) / board.cell);
            const row = Math.floor((y - board.y) / board.cell);
            const index = this.cars.findIndex(car =>
                column >= car.x && column < car.x + (car.axis === 'h' ? car.length : 1)
                && row >= car.y && row < car.y + (car.axis === 'v' ? car.length : 1)
            );
            if (index < 0) return false;
            this.selected = index;
            return true;
        }

        selectNext() {
            if (!this.advanceTime && !this.finished) this.selected = (this.selected + 1) % this.cars.length;
        }

        move(direction) {
            if (this.advanceTime || this.finished) return false;
            const car = this.cars[this.selected];
            if ((car.axis === 'h' && direction !== 'left' && direction !== 'right')
                || (car.axis === 'v' && direction !== 'up' && direction !== 'down')) return false;
            const step = direction === 'left' || direction === 'up' ? -1 : 1;
            const x = car.x + (car.axis === 'h' ? step : 0);
            const y = car.y + (car.axis === 'v' ? step : 0);
            const maxX = this.selected === 0 ? board.size - car.length + 1 : board.size - (car.axis === 'h' ? car.length : 1);
            const maxY = board.size - (car.axis === 'v' ? car.length : 1);
            if (x < 0 || x > maxX || y < 0 || y > maxY) return false;
            const right = x + (car.axis === 'h' ? car.length : 1);
            const bottom = y + (car.axis === 'v' ? car.length : 1);
            if (this.cars.some((other, index) => index !== this.selected
                && x < other.x + (other.axis === 'h' ? other.length : 1) && right > other.x
                && y < other.y + (other.axis === 'v' ? other.length : 1) && bottom > other.y)) return false;
            car.x = x;
            car.y = y;
            if (this.selected === 0 && car.x === board.size - car.length + 1) this.advanceTime = 1.1;
            return true;
        }

        update(delta) {
            if (this.finished) return;
            if (this.advanceTime > 0) {
                this.advanceTime -= delta;
                if (this.advanceTime <= 0) {
                    if (this.level === this.totalLevels) {
                        this.won = true;
                        this.finished = true;
                    } else {
                        this.level += 1;
                        this.loadLevel();
                    }
                }
                return;
            }
            this.lifeLostMessage = Math.max(0, this.lifeLostMessage - delta);
            this.timeLeft -= delta;
            while (this.timeLeft <= 0) {
                this.lives -= 1;
                if (this.lives === 0) {
                    this.timeLeft = 0;
                    this.finished = true;
                    return;
                }
                this.timeLeft += levelTime;
                this.lifeLostMessage = 2.5;
            }
        }

        drawCar(ctx, car, selected) {
            const horizontal = car.axis === 'h';
            const x = board.x + car.x * board.cell + 5;
            const y = board.y + car.y * board.cell + 5;
            const width = (horizontal ? car.length : 1) * board.cell - 10;
            const height = (horizontal ? 1 : car.length) * board.cell - 10;
            const length = horizontal ? width : height;
            const bodyWidth = horizontal ? height : width;
            ctx.save();
            ctx.translate(x + width / 2, y + height / 2);
            if (!horizontal) ctx.rotate(Math.PI / 2);
            ctx.translate(-length / 2, -bodyWidth / 2);
            ctx.fillStyle = 'rgba(0,0,0,.24)';
            ctx.beginPath();
            ctx.roundRect(3, 10, length - 2, bodyWidth - 12, 12);
            ctx.fill();

            ctx.fillStyle = '#172328';
            for (const wheelX of [length * .17, length * .76]) {
                for (const wheelY of [2, bodyWidth - 10]) {
                    ctx.beginPath();
                    ctx.roundRect(wheelX, wheelY, length * .14, 8, 3);
                    ctx.fill();
                    ctx.fillStyle = '#819092';
                    ctx.fillRect(wheelX + 3, wheelY + 2, length * .14 - 6, 3);
                    ctx.fillStyle = '#172328';
                }
            }

            ctx.fillStyle = car.color;
            ctx.beginPath();
            ctx.moveTo(12, 7);
            ctx.lineTo(length - 18, 7);
            ctx.quadraticCurveTo(length - 2, 8, length - 2, bodyWidth / 2);
            ctx.quadraticCurveTo(length - 2, bodyWidth - 8, length - 18, bodyWidth - 7);
            ctx.lineTo(12, bodyWidth - 7);
            ctx.quadraticCurveTo(2, bodyWidth - 8, 2, bodyWidth / 2);
            ctx.quadraticCurveTo(2, 8, 12, 7);
            ctx.closePath();
            ctx.fill();
            if (selected) {
                ctx.strokeStyle = '#fff7ae';
                ctx.lineWidth = 5;
                ctx.stroke();
            }
            ctx.strokeStyle = '#172328';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = 'rgba(255,255,255,.3)';
            ctx.fillRect(12, 11, length * .16, 3);
            ctx.fillStyle = '#253e4a';
            ctx.beginPath();
            ctx.roundRect(length * .30, 11, length * .42, bodyWidth - 22, 7);
            ctx.fill();
            ctx.fillStyle = '#a9d8e1';
            ctx.beginPath();
            ctx.roundRect(length * .34, 14, length * .13, bodyWidth - 28, 4);
            ctx.roundRect(length * .51, 14, length * .17, bodyWidth - 28, 4);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.45)';
            ctx.fillRect(length * .35, 16, length * .07, 2);
            ctx.fillRect(length * .52, 16, length * .10, 2);
            ctx.fillStyle = '#fff4af';
            ctx.fillRect(length - 8, 12, 5, 7);
            ctx.fillRect(length - 8, bodyWidth - 19, 5, 7);
            ctx.fillStyle = '#f25f4d';
            ctx.fillRect(3, 12, 4, 7);
            ctx.fillRect(3, bodyWidth - 19, 4, 7);
            ctx.restore();
        }

        draw(ctx) {
            ctx.fillStyle = '#596f6d';
            ctx.fillRect(0, 0, 720, 480);
            ctx.fillStyle = '#3d494c';
            ctx.fillRect(145, 22, 440, 436);
            ctx.strokeStyle = '#d4bd78';
            ctx.lineWidth = 3;
            ctx.strokeRect(145, 22, 440, 436);
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillStyle = this.timeLeft <= 15 ? '#ffb1a3' : '#f6f7e9';
            ctx.fillText(`ZEIT ${Math.ceil(this.timeLeft)} s`, 194, 43);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#f6f7e9';
            ctx.fillText(`LEBEN ${this.lives}`, 538, 43);
            ctx.fillStyle = '#c9c4b1';
            ctx.fillRect(board.x - 7, board.y - 7, 374, 374);
            ctx.fillStyle = '#9b9d91';
            ctx.fillRect(board.x, board.y, 360, 360);
            ctx.strokeStyle = 'rgba(244,242,219,.28)';
            ctx.lineWidth = 1;
            for (let i = 1; i < board.size; i += 1) {
                ctx.beginPath();
                ctx.moveTo(board.x + i * board.cell, board.y);
                ctx.lineTo(board.x + i * board.cell, board.y + 360);
                ctx.moveTo(board.x, board.y + i * board.cell);
                ctx.lineTo(board.x + 360, board.y + i * board.cell);
                ctx.stroke();
            }
            ctx.fillStyle = '#73d68f';
            ctx.fillRect(board.x + 360, board.y + 2 * board.cell + 5, 60, 50);
            ctx.fillStyle = '#153e2e';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('AUSFAHRT', 631, board.y + 2 * board.cell + 21);
            ctx.font = 'bold 28px sans-serif';
            ctx.fillText('→', 576, board.y + 2 * board.cell + 35);
            this.cars.forEach((car, index) => this.drawCar(ctx, car, index === this.selected));
            ctx.fillStyle = '#f6f7e9';
            ctx.font = 'bold 13px sans-serif';
            ctx.fillText(this.advanceTime > 0 ? 'WEG FREI!'
                : this.lifeLostMessage > 0 ? 'ZEIT ABGELAUFEN - EIN LEBEN VERLOREN!' : 'ROTES AUTO ZUR AUSFAHRT', 366, 447);
            ctx.textAlign = 'left';
        }
    }

    CarParking.board = board;
    window.CarParking = CarParking;
})();
