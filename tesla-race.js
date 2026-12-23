(() => {
    'use strict';

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const lapLength = 450;
    const totalDistance = lapLength * 3;
    const pickupSpacing = 120;
    const pickupLanes = [-.58, 0, .58, 0];
    const shellPickupStart = 45;
    const shellPickupLanes = [0, .58, -.58, 0];
    const shellSpeed = 80;
    const shellRange = 150;

    class TeslaRace {
        constructor(vehicle) {
            this.vehicle = vehicle;
            this.distance = 0;
            this.speed = 0;
            this.lane = 0;
            this.steering = 0;
            this.boost = 0;
            this.wiperPhase = 0;
            this.collisionCooldown = 0;
            this.collected = new Set();
            this.collectedShells = new Set();
            this.hasShell = false;
            this.shells = [];
            this.hitMessage = 0;
            this.finished = false;
            this.opponents = [
                { distance: 36, lane: -.55, speed: 34, phase: .4, color: '#ff5269', vehicle: 'tesla' },
                { distance: 24, lane: .55, speed: 35, phase: 1.7, color: '#ffd45d', vehicle: 'tesla' },
                { distance: 12, lane: 0, speed: 36, phase: 3.1, color: '#a78bfa', vehicle: 'tesla' }
            ];
        }

        position() {
            return 1 + this.opponents.filter(car => car.distance >= this.distance).length;
        }

        lap() {
            return Math.min(3, Math.floor(this.distance / lapLength) + 1);
        }

        throwShell() {
            if (!this.hasShell || this.finished) return false;
            this.hasShell = false;
            this.shells.push({ distance: this.distance, lane: this.lane, traveled: 0 });
            return true;
        }

        update(delta, accelerate, brake, steering) {
            this.wiperPhase += delta * 2.2 * Math.PI * 2;
            if (this.finished) return;
            this.steering += (steering - this.steering) * (1 - Math.exp(-delta * 9));
            this.boost = Math.max(0, this.boost - delta);
            this.collisionCooldown = Math.max(0, this.collisionCooldown - delta);
            this.hitMessage = Math.max(0, this.hitMessage - delta);
            const offRoad = Math.abs(this.lane) > 1;
            const maxSpeed = offRoad ? 15 : this.boost > 0 ? 44 : 32;
            if (accelerate && !brake) this.speed += 13 * delta;
            else this.speed -= (brake ? 34 : 8) * delta;
            if (this.speed > maxSpeed) this.speed = Math.max(maxSpeed, this.speed - 20 * delta);
            this.speed = clamp(this.speed, 0, 44);

            const curve = Math.sin(this.distance * Math.PI * 2 / lapLength);
            this.lane = clamp(this.lane + (steering * .75 - curve * .18) * (this.speed / 32) * delta, -1.3, 1.3);
            const previousDistance = this.distance;
            this.distance = Math.min(totalDistance, this.distance + this.speed * delta);

            const previousCars = this.opponents.map(car => ({ distance: car.distance, lane: car.lane }));
            for (const car of this.opponents) {
                const oldGap = car.distance - previousDistance;
                const slowedTime = Math.min(car.stunned || 0, delta);
                car.stunned = Math.max(0, (car.stunned || 0) - delta);
                car.distance = Math.min(totalDistance, car.distance
                    + 8 * slowedTime + car.speed * (delta - slowedTime));
                const laneTarget = clamp(
                    Math.sin(car.distance * .018 + car.phase) * .62,
                    -.95,
                    .95
                );
                car.lane = clamp(car.lane + (laneTarget - car.lane) * delta * .45, -.95, .95);
                const newGap = car.distance - this.distance;
                if (!this.collisionCooldown && Math.abs(car.lane - this.lane) < .28
                    && (Math.abs(newGap) < 4 || oldGap * newGap < 0)) {
                    this.speed *= .38;
                    this.collisionCooldown = 1.8;
                }
            }

            this.shells = this.shells.filter(shell => {
                const previousShellDistance = shell.distance;
                const travel = Math.min(shellSpeed * delta, shellRange - shell.traveled);
                shell.distance += travel;
                shell.traveled += travel;
                let hit = null;
                let earliest = Infinity;
                this.opponents.forEach((car, index) => {
                    if (previousCars[index].distance >= totalDistance) return;
                    const startGap = previousCars[index].distance - previousShellDistance;
                    const endGap = car.distance - shell.distance;
                    if (startGap < 0 || endGap > 0) return;
                    const fraction = startGap / (startGap - endGap || 1);
                    const lane = previousCars[index].lane + (car.lane - previousCars[index].lane) * fraction;
                    if (Math.abs(lane - shell.lane) < .28 && fraction < earliest) {
                        hit = car;
                        earliest = fraction;
                    }
                });
                if (hit) {
                    hit.stunned = 3;
                    this.hitMessage = 1.5;
                    return false;
                }
                return shell.traveled < shellRange && shell.distance < totalDistance;
            });

            const firstPickup = Math.max(0, Math.ceil((previousDistance - 70) / pickupSpacing));
            const lastPickup = Math.floor((this.distance - 70) / pickupSpacing);
            for (let index = firstPickup; index <= lastPickup; index += 1) {
                if (!this.collected.has(index) && Math.abs(this.lane - pickupLanes[index % pickupLanes.length]) < .22) {
                    this.collected.add(index);
                    this.boost = 2.5;
                    this.speed = Math.max(this.speed, 40);
                }
            }
            const firstShell = Math.max(0, Math.ceil((previousDistance - shellPickupStart) / pickupSpacing));
            const lastShell = Math.floor((this.distance - shellPickupStart) / pickupSpacing);
            for (let index = firstShell; index <= lastShell; index += 1) {
                if (!this.hasShell && !this.collectedShells.has(index)
                    && Math.abs(this.lane - shellPickupLanes[index % shellPickupLanes.length]) < .22) {
                    this.collectedShells.add(index);
                    this.hasShell = true;
                }
            }
            this.finished = this.distance >= totalDistance;
        }

        draw(ctx, canvas, cockpit, cybertruckWheel) {
            const width = canvas.width;
            const height = canvas.height;
            const horizon = height * .23;
            const roadBottom = height * .49;
            const viewDistance = 150;
            const roadPoint = distance => {
                const depth = 1 - clamp(distance / viewDistance, 0, 1);
                const y = horizon + Math.pow(depth, 1.65) * (roadBottom - horizon);
                const curve = Math.sin((this.distance + distance) * Math.PI * 2 / lapLength);
                const half = 22 + Math.pow(depth, 1.3) * 315;
                return {
                    x: width / 2 + curve * (1 - depth) * 145 - this.lane * half,
                    y,
                    half,
                    scale: .1 + depth * .55
                };
            };
            const quad = (near, far, from, to, color) => {
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.moveTo(near.x + near.half * from, near.y);
                ctx.lineTo(near.x + near.half * to, near.y);
                ctx.lineTo(far.x + far.half * to, far.y);
                ctx.lineTo(far.x + far.half * from, far.y);
                ctx.closePath();
                ctx.fill();
            };

            const sky = ctx.createLinearGradient(0, 0, 0, horizon);
            sky.addColorStop(0, '#4d9bce');
            sky.addColorStop(1, '#e0f6ff');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, width, horizon);
            ctx.fillStyle = '#d7e9ef';
            ctx.beginPath();
            ctx.moveTo(0, horizon);
            ctx.lineTo(110, 63);
            ctx.lineTo(175, 112);
            ctx.lineTo(290, 49);
            ctx.lineTo(390, 119);
            ctx.lineTo(540, 57);
            ctx.lineTo(width, horizon);
            ctx.fill();
            ctx.fillStyle = '#4d9a74';
            ctx.fillRect(0, horizon, width, height - horizon);

            for (let d = viewDistance; d > 0; d -= 5) {
                const far = roadPoint(d);
                const near = roadPoint(d - 5);
                const stripe = Math.floor((this.distance + d) / 15) % 2 === 0;
                quad(near, far, -1.12, 1.12, stripe ? '#f6f7ee' : '#f06b68');
                quad(near, far, -1, 1, stripe ? '#4a5861' : '#43515a');
                if (stripe) {
                    quad(near, far, -.335, -.315, '#e6ecdf');
                    quad(near, far, .315, .335, '#e6ecdf');
                }
            }

            const objects = [];
            for (const car of this.opponents) {
                const distance = car.distance - this.distance;
                if (distance > 0 && distance < viewDistance && car.distance < totalDistance) {
                    objects.push({ distance, lane: car.lane, car });
                }
            }
            const firstPickup = Math.max(0, Math.ceil((this.distance - 70) / pickupSpacing));
            const lastPickup = Math.floor((Math.min(totalDistance, this.distance + viewDistance) - 70) / pickupSpacing);
            for (let index = firstPickup; index <= lastPickup; index += 1) {
                if (!this.collected.has(index)) {
                    objects.push({ distance: 70 + index * pickupSpacing - this.distance, lane: pickupLanes[index % pickupLanes.length] });
                }
            }
            const firstShell = Math.max(0, Math.ceil((this.distance - shellPickupStart) / pickupSpacing));
            const lastShell = Math.floor((Math.min(totalDistance, this.distance + viewDistance) - shellPickupStart) / pickupSpacing);
            for (let index = firstShell; index <= lastShell; index += 1) {
                if (!this.collectedShells.has(index)) {
                    objects.push({ distance: shellPickupStart + index * pickupSpacing - this.distance,
                        lane: shellPickupLanes[index % shellPickupLanes.length], shell: true });
                }
            }
            for (const shell of this.shells) {
                const distance = shell.distance - this.distance;
                if (distance >= 0 && distance < viewDistance) objects.push({ distance, lane: shell.lane, shell: true });
            }
            objects.sort((a, b) => b.distance - a.distance);
            for (const object of objects) {
                const point = roadPoint(object.distance);
                const x = point.x + point.half * object.lane;
                if (object.car) this.drawCar(ctx, x, point.y, point.scale, object.car.color, object.car.vehicle);
                else if (object.shell) this.drawShell(ctx, x, point.y, point.scale);
                else this.drawBoost(ctx, x, point.y, point.scale);
            }

            this.drawCockpit(ctx, canvas, cockpit, cybertruckWheel);

            ctx.fillStyle = 'rgba(10, 25, 38, .78)';
            ctx.fillRect(15, 15, 196, 66);
            ctx.fillRect(width - 135, 15, 120, 66);
            ctx.textAlign = 'left';
            ctx.fillStyle = '#b7e9ff';
            ctx.font = 'bold 12px Arial';
            ctx.fillText(`RUNDE ${this.lap()} / 3`, 27, 35);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 27px Arial';
            ctx.fillText(`${this.position()}. PLATZ`, 27, 65);
            ctx.textAlign = 'right';
            ctx.font = 'bold 26px Arial';
            ctx.fillText(`${Math.round(this.speed * 3.6)}`, width - 27, 48);
            ctx.font = 'bold 11px Arial';
            ctx.fillText('KM/H', width - 27, 67);
            ctx.textAlign = 'center';
            ctx.font = 'bold 13px Arial';
            ctx.fillStyle = this.hasShell ? '#a7ff9a' : '#d3e2e5';
            ctx.fillText(this.hasShell ? 'PANZER BEREIT · Q' : 'PANZER: LEER', width / 2, 65);
            if (this.hitMessage > 0) {
                ctx.fillStyle = '#a7ff9a';
                ctx.fillText('TREFFER!', width / 2, 85);
            }
            if (this.boost > 0) {
                ctx.textAlign = 'center';
                ctx.fillStyle = '#b0f8ff';
                ctx.font = 'bold 20px Arial';
                ctx.fillText('⚡ BOOST!', width / 2, 35);
            } else if (Math.abs(this.lane) > 1) {
                ctx.textAlign = 'center';
                ctx.fillStyle = '#fff5a8';
                ctx.font = 'bold 15px Arial';
                ctx.fillText('ZURÜCK AUF DIE STRECKE!', width / 2, 35);
            }
        }

        drawCockpit(ctx, canvas, cockpit, cybertruckWheel) {
            const { width, height } = canvas;
            if (this.vehicle === 'cybertruck') {
                const top = height * .5;
                const drawnHeight = height * .6;
                const sourceTop = .32;
                const sourceHeight = .68;
                const y = fraction => top + (fraction - sourceTop) / sourceHeight * drawnHeight;
                ctx.save();
                ctx.beginPath();
                ctx.moveTo(0, y(.66));
                for (const [x, position] of [
                    [.05, .56], [.13, .42], [.15, .405], [.28, .38], [.48, .365],
                    [.65, .37], [.8, .4], [.9, .41], [.95, .45], [1, .43]
                ]) ctx.lineTo(x * width, y(position));
                ctx.lineTo(width, height);
                ctx.lineTo(0, height);
                ctx.closePath();
                ctx.clip();
                const drawPart = image => ctx.drawImage(image, 0, image.naturalHeight * sourceTop,
                    image.naturalWidth, image.naturalHeight * sourceHeight, 0, top, width, drawnHeight);
                drawPart(cockpit);
                const pivotX = width * .49;
                const pivotY = y(.38);
                const sweep = Math.sin(this.wiperPhase);
                const angle = -1.78 + sweep * .72;
                const length = width * .34;
                const endX = pivotX + Math.cos(angle) * length;
                const endY = pivotY + Math.sin(angle) * length;
                ctx.save();
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = 'rgba(9, 12, 15, .95)';
                ctx.lineWidth = Math.max(3, width * .006);
                ctx.beginPath();
                ctx.moveTo(pivotX, pivotY);
                ctx.lineTo(pivotX + (endX - pivotX) * .35, pivotY + (endY - pivotY) * .35 - height * .012);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(220, 232, 238, .72)';
                ctx.lineWidth = Math.max(1, width * .003);
                ctx.beginPath();
                ctx.moveTo(pivotX, pivotY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                ctx.restore();
                ctx.save();
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                ctx.strokeStyle = 'rgba(5, 7, 9, .96)';
                ctx.lineWidth = Math.max(7, width * .012);
                ctx.beginPath();
                ctx.moveTo(.05 * width, y(.56));
                for (const [positionX, positionY] of [
                    [.13, .42], [.15, .405], [.28, .38], [.48, .365],
                    [.65, .37], [.8, .4], [.9, .41], [.95, .45]
                ]) ctx.lineTo(positionX * width, y(positionY));
                ctx.stroke();
                ctx.restore();
                ctx.translate(width * .337, y(.85));
                ctx.rotate(this.steering * .4);
                ctx.translate(-width * .337, -y(.85));
                drawPart(cybertruckWheel);
                ctx.restore();
            } else {
                ctx.drawImage(cockpit, 0, 0, width, height);
                const wheelX = width * 362 / 720;
                const wheelY = height * 347 / 400;
                ctx.save();
                ctx.beginPath();
                ctx.ellipse(wheelX, wheelY, width * 70 / 720, height * 73 / 400, 0, 0, Math.PI * 2);
                ctx.clip();
                ctx.translate(wheelX, wheelY);
                ctx.rotate(this.steering * .65);
                ctx.translate(-wheelX, -wheelY);
                ctx.drawImage(cockpit, 0, 0, width, height);
                ctx.restore();
            }
        }

        drawCar(ctx, x, y, scale, color, vehicle) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(scale, scale);
            ctx.fillStyle = 'rgba(0,0,0,.35)';
            ctx.beginPath();
            ctx.ellipse(0, 2, 38, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#17212a';
            ctx.fillRect(-34, -22, 10, 22);
            ctx.fillRect(24, -22, 10, 22);
            ctx.fillStyle = color;
            ctx.beginPath();
            if (vehicle === 'cybertruck') {
                ctx.moveTo(-32, -7);
                ctx.lineTo(-27, -31);
                ctx.lineTo(0, -50);
                ctx.lineTo(27, -31);
                ctx.lineTo(32, -7);
            } else {
                ctx.moveTo(-32, -7);
                if (typeof ctx.quadraticCurveTo === 'function') {
                    ctx.quadraticCurveTo(-31, -30, -21, -37);
                    ctx.quadraticCurveTo(0, -49, 21, -37);
                    ctx.quadraticCurveTo(31, -30, 32, -7);
                } else {
                    ctx.lineTo(-21, -37);
                    ctx.lineTo(0, -49);
                    ctx.lineTo(21, -37);
                    ctx.lineTo(32, -7);
                }
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#213b4d';
            ctx.beginPath();
            ctx.moveTo(-20, -27);
            ctx.lineTo(-15, -36);
            ctx.lineTo(0, vehicle === 'cybertruck' ? -44 : -40);
            ctx.lineTo(15, -36);
            ctx.lineTo(20, -27);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ff5e63';
            ctx.fillRect(-28, -15, 14, 4);
            ctx.fillRect(14, -15, 14, 4);
            ctx.restore();
        }

        drawBoost(ctx, x, y, scale) {
            ctx.save();
            ctx.translate(x, y - 16 * scale);
            ctx.scale(scale, scale);
            ctx.fillStyle = '#61ddf3';
            ctx.strokeStyle = '#e0fdff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.moveTo(2, -13);
            ctx.lineTo(-7, 2);
            ctx.lineTo(0, 2);
            ctx.lineTo(-2, 13);
            ctx.lineTo(8, -3);
            ctx.lineTo(1, -3);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        drawShell(ctx, x, y, scale) {
            ctx.save();
            ctx.translate(x, y - 12 * scale);
            ctx.scale(scale, scale);
            ctx.fillStyle = '#268e43';
            ctx.strokeStyle = '#e2ffcc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-12, -3);
            ctx.lineTo(0, -9);
            ctx.lineTo(12, -3);
            ctx.lineTo(8, 8);
            ctx.lineTo(-8, 8);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }
    }

    window.TeslaRace = TeslaRace;
})();
