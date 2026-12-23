(() => {
    'use strict';

    const boardX = 110;
    const boardWidth = 300;
    const boardTop = 24;
    const cell = 30;
    const startRow = 13;
    const roundTime = 35;
    const lanes = [
        { row: 1, type: 'log', speed: 38, length: 96, positions: [5, 200] },
        { row: 2, type: 'turtle', speed: -34, length: 90, positions: [65, 245] },
        { row: 3, type: 'log', speed: 48, length: 100, positions: [35, 220] },
        { row: 4, type: 'log', speed: -42, length: 92, positions: [0, 175] },
        { row: 5, type: 'turtle', speed: 35, length: 90, positions: [75, 255] },
        { row: 7, type: 'car', speed: 58, length: 36, color: '#e75d3e', positions: [10, 160] },
        { row: 8, type: 'truck', speed: -68, length: 72, color: '#e34235', positions: [55, 250] },
        { row: 9, type: 'car', speed: 75, length: 34, color: '#f4a12d', positions: [35, 185] },
        { row: 10, type: 'truck', speed: -55, length: 70, color: '#398adb', positions: [100, 280] },
        { row: 11, type: 'car', speed: 65, length: 34, color: '#68c3cb', positions: [0, 145] }
    ];
    const wrap = (value, size) => ((value % size) + size) % size;
    const rowY = row => boardTop + row * cell;

    class FrogJump {
        constructor() {
            this.x = boardX + 5.5 * cell;
            this.row = startRow;
            this.lives = 5;
            this.score = 0;
            this.level = 1;
            this.totalLevels = 12;
            this.won = false;
            this.timeLeft = roundTime;
            this.goals = Array(5).fill(false);
            this.laneOffsets = Array(14).fill(0);
            this.flyCollected = false;
            this.finished = false;
        }

        objectX(lane, position) {
            return boardX + wrap(position + this.laneOffsets[lane.row] + lane.length,
                boardWidth + lane.length) - lane.length;
        }

        resetFrog() {
            this.x = boardX + 5.5 * cell;
            this.row = startRow;
            this.timeLeft = roundTime;
            this.flyCollected = false;
        }

        loseLife() {
            this.lives -= 1;
            this.finished = this.lives <= 0;
            if (!this.finished) this.resetFrog();
        }

        platformUnderFrog() {
            const lane = lanes.find(item => item.row === this.row && item.type !== 'car' && item.type !== 'truck');
            if (!lane) return null;
            const position = lane.positions.find(item => {
                const x = this.objectX(lane, item);
                return this.x >= x + 3 && this.x <= x + lane.length - 3;
            });
            return position === undefined ? null : { lane, position };
        }

        checkPosition() {
            if (this.row >= 1 && this.row <= 5) {
                const platform = this.platformUnderFrog();
                if (!platform || this.x < boardX || this.x > boardX + boardWidth) {
                    this.loseLife();
                    return;
                }
                if (!this.flyCollected && platform.lane.row === 3 && platform.position === platform.lane.positions[0]
                    && Math.abs(this.x - (this.objectX(platform.lane, platform.position) + platform.lane.length / 2)) < 12) {
                    this.flyCollected = true;
                    this.score += 50;
                }
            } else if (this.row >= 7 && this.row <= 11) {
                const lane = lanes.find(item => item.row === this.row);
                if (lane.positions.some(position => {
                    const x = this.objectX(lane, position);
                    return this.x + 9 > x && this.x - 9 < x + lane.length;
                })) this.loseLife();
            }
        }

        hop(direction) {
            if (this.finished) return;
            const moves = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
            const move = moves[direction];
            if (!move) return;
            this.x = Math.max(boardX + cell / 2, Math.min(boardX + boardWidth - cell / 2, this.x + move[0] * cell));
            this.row = Math.max(0, Math.min(startRow, this.row + move[1]));
            if (this.row === 0) {
                const slot = Math.round((this.x - (boardX + cell / 2)) / (2 * cell));
                const goalX = boardX + cell / 2 + slot * 2 * cell;
                const goalLandingTolerance = 26;
                if (slot < 0 || slot >= this.goals.length
                    || Math.abs(this.x - goalX) > goalLandingTolerance || this.goals[slot]) {
                    this.loseLife();
                    return;
                }
                this.goals[slot] = true;
                this.score += 100;
                if (this.goals.every(Boolean)) {
                    this.score += 500;
                    if (this.level === this.totalLevels) {
                        this.finished = true;
                        this.won = true;
                        return;
                    }
                    this.level += 1;
                    this.lives = 5;
                    this.goals.fill(false);
                }
                this.resetFrog();
            } else {
                this.checkPosition();
            }
        }

        update(delta) {
            if (this.finished) return;
            this.timeLeft -= delta;
            if (this.timeLeft <= 0) {
                this.loseLife();
                return;
            }
            const platform = this.row >= 1 && this.row <= 5 ? this.platformUnderFrog() : null;
            if (this.row >= 1 && this.row <= 5 && !platform) {
                this.loseLife();
                return;
            }
            const carSpeedFactor = 1 + (this.level - 1) * .1;
            for (const lane of lanes) {
                const speedFactor = lane.type === 'car' || lane.type === 'truck' ? carSpeedFactor : 1;
                this.laneOffsets[lane.row] += delta * lane.speed * speedFactor;
            }
            if (platform) this.x += delta * platform.lane.speed;
            this.checkPosition();
        }

        drawTitle(ctx) {
            const water = ctx.createLinearGradient(0, 60, 520, 500);
            water.addColorStop(0, '#166ab0');
            water.addColorStop(.5, '#35b8e3');
            water.addColorStop(1, '#125aab');
            ctx.fillStyle = water;
            ctx.fillRect(0, 0, 520, 560);
            ctx.strokeStyle = 'rgba(190, 245, 255, .35)';
            ctx.lineWidth = 3;
            for (let y = 110; y < 510; y += 42) {
                for (let x = -20; x < 520; x += 68) {
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.quadraticCurveTo(x + 16, y - 10, x + 32, y);
                    ctx.quadraticCurveTo(x + 48, y + 10, x + 64, y);
                    ctx.stroke();
                }
            }
            ctx.fillStyle = '#d5a25c';
            ctx.fillRect(0, 0, 520, 70);
            ctx.fillRect(0, 520, 520, 40);
            for (let x = -10; x < 530; x += 22) {
                ctx.fillStyle = x % 4 ? '#276c29' : '#1a5128';
                ctx.beginPath();
                ctx.arc(x, 15 + Math.abs(x % 3) * 11, 24, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#69b743';
                ctx.beginPath();
                ctx.ellipse(x + 7, 9, 6, 16, -.6, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.save();
            ctx.scale(2, 2);
            this.drawLog(ctx, -15, 112, 90);
            this.drawLog(ctx, 110, 112, 95);
            this.drawLog(ctx, 15, 216, 92);
            this.drawLog(ctx, 175, 216, 90);
            this.drawTurtles(ctx, 47, 159);
            this.drawTurtles(ctx, 145, 159);
            ctx.restore();
            ctx.save();
            ctx.translate(260, 302);
            ctx.rotate(.4);
            ctx.scale(3.2, 3.2);
            this.drawFrog(ctx, 0, 0);
            ctx.restore();
        }

        draw(ctx) {
            ctx.fillStyle = '#53301c';
            ctx.fillRect(0, 0, 520, 560);
            for (let y = 0; y < 560; y += 14) {
                ctx.fillStyle = y % 28 ? '#a56a39' : '#bd8850';
                ctx.fillRect(0, y, 520, 12);
                ctx.fillStyle = 'rgba(58, 31, 16, .45)';
                ctx.fillRect(0, y + 11, 520, 2);
            }
            for (const x of [37, 72, 448, 483]) {
                ctx.fillStyle = '#77766a';
                ctx.fillRect(x, 0, 4, 444);
                ctx.fillStyle = '#ddd0a7';
                ctx.fillRect(x, 0, 1, 444);
            }
            for (let y = 8; y < 444; y += 18) {
                ctx.fillStyle = '#5c321c';
                ctx.fillRect(30, y, 53, 5);
                ctx.fillRect(441, y, 53, 5);
            }
            ctx.fillStyle = '#17251a';
            ctx.fillRect(boardX - 7, 0, boardWidth + 14, 444);
            ctx.fillStyle = '#218bd1';
            ctx.fillRect(boardX, rowY(1), boardWidth, cell * 5);
            ctx.save();
            ctx.beginPath();
            ctx.rect(boardX, rowY(1), boardWidth, cell * 5);
            ctx.clip();
            ctx.strokeStyle = 'rgba(159, 228, 255, .35)';
            ctx.lineWidth = 2;
            for (let y = rowY(1) + 10; y < rowY(6); y += 25) {
                for (let x = boardX - 10; x < boardX + boardWidth; x += 50) {
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.quadraticCurveTo(x + 12, y - 6, x + 24, y);
                    ctx.quadraticCurveTo(x + 36, y + 6, x + 48, y);
                    ctx.stroke();
                }
            }
            ctx.restore();

            ctx.fillStyle = '#74787a';
            ctx.fillRect(boardX, rowY(7), boardWidth, cell * 5);
            ctx.fillStyle = '#a5a9a8';
            ctx.fillRect(boardX, rowY(12), boardWidth, cell * 2);
            ctx.fillStyle = '#d1d1c5';
            for (let row = 8; row <= 11; row += 1) {
                for (let x = boardX + 12; x < boardX + boardWidth; x += 70) {
                    ctx.fillRect(x, rowY(row), Math.min(38, boardX + boardWidth - x), 3);
                }
            }
            ctx.fillStyle = '#47712f';
            ctx.fillRect(boardX, rowY(6), boardWidth, cell);
            ctx.fillStyle = '#c1a665';
            ctx.fillRect(boardX, rowY(6) + 20, boardWidth, 10);
            for (let x = boardX + 4; x < boardX + boardWidth; x += 14) {
                ctx.fillStyle = x % 3 ? '#e2ce8a' : '#947c4a';
                ctx.beginPath();
                ctx.ellipse(x, rowY(6) + 25, 6, 3, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.save();
            ctx.beginPath();
            ctx.rect(boardX, rowY(1), boardWidth, cell * 11);
            ctx.clip();
            for (const lane of lanes) {
                for (const position of lane.positions) {
                    const x = this.objectX(lane, position);
                    const y = rowY(lane.row);
                    if (lane.type === 'log') this.drawLog(ctx, x, y, lane.length);
                    else if (lane.type === 'turtle') this.drawTurtles(ctx, x, y);
                    else this.drawCar(ctx, x, y, lane);
                    if (lane.row === 3 && position === lane.positions[0] && !this.flyCollected) {
                        this.drawFly(ctx, x + lane.length / 2, y + 15);
                    }
                }
            }
            ctx.restore();
            this.drawForest(ctx);
            for (let i = 0; i < this.goals.length; i += 1) {
                const x = boardX + cell / 2 + i * cell * 2;
                ctx.fillStyle = '#1d5749';
                ctx.beginPath();
                ctx.ellipse(x, rowY(0) + 16, 13, 10, 0, 0, Math.PI * 2);
                ctx.fill();
                if (this.goals[i]) this.drawFrog(ctx, x, rowY(0) + 16);
            }
            this.drawFrog(ctx, this.x, rowY(this.row) + cell / 2);
            this.drawHud(ctx);
        }

        drawForest(ctx) {
            ctx.fillStyle = '#174626';
            ctx.fillRect(boardX, 0, boardWidth, rowY(1));
            for (let x = boardX; x < boardX + boardWidth; x += 15) {
                ctx.fillStyle = x % 2 ? '#388d35' : '#276d2c';
                ctx.beginPath();
                ctx.arc(x + 7, 10 + (x % 3) * 4, 10, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#70b54a';
                ctx.beginPath();
                ctx.ellipse(x + 5, 7, 3, 7, -.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        drawLog(ctx, x, y, length) {
            ctx.fillStyle = '#53301a';
            ctx.fillRect(x, y + 6, length, 19);
            ctx.fillStyle = '#c48239';
            ctx.fillRect(x + 2, y + 8, length - 4, 14);
            ctx.fillStyle = '#f0b660';
            ctx.fillRect(x + 5, y + 9, length - 10, 3);
            ctx.fillStyle = '#70401e';
            for (let offset = 12; offset < length - 8; offset += 25) ctx.fillRect(x + offset, y + 18, 15, 2);
        }

        drawTurtles(ctx, x, y) {
            for (let i = 0; i < 3; i += 1) {
                const cx = x + 15 + i * 30;
                ctx.fillStyle = '#4d8c3d';
                ctx.beginPath();
                ctx.ellipse(cx, y + 15, 14, 11, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#775337';
                ctx.beginPath();
                ctx.ellipse(cx, y + 15, 10, 9, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#d4ac73';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(cx - 8, y + 15);
                ctx.lineTo(cx + 8, y + 15);
                ctx.moveTo(cx, y + 7);
                ctx.lineTo(cx, y + 23);
                ctx.stroke();
            }
        }

        drawCar(ctx, x, y, lane) {
            const length = lane.length;
            ctx.save();
            ctx.translate(x + (lane.speed < 0 ? length : 0), y);
            ctx.scale(lane.speed < 0 ? -1 : 1, 1);
            ctx.fillStyle = 'rgba(0, 0, 0, .35)';
            ctx.fillRect(2, 10, length, 16);
            ctx.fillStyle = '#151b20';
            ctx.fillRect(5, 6, 7, 3);
            ctx.fillRect(length - 12, 6, 7, 3);
            ctx.fillRect(5, 22, 7, 3);
            ctx.fillRect(length - 12, 22, 7, 3);
            ctx.fillStyle = lane.color;
            ctx.strokeStyle = '#172328';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(4, 8);
            ctx.lineTo(length - 7, 8);
            ctx.quadraticCurveTo(length, 9, length, 15);
            ctx.quadraticCurveTo(length, 21, length - 7, 22);
            ctx.lineTo(4, 22);
            ctx.quadraticCurveTo(0, 20, 0, 15);
            ctx.quadraticCurveTo(0, 10, 4, 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (lane.type === 'truck') {
                ctx.fillStyle = '#adb9b8';
                ctx.fillRect(4, 9, length - 25, 12);
                ctx.strokeStyle = '#617171';
                for (let i = 9; i < length - 25; i += 5) {
                    ctx.beginPath();
                    ctx.moveTo(i, 10);
                    ctx.lineTo(i, 20);
                    ctx.stroke();
                }
                ctx.fillStyle = '#a9d8e1';
                ctx.fillRect(length - 18, 10, 7, 10);
            } else {
                ctx.fillStyle = '#263f4c';
                ctx.fillRect(length * .35, 9, length * .35, 12);
                ctx.fillStyle = '#a9d8e1';
                ctx.fillRect(length * .45, 10, length * .15, 10);
                ctx.fillStyle = 'rgba(255,255,255,.35)';
                ctx.fillRect(6, 10, 8, 2);
            }
            ctx.fillStyle = '#fff4af';
            ctx.fillRect(length - 3, 10, 3, 3);
            ctx.fillRect(length - 3, 18, 3, 3);
            ctx.fillStyle = '#f25f4d';
            ctx.fillRect(0, 10, 2, 3);
            ctx.fillRect(0, 18, 2, 3);
            ctx.restore();
        }

        drawFly(ctx, x, y) {
            ctx.fillStyle = '#f2f7e8';
            ctx.beginPath();
            ctx.ellipse(x - 3, y - 2, 4, 2, -.5, 0, Math.PI * 2);
            ctx.ellipse(x + 3, y - 2, 4, 2, .5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#252725';
            ctx.fillRect(x - 1, y - 2, 3, 5);
        }

        drawFrog(ctx, x, y) {
            ctx.save();
            ctx.translate(x, y);
            ctx.strokeStyle = '#265c27';
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-5, 2);
            ctx.lineTo(-10, 7);
            ctx.lineTo(-7, 10);
            ctx.moveTo(5, 2);
            ctx.lineTo(10, 7);
            ctx.lineTo(7, 10);
            ctx.moveTo(-4, -3);
            ctx.lineTo(-10, -5);
            ctx.moveTo(4, -3);
            ctx.lineTo(10, -5);
            ctx.stroke();
            ctx.fillStyle = '#398d32';
            ctx.beginPath();
            ctx.ellipse(0, 1, 7, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#91db4e';
            ctx.beginPath();
            ctx.ellipse(0, 0, 5, 6, 0, 0, Math.PI * 2);
            ctx.arc(-5, -6, 3.5, 0, Math.PI * 2);
            ctx.arc(5, -6, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f6f7ce';
            ctx.beginPath();
            ctx.arc(-5, -6, 2, 0, Math.PI * 2);
            ctx.arc(5, -6, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#172719';
            ctx.beginPath();
            ctx.arc(-5, -6, 1, 0, Math.PI * 2);
            ctx.arc(5, -6, 1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        drawHud(ctx) {
            ctx.fillStyle = 'rgba(21, 17, 8, .9)';
            ctx.fillRect(4, 2, 90, 22);
            ctx.fillStyle = '#f8eb30';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'left';
            ctx.fillText(`LEBEN ${this.lives}`, 10, 18);
            ctx.fillStyle = '#1b2516';
            ctx.fillRect(169, 455, 182, 91);
            ctx.strokeStyle = '#74a852';
            ctx.lineWidth = 3;
            ctx.strokeRect(169, 455, 182, 91);
            ctx.fillStyle = '#f8eb30';
            ctx.font = 'bold 16px Arial';
            ctx.fillText('ZEIT', 180, 475);
            ctx.fillStyle = '#0a1009';
            ctx.fillRect(180, 483, 160, 9);
            ctx.fillStyle = '#70c62c';
            ctx.fillRect(181, 484, 158 * Math.max(0, this.timeLeft) / roundTime, 7);
            ctx.fillStyle = '#f8eb30';
            ctx.fillText(`PUNKTE  ${this.score}`, 180, 515);
            ctx.fillText(`LEVEL  ${this.level} / ${this.totalLevels}`, 180, 536);
        }
    }

    window.FrogJump = FrogJump;
})();
