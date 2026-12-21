(() => {
    'use strict';

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const spacing = 80;
    const roadWidth = 12;

    class VideoDriveWorld {
        constructor(delivery = false) {
            this.x = 0;
            this.z = 0;
            this.heading = 0;
            this.speed = 0;
            this.steering = 0;
            this.distance = 0;
            this.time = 0;
            this.delivery = delivery ? {
                onFoot: false,
                player: { x: 0, z: 0, heading: 0 },
                depot: { x: -7, z: -6 },
                carrying: null,
                cargo: { front: 0, rear: 0 },
                hatches: { front: false, rear: false },
                delivered: 0,
                lastTime: 0,
                lastDuration: null
            } : null;
        }

        update(delta, forward, reverse, steering) {
            this.time += delta;
            if (this.delivery && this.delivery.onFoot) {
                const player = this.delivery.player;
                player.heading = (player.heading + steering * 2.2 * delta) % (Math.PI * 2);
                const travel = (Number(forward) - Number(reverse)) * 5 * delta;
                player.x += Math.sin(player.heading) * travel;
                player.z += Math.cos(player.heading) * travel;
                return;
            }
            this.steering += (steering - this.steering) * (1 - Math.exp(-delta * 9));
            if (forward !== reverse) {
                const direction = forward ? 1 : -1;
                this.speed += direction * (this.speed * direction < 0 ? 80 : 42) * delta;
            } else {
                const drag = 6 * delta;
                this.speed = Math.abs(this.speed) <= drag
                    ? 0
                    : this.speed - Math.sign(this.speed) * drag;
            }
            this.speed = clamp(this.speed, -40, 100);
            const travel = this.speed / 3.6 * delta;
            const turn = travel * Math.tan(this.steering * .48) / 3;
            const midHeading = this.heading + turn / 2;
            this.x += Math.sin(midHeading) * travel;
            this.z += Math.cos(midHeading) * travel;
            this.heading = (this.heading + turn) % (Math.PI * 2);
            this.distance += Math.abs(travel);
        }

        camera() {
            return this.delivery && this.delivery.onFoot ? this.delivery.player : this;
        }

        carPoint(side, distance) {
            return {
                x: this.x + side * Math.cos(this.heading) + distance * Math.sin(this.heading),
                z: this.z - side * Math.sin(this.heading) + distance * Math.cos(this.heading)
            };
        }

        deliveryTarget() {
            const houses = [[24, 30], [55, 30], [104, 30], [104, 110], [55, 110], [24, 110]];
            const [x, z] = houses[this.delivery.delivered % houses.length];
            return { x, z: z - 7.5, houseZ: z };
        }

        deliveryAction() {
            const delivery = this.delivery;
            if (!delivery) return null;
            if (!delivery.onFoot) {
                return Math.abs(this.speed) <= 2 ? { kind: 'exit', label: 'Aussteigen' } : null;
            }
            const player = delivery.player;
            const candidates = [];
            const add = (point, kind, label, range = 2.2) => {
                const distance = Math.hypot(player.x - point.x, player.z - point.z);
                if (distance <= range) candidates.push({ kind, label, distance });
            };
            if (!delivery.carrying && delivery.cargo.front + delivery.cargo.rear < 8) {
                add(delivery.depot, 'pickup', 'Geschenk aufnehmen', 2.5);
            }
            if (delivery.carrying === 'cargo') {
                add(this.deliveryTarget(), 'deliver', 'Geschenk abgeben', 2.7);
            }
            add(this, 'car', 'Zum Tesla', 4);
            candidates.sort((a, b) => a.distance - b.distance);
            return candidates[0] || null;
        }

        interact() {
            const action = this.deliveryAction();
            if (!action) return false;
            const delivery = this.delivery;
            if (action.kind === 'exit') {
                const point = this.carPoint(-2.2, 0);
                delivery.player = { ...point, heading: this.heading };
                delivery.onFoot = true;
                this.speed = 0;
            } else if (action.kind === 'pickup') {
                delivery.carrying = 'depot';
            } else if (action.kind === 'deliver') {
                delivery.carrying = null;
                delivery.delivered += 1;
                delivery.lastDuration = this.time - delivery.lastTime;
                delivery.lastTime = this.time;
            }
            return true;
        }

        depotPickup() {
            const delivery = this.delivery;
            if (!delivery || !delivery.onFoot || delivery.carrying
                || delivery.cargo.front + delivery.cargo.rear >= 8
                || Math.hypot(this.x - delivery.depot.x, this.z - delivery.depot.z) > 16) return false;
            delivery.carrying = 'depot';
            return true;
        }

        transferGift(part) {
            const delivery = this.delivery;
            if (!delivery || !delivery.onFoot || !['front', 'rear'].includes(part)
                || !delivery.hatches[part]) return false;
            if (delivery.carrying && delivery.cargo[part] < 4) {
                delivery.cargo[part] += 1;
                delivery.carrying = null;
                return true;
            }
            if (!delivery.carrying && delivery.cargo[part] > 0) {
                delivery.cargo[part] -= 1;
                delivery.carrying = 'cargo';
                return true;
            }
            return false;
        }

        enterVehicle() {
            const delivery = this.delivery;
            if (!delivery || !delivery.onFoot || delivery.carrying
                || delivery.hatches.front || delivery.hatches.rear) return false;
            delivery.onFoot = false;
            return true;
        }

        deliveryObjective() {
            const delivery = this.delivery;
            const total = delivery.cargo.front + delivery.cargo.rear;
            const target = this.deliveryTarget();
            if (delivery.carrying === 'cargo') {
                return { point: target, text: 'Geschenk zur markierten Haustür bringen' };
            }
            if (delivery.carrying === 'depot') {
                return { point: this, text: 'Zum Tesla gehen und das Geschenk verstauen' };
            }
            if (total === 0) {
                if (delivery.onFoot && Math.hypot(delivery.player.x - delivery.depot.x,
                    delivery.player.z - delivery.depot.z) > 12) {
                    return { point: this.carPoint(-2.2, 0), text: 'Einsteigen und zum Depot zurückfahren' };
                }
                return { point: delivery.depot, text: delivery.onFoot
                    ? 'Geschenk am Depot aufnehmen' : 'Am Depot anhalten und aussteigen' };
            }
            if (delivery.onFoot) {
                if (Math.hypot(this.x - target.x, this.z - target.z) < 20) {
                    return { point: this,
                        text: 'Geschenk aus dem Tesla nehmen' };
                }
                return { point: this.carPoint(-2.2, 0), text: 'Einsteigen und zum Haus fahren' };
            }
            return { point: target, text: 'Zum markierten Haus fahren und anhalten' };
        }

        traffic(radius = 180, center = this) {
            const cars = [];
            const interval = 150;
            for (const axis of ['z', 'x']) {
                const roadCenter = axis === 'z' ? center.x : center.z;
                const travelCenter = axis === 'z' ? center.z : center.x;
                const firstRoad = Math.ceil((roadCenter - radius) / spacing);
                const lastRoad = Math.floor((roadCenter + radius) / spacing);
                for (let road = firstRoad; road <= lastRoad; road += 1) {
                    for (const direction of [-1, 1]) {
                        const shift = 38 + direction * this.time * 10;
                        const first = Math.ceil((travelCenter - radius - shift) / interval);
                        const last = Math.floor((travelCenter + radius - shift) / interval);
                        for (let index = first; index <= last; index += 1) {
                            const along = index * interval + shift;
                            const lane = road * spacing + direction * (axis === 'z' ? 3 : -3);
                            cars.push({
                                id: `${axis}:${road}:${direction}:${index}`,
                                x: axis === 'z' ? lane : along,
                                z: axis === 'z' ? along : lane,
                                heading: axis === 'z'
                                    ? (direction === 1 ? 0 : Math.PI)
                                    : direction * Math.PI / 2,
                                shade: Math.abs((road * 7 + index * 3 + direction) % 4)
                            });
                        }
                    }
                }
            }
            return cars;
        }

        wheelBounds(height) {
            return { x: 362, y: height - 207 + 154, rx: 100, ry: 105 };
        }

        draw(context, canvas, cockpit, roadTexture, gift, playerCarImage, playerCarAngleImage) {
            const { width, height } = canvas;
            const horizon = height * .32;
            const focal = width * .66;
            const camera = this.camera();
            const cos = Math.cos(camera.heading);
            const sin = Math.sin(camera.heading);
            const near = this.delivery && this.delivery.onFoot ? .6 : 2;

            const sky = context.createLinearGradient(0, 0, 0, horizon);
            sky.addColorStop(0, '#14233b');
            sky.addColorStop(.55, '#475f76');
            sky.addColorStop(1, '#a3b2ba');
            context.fillStyle = sky;
            context.fillRect(0, 0, width, horizon);
            for (let i = -1; i < 6; i += 1) {
                const x = ((i * 170 - camera.heading * 110) % (width + 170) + width + 170) % (width + 170) - 85;
                context.save();
                context.translate(x, 56 + (i % 3) * 11);
                context.scale(1, .14);
                const cloud = context.createRadialGradient(0, 0, 0, 0, 0, 95);
                cloud.addColorStop(0, 'rgba(230, 237, 238, .12)');
                cloud.addColorStop(1, 'rgba(230, 237, 238, 0)');
                context.fillStyle = cloud;
                context.fillRect(-95, -95, 190, 190);
                context.restore();
            }
            context.fillStyle = '#718590';
            context.beginPath();
            context.moveTo(0, horizon);
            for (let x = 0; x <= width; x += 16) {
                const angle = x / width * 2 + camera.heading;
                const y = horizon - 7 - Math.sin(angle * 4) * 3 - Math.sin(angle * 9) * 2;
                context.lineTo(x, y);
            }
            context.lineTo(width, horizon);
            context.closePath();
            context.fill();
            const snow = context.createLinearGradient(0, horizon, 0, height);
            snow.addColorStop(0, '#a6b4bb');
            snow.addColorStop(1, '#e1e6e5');
            context.fillStyle = snow;
            context.fillRect(0, horizon, width, height - horizon);

            const toCamera = point => {
                const dx = point.x - camera.x;
                const dz = point.z - camera.z;
                return { x: dx * cos - dz * sin, z: dx * sin + dz * cos, y: point.y || 0 };
            };
            const polygon = (points, color) => {
                const input = points.map(toCamera);
                const clipped = [];
                for (let i = 0; i < input.length; i += 1) {
                    const a = input[i];
                    const b = input[(i + 1) % input.length];
                    const aInside = a.z >= near;
                    const bInside = b.z >= near;
                    if (aInside) clipped.push(a);
                    if (aInside !== bInside) {
                        const t = (near - a.z) / (b.z - a.z);
                        clipped.push({
                            x: a.x + (b.x - a.x) * t,
                            y: a.y + (b.y - a.y) * t,
                            z: near
                        });
                    }
                }
                if (clipped.length < 3) return;
                context.beginPath();
                clipped.forEach((point, index) => {
                    const x = width / 2 + focal * point.x / point.z;
                    const y = horizon + focal * (1.7 - point.y) / point.z;
                    if (index === 0) context.moveTo(x, y);
                    else context.lineTo(x, y);
                });
                context.closePath();
                context.fillStyle = color;
                context.fill();
            };
            const texturedPolygon = (points, image) => {
                const vertices = points.map(point => ({ ...toCamera(point), u: point.u, v: point.v }));
                const clipped = [];
                for (let i = 0; i < vertices.length; i += 1) {
                    const a = vertices[i];
                    const b = vertices[(i + 1) % vertices.length];
                    if (a.z >= near) clipped.push(a);
                    if ((a.z >= near) !== (b.z >= near)) {
                        const t = (near - a.z) / (b.z - a.z);
                        clipped.push({
                            x: a.x + (b.x - a.x) * t,
                            y: a.y + (b.y - a.y) * t,
                            z: near,
                            u: a.u + (b.u - a.u) * t,
                            v: a.v + (b.v - a.v) * t
                        });
                    }
                }
                if (clipped.length < 3) return;
                const projected = clipped.map(point => ({
                    x: width / 2 + focal * point.x / point.z,
                    y: horizon + focal * (1.7 - point.y) / point.z,
                    u: point.u,
                    v: point.v
                }));
                for (let i = 1; i < projected.length - 1; i += 1) {
                    const [a, b, c] = [projected[0], projected[i], projected[i + 1]];
                    const determinant = (b.u - a.u) * (c.v - a.v) - (c.u - a.u) * (b.v - a.v);
                    if (Math.abs(determinant) < .001) continue;
                    const xx = ((b.x - a.x) * (c.v - a.v) - (c.x - a.x) * (b.v - a.v)) / determinant;
                    const xy = ((b.y - a.y) * (c.v - a.v) - (c.y - a.y) * (b.v - a.v)) / determinant;
                    const yx = ((c.x - a.x) * (b.u - a.u) - (b.x - a.x) * (c.u - a.u)) / determinant;
                    const yy = ((c.y - a.y) * (b.u - a.u) - (b.y - a.y) * (c.u - a.u)) / determinant;
                    context.save();
                    context.beginPath();
                    context.moveTo(a.x, a.y);
                    context.lineTo(b.x, b.y);
                    context.lineTo(c.x, c.y);
                    context.closePath();
                    context.clip();
                    context.transform(xx, xy, yx, yy, a.x - xx * a.u - yx * a.v, a.y - xy * a.u - yy * a.v);
                    context.drawImage(image, 0, 0);
                    context.restore();
                }
            };
            const rectangle = (x1, z1, x2, z2, color) => polygon([
                { x: x1, z: z1 }, { x: x2, z: z1 },
                { x: x2, z: z2 }, { x: x1, z: z2 }
            ], color);
            const snowDrift = (x, z, size, color) => polygon([
                { x: x - size, z }, { x: x - size * .6, z: z - size * .3 },
                { x: x + size * .2, z: z - size * .4 }, { x: x + size, z: z - size * .1 },
                { x: x + size * .7, z: z + size * .3 }, { x: x - size * .4, z: z + size * .35 }
            ], color);
            if (!this.asphalt) {
                this.asphalt = canvas.ownerDocument.createElement('canvas');
                this.asphalt.width = 256;
                this.asphalt.height = 256;
                const textureContext = this.asphalt.getContext('2d');
                for (let y = 0; y < 8; y += 1) {
                    for (let x = 0; x < 8; x += 1) {
                        textureContext.drawImage(roadTexture, 350, 775, 88, 88, x * 32, y * 32, 32, 32);
                    }
                }
            }
            const roadTile = points => {
                const vertices = points.map(toCamera);
                if (vertices.some(point => point.z < near) || vertices.every(point => point.z > 120)) return;
                const projected = vertices.map(point => ({
                    x: width / 2 + focal * point.x / point.z,
                    y: horizon + focal * (1.7 - point.y) / point.z
                }));
                if (projected.every(point => point.x < 0) || projected.every(point => point.x > width)
                    || projected.every(point => point.y < horizon) || projected.every(point => point.y > height)) return;
                const triangle = (a, b, c, first) => {
                    context.save();
                    context.beginPath();
                    context.moveTo(a.x, a.y);
                    context.lineTo(b.x, b.y);
                    context.lineTo(c.x, c.y);
                    context.closePath();
                    context.clip();
                    if (first) {
                        context.transform((b.x - a.x) / 128, (b.y - a.y) / 128,
                            (c.x - b.x) / 128, (c.y - b.y) / 128, a.x, a.y);
                    } else {
                        context.transform((b.x - c.x) / 128, (b.y - c.y) / 128,
                            (c.x - a.x) / 128, (c.y - a.y) / 128, a.x, a.y);
                    }
                    context.drawImage(this.asphalt, 0, 0, 128, 128);
                    context.restore();
                };
                context.save();
                context.globalAlpha = .22;
                triangle(projected[0], projected[1], projected[2], true);
                triangle(projected[0], projected[2], projected[3], false);
                context.restore();
            };

            const radius = 280;
            const minX = Math.floor((camera.x - radius) / spacing);
            const maxX = Math.ceil((camera.x + radius) / spacing);
            const minZ = Math.floor((camera.z - radius) / spacing);
            const maxZ = Math.ceil((camera.z + radius) / spacing);
            for (let ix = minX; ix < maxX; ix += 1) {
                for (let iz = minZ; iz < maxZ; iz += 1) {
                    if (Math.abs(ix * spacing + 40 - camera.x) > 160
                        || Math.abs(iz * spacing + 40 - camera.z) > 160) continue;
                    const x = ix * spacing;
                    const z = iz * spacing;
                    snowDrift(x + 35, z + 15, 13, 'rgba(242,248,247,.28)');
                    snowDrift(x + 59, z + 49, 11, 'rgba(118,146,157,.12)');
                    snowDrift(x + 25, z + 69, 12, 'rgba(245,249,247,.3)');
                    snowDrift(x + 50, z + 71, 7, 'rgba(127,153,163,.1)');
                }
            }
            for (let ix = Math.floor((camera.x - 90) / 14); ix <= (camera.x + 90) / 14; ix += 1) {
                for (let iz = Math.floor((camera.z - 90) / 14); iz <= (camera.z + 90) / 14; iz += 1) {
                    const x = ix * 14;
                    const z = iz * 14;
                    if (Math.abs(x - Math.round(x / spacing) * spacing) < 15
                        || Math.abs(z - Math.round(z / spacing) * spacing) < 15) continue;
                    const camera = toCamera({ x, z });
                    if (camera.z < near || camera.z > 90 || Math.abs(camera.x) > camera.z * 1.5 + 8) continue;
                    const variation = Math.abs((ix * 17 + iz * 31) % 4);
                    snowDrift(x, z, 3 + variation,
                        variation % 2 ? 'rgba(247,251,249,.35)' : 'rgba(112,143,156,.16)');
                }
            }
            for (let i = minX; i <= maxX; i += 1) {
                const x = i * spacing;
                rectangle(x - roadWidth / 2 - 1.1, camera.z - radius,
                    x + roadWidth / 2 + 1.1, camera.z + radius, '#7b878a');
            }
            for (let i = minZ; i <= maxZ; i += 1) {
                const z = i * spacing;
                rectangle(camera.x - radius, z - roadWidth / 2 - 1.1,
                    camera.x + radius, z + roadWidth / 2 + 1.1, '#7b878a');
            }
            for (let i = minX; i <= maxX; i += 1) {
                const x = i * spacing;
                rectangle(x - roadWidth / 2, camera.z - radius, x + roadWidth / 2, camera.z + radius, '#353e45');
            }
            for (let i = minZ; i <= maxZ; i += 1) {
                const z = i * spacing;
                rectangle(camera.x - radius, z - roadWidth / 2, camera.x + radius, z + roadWidth / 2, '#353e45');
            }
            for (let i = minX; i <= maxX; i += 1) {
                const x = i * spacing;
                for (let z = Math.floor((camera.z - 120) / 12) * 12; z < camera.z + 120; z += 12) {
                    roadTile([{ x: x - 6, z }, { x: x + 6, z },
                        { x: x + 6, z: z + 12 }, { x: x - 6, z: z + 12 }]);
                }
            }
            for (let i = minZ; i <= maxZ; i += 1) {
                const z = i * spacing;
                for (let x = Math.floor((camera.x - 120) / 12) * 12; x < camera.x + 120; x += 12) {
                    roadTile([{ x, z: z - 6 }, { x: x + 12, z: z - 6 },
                        { x: x + 12, z: z + 6 }, { x, z: z + 6 }]);
                }
            }
            for (let i = minX; i <= maxX; i += 1) {
                const x = i * spacing;
                for (let z = Math.floor((camera.z - 120) / 10) * 10; z < camera.z + 120; z += 10) {
                    if (Math.abs(z - Math.round(z / spacing) * spacing) < 10) continue;
                    rectangle(x - .3, z, x - .14, z + 7, '#cbb574');
                    rectangle(x + .14, z, x + .3, z + 7, '#cbb574');
                    rectangle(x - 5.6, z, x - 5.5, z + 9, '#c4cbcc');
                    rectangle(x + 5.5, z, x + 5.6, z + 9, '#c4cbcc');
                    rectangle(x - 7.3, z, x - 6.3, z + 9, '#d3dcdc');
                    rectangle(x + 6.3, z, x + 7.3, z + 9, '#d3dcdc');
                }
            }
            for (let i = minZ; i <= maxZ; i += 1) {
                const z = i * spacing;
                for (let x = Math.floor((camera.x - 120) / 10) * 10; x < camera.x + 120; x += 10) {
                    if (Math.abs(x - Math.round(x / spacing) * spacing) < 10) continue;
                    rectangle(x, z - .3, x + 7, z - .14, '#cbb574');
                    rectangle(x, z + .14, x + 7, z + .3, '#cbb574');
                    rectangle(x, z - 5.6, x + 9, z - 5.5, '#c4cbcc');
                    rectangle(x, z + 5.5, x + 9, z + 5.6, '#c4cbcc');
                    rectangle(x, z - 7.3, x + 9, z - 6.3, '#d3dcdc');
                    rectangle(x, z + 6.3, x + 9, z + 7.3, '#d3dcdc');
                }
            }
            for (let ix = minX; ix <= maxX; ix += 1) {
                for (let iz = minZ; iz <= maxZ; iz += 1) {
                    const x = ix * spacing;
                    const z = iz * spacing;
                    if (Math.abs(x - camera.x) > 120 || Math.abs(z - camera.z) > 120) continue;
                    for (let offset = -5; offset < 5; offset += 2) {
                        for (const side of [-1, 1]) {
                            rectangle(x + offset, z + side * 8 - .65,
                                x + offset + 1, z + side * 8 + .65, '#c6cecb');
                            rectangle(x + side * 8 - .65, z + offset,
                                x + side * 8 + .65, z + offset + 1, '#c6cecb');
                        }
                    }
                }
            }

            const buildings = [];
            for (let ix = minX; ix < maxX; ix += 1) {
                for (let iz = minZ; iz < maxZ; iz += 1) {
                    for (const offset of [24, 55]) {
                        const x = ix * spacing + offset;
                        const z = iz * spacing + 30;
                        const depth = (x - camera.x) * sin + (z - camera.z) * cos;
                        if (depth < -20 || depth > radius) continue;
                        const shade = Math.abs((ix * 31 + iz * 17 + offset) % 3);
                        buildings.push({ x, z, depth, shade });
                    }
                    for (const [treeX, treeZ, variation] of [[15, 57, 0], [42, 61, 1], [66, 59, 2]]) {
                        const x = ix * spacing + treeX;
                        const z = iz * spacing + treeZ;
                        const depth = (x - camera.x) * sin + (z - camera.z) * cos;
                        const shade = Math.abs((ix * 13 + iz * 7 + variation) % 3);
                        if (depth >= -15 && depth <= radius) {
                            buildings.push({ x, z, depth, tree: true, shade });
                        }
                    }
                    const lampX = ix * spacing + 8.5;
                    const lampZ = iz * spacing + 8.5;
                    const lampDepth = (lampX - camera.x) * sin + (lampZ - camera.z) * cos;
                    if (lampDepth >= -10 && lampDepth <= radius) {
                        buildings.push({ x: lampX, z: lampZ, depth: lampDepth, lamp: true });
                    }
                    const signX = ix * spacing - 8.5;
                    const signZ = iz * spacing + 8.5;
                    const signDepth = (signX - camera.x) * sin + (signZ - camera.z) * cos;
                    if (signDepth >= -5 && signDepth <= 140) {
                        buildings.push({ x: signX, z: signZ, depth: signDepth, sign: true });
                    }
                }
            }
            for (const car of this.traffic(180, camera)) {
                const depth = (car.x - camera.x) * sin + (car.z - camera.z) * cos;
                if (depth >= -5 && depth <= 180) buildings.push({ ...car, depth, car: true });
            }
            if (this.delivery && this.delivery.onFoot) {
                const depth = (this.x - camera.x) * sin + (this.z - camera.z) * cos;
                buildings.push({ x: this.x, z: this.z, depth, heading: this.heading, shade: 0,
                    car: true, playerCar: true });
            }
            if (this.delivery) {
                const depot = this.delivery.depot;
                const depth = (depot.x - camera.x) * sin + (depot.z - camera.z) * cos;
                if (depth >= -5 && depth <= 180) buildings.push({ ...depot, depth, depot: true });
            }
            for (const object of buildings) {
                if (object.depth < near || object.depth > 150) continue;
                const shadow = object.car || object.depot ? 1.8 : object.tree ? 3 : object.lamp || object.sign ? .7 : 9;
                rectangle(object.x - shadow, object.z - shadow * .6,
                    object.x + shadow * 1.4, object.z + shadow * .8, 'rgba(58,72,80,.11)');
            }
            buildings.sort((a, b) => b.depth - a.depth);
            for (const building of buildings) {
                context.globalAlpha = clamp(1 - Math.max(building.depth - 90, 0) / 400, .58, 1);
                const billboard = (points, color) => polygon(points.map(([offset, y]) => ({
                    x: building.x + offset * cos,
                    z: building.z - offset * sin,
                    y
                })), color);
                if (building.depot) {
                    const projected = toCamera(building);
                    if (projected.z >= near) {
                        const size = focal * 1.35 / projected.z;
                        const screenX = width / 2 + focal * projected.x / projected.z;
                        const screenY = horizon + focal * 1.7 / projected.z;
                        context.drawImage(gift, screenX - size, screenY - size * 1.3, size, size * 1.3);
                        context.drawImage(gift, screenX, screenY - size * 1.3, size, size * 1.3);
                    }
                    continue;
                }
                if (building.sign) {
                    billboard([[-.1, 0], [.1, 0], [.1, 3], [-.1, 3]], '#58676b');
                    billboard([[-.85, 2.4], [-.6, 2.15], [.6, 2.15], [.85, 2.4],
                        [.85, 3.2], [.6, 3.45], [-.6, 3.45], [-.85, 3.2]], '#ebe8de');
                    billboard([[-.75, 2.44], [-.55, 2.25], [.55, 2.25], [.75, 2.44],
                        [.75, 3.16], [.55, 3.35], [-.55, 3.35], [-.75, 3.16]], '#b82726');
                    const signCamera = toCamera(building);
                    if (signCamera.z >= near) {
                        context.save();
                        context.fillStyle = '#fff';
                        context.textAlign = 'center';
                        context.textBaseline = 'middle';
                        context.font = `bold ${Math.max(1, focal * .38 / signCamera.z)}px Arial, sans-serif`;
                        context.fillText('STOP', width / 2 + focal * signCamera.x / signCamera.z,
                            horizon + focal * (1.7 - 2.8) / signCamera.z, focal * 1.35 / signCamera.z);
                        context.restore();
                    }
                    continue;
                }
                if (building.lamp) {
                    billboard([[-.16, 0], [.16, 0], [.12, 10], [-.12, 10]], '#535f64');
                    billboard([[-.12, 9.8], [2, 9.8], [2, 10.1], [-.12, 10.1]], '#606d72');
                    billboard([[1.25, 9.5], [2.05, 9.5], [2, 9.8], [1.3, 9.8]], '#e6d9aa');
                    continue;
                }
                if (building.car) {
                    const c = Math.cos(building.heading);
                    const s = Math.sin(building.heading);
                    const carPolygon = (points, color) => polygon(points.map(([x, y, z]) => ({
                        x: building.x + x * c + z * s,
                        y,
                        z: building.z - x * s + z * c
                    })), color);
                    const localX = (camera.x - building.x) * c - (camera.z - building.z) * s;
                    const localZ = (camera.x - building.x) * s + (camera.z - building.z) * c;
                    const side = localX < 0 ? -1 : 1;
                    const end = localZ < 0 ? -1 : 1;
                    const body = ['#e1e5e3', '#a52e32', '#718998', '#49545e'][building.shade];
                    if (building.playerCar && localZ > Math.abs(localX) * 1.25 && building.depth >= near) {
                        const projected = toCamera(building);
                        const scale = focal / projected.z;
                        const sideRatio = Math.abs(localX) / Math.hypot(localX, localZ);
                        const carWidth = (2.2 + 2.8 * sideRatio) * scale;
                        const carHeight = 1.75 * scale;
                        const screenX = width / 2 + projected.x * scale;
                        const screenY = horizon + 1.7 * scale;
                        const frontIsRight = Math.sin(building.heading - camera.heading) >= 0;
                        context.save();
                        context.translate(screenX, screenY);
                        if (!frontIsRight) context.scale(-1, 1);
                        context.drawImage(playerCarAngleImage, -carWidth / 2, -carHeight, carWidth, carHeight);
                        context.restore();
                        if (this.delivery.hatches.front || this.delivery.hatches.rear) {
                            context.fillStyle = '#fff';
                            context.textAlign = 'center';
                            context.font = 'bold 11px Inter, sans-serif';
                            context.fillText(this.delivery.hatches.front ? 'FRUNK OFFEN' : 'KOFFERRAUM OFFEN',
                                screenX, screenY - carHeight - 8);
                        }
                        continue;
                    }
                    if (building.playerCar) {
                        for (const [part, hatchEnd] of [['front', 1], ['rear', -1]]) {
                            if (!this.delivery.hatches[part]) continue;
                            carPolygon([[-.8, .9, hatchEnd * 1.25], [.8, .9, hatchEnd * 1.25],
                                [.8, 1.55, hatchEnd * 2.1], [-.8, 1.55, hatchEnd * 2.1]], '#c7d2d3');
                        }
                    }
                    if (building.playerCar) {
                        const texturePoint = (u, v) => {
                            const x = side * 1.04;
                            const z = 2.4 - u * 4.8;
                            return {
                                x: building.x + x * c + z * s,
                                y: (1 - v) * 2.05,
                                z: building.z - x * s + z * c,
                                u: u * playerCarImage.width,
                                v: v * playerCarImage.height
                            };
                        };
                        for (let column = 0; column < 8; column += 1) {
                            for (let row = 0; row < 3; row += 1) {
                                const u1 = column / 8;
                                const u2 = (column + 1) / 8;
                                const v1 = row / 3;
                                const v2 = (row + 1) / 3;
                                texturedPolygon([texturePoint(u1, v1), texturePoint(u2, v1),
                                    texturePoint(u2, v2), texturePoint(u1, v2)], playerCarImage);
                            }
                        }
                    } else {
                        carPolygon([[-1, .32, -2.3], [1, .32, -2.3], [1, .32, 2.3], [-1, .32, 2.3]],
                            '#242e32');
                        carPolygon([[side, .35, -2.3], [side, .35, 2.3], [side, .9, 2.2],
                            [side, 1.05, 1.15], [side * .85, 1.58, .55],
                            [side * .85, 1.58, -.65], [side, 1.02, -1.5], [side, .9, -2.25]], body);
                        carPolygon([[side * 1.01, 1.03, -1.3], [side * 1.01, 1.03, 1.05],
                            [side * .86, 1.5, .5], [side * .86, 1.5, -.6]], '#263d49');
                        carPolygon([[side * 1.02, 1.03, -.08], [side * 1.02, 1.03, .03],
                            [side * .87, 1.5, .03], [side * .87, 1.5, -.08]], '#a4b3b5');
                        for (const wheelZ of [-1.4, 1.4]) {
                            const wheel = [];
                            const hub = [];
                            for (let i = 0; i < 10; i += 1) {
                                const angle = i * Math.PI * 2 / 10;
                                wheel.push([side * 1.03, .4 + Math.sin(angle) * .4, wheelZ + Math.cos(angle) * .4]);
                                hub.push([side * 1.04, .4 + Math.sin(angle) * .2, wheelZ + Math.cos(angle) * .2]);
                            }
                            carPolygon(wheel, '#192225');
                            carPolygon(hub, '#89999d');
                        }
                    }
                    context.save();
                    if (building.playerCar) {
                        const endView = Math.abs(localZ) / (Math.abs(localX) + Math.abs(localZ) || 1);
                        context.globalAlpha *= clamp((endView - .5) * 2.5, 0, 1);
                    }
                    carPolygon([[-.86, .32, end * 2.25], [-.7, .23, end * 2.25],
                        [.7, .23, end * 2.25], [.86, .32, end * 2.25],
                        [.92, .75, end * 2.25], [.75, .88, end * 2.25],
                        [-.75, .88, end * 2.25], [-.92, .75, end * 2.25]], body);
                    carPolygon([[-.85, 1.03, end * 1.35], [.85, 1.03, end * 1.35],
                        [.75, 1.53, end * .6], [-.75, 1.53, end * .6]], '#2b414c');
                    carPolygon([[-.76, 1.55, -.62], [.76, 1.55, -.62],
                        [.76, 1.55, .55], [-.76, 1.55, .55]], '#293c45');
                    for (const lightSide of [-1, 1]) {
                        carPolygon([[lightSide * .42, .69, end * 2.31], [lightSide * .9, .69, end * 2.31],
                            [lightSide * .9, .82, end * 2.31], [lightSide * .42, .82, end * 2.31]],
                        end > 0 ? '#f0f3db' : '#c84643');
                    }
                    context.restore();
                    continue;
                }
                if (building.tree) {
                    const treeScale = .85 + building.shade * .13;
                    const branch = (points, color) => billboard(
                        points.map(([x, y]) => [x * treeScale, y * treeScale]), color);
                    branch([[-.5, 0], [.5, 0], [.35, 7], [-.35, 7]], '#67574a');
                    branch([[-.17, 0], [.17, 0], [.13, 6], [-.13, 6]], '#87796a');
                    branch([[-5, 3], [-3.8, 3.8], [-4.3, 4.1], [-2.9, 5.2],
                        [-3.3, 5.5], [-1.7, 6.9], [0, 9.5], [1.9, 6.8],
                        [3.2, 5.5], [2.9, 5.1], [4.3, 4.1], [3.8, 3.8], [5, 3],
                        [2.9, 3.3], [1.2, 3], [0, 3.4], [-1.8, 3.1], [-3.2, 3.4]], '#263f3b');
                    branch([[-4.1, 5.3], [-3, 6.2], [-3.4, 6.5], [-2, 7.7],
                        [-2.4, 8], [0, 11.6], [2.3, 8], [2, 7.7], [3.4, 6.5],
                        [3, 6.2], [4.1, 5.3], [2, 5.6], [0, 5.3], [-2, 5.6]], '#34534a');
                    branch([[-3, 8], [-2.1, 8.9], [-2.4, 9.2], [-1.2, 10.3],
                        [0, 14], [1.2, 10.3], [2.4, 9.2], [2.1, 8.9],
                        [3, 8], [1.4, 8.3], [0, 8], [-1.5, 8.3]], '#406055');
                    branch([[-2.8, 4], [-1.9, 4.7], [-.7, 4.5], [-1.1, 4.2]], '#557365');
                    branch([[.5, 4.4], [1.5, 4.8], [3, 4], [1.8, 4.3]], '#557365');
                    branch([[-2.3, 6.7], [-1.3, 7.3], [-.3, 7.1], [-1, 6.8]], '#608076');
                    branch([[.5, 7], [1.4, 7.3], [2.4, 6.7], [1.2, 6.9]], '#608076');
                    branch([[-1.3, 9.7], [-.6, 10.2], [0, 10], [-.7, 9.8]], '#66877b');
                    branch([[-4.4, 3.5], [-3.1, 4.4], [-1.8, 4.1], [-.5, 4.5],
                        [.7, 4.2], [1.8, 4.5], [4.4, 3.5], [3.2, 3.7], [1.4, 3.6],
                        [0, 3.8], [-1.5, 3.6], [-3.2, 3.8]], '#d2e0df');
                    branch([[-3.6, 5.8], [-2.6, 6.5], [-1.5, 6.3], [0, 6.8],
                        [1.4, 6.3], [2.7, 6.5], [3.6, 5.8], [2.3, 6],
                        [1, 5.9], [0, 6.1], [-1.4, 5.9], [-2.7, 6.1]], '#dce7e5');
                    branch([[-2.5, 8.5], [-1.6, 9.3], [-.7, 9.1], [0, 9.6],
                        [.9, 9.1], [1.7, 9.3], [2.5, 8.5], [1, 8.7], [0, 8.6],
                        [-1.2, 8.7]], '#d9e5e3');
                    branch([[-1.1, 11.4], [0, 14], [1.1, 11.4], [0, 11.8]], '#e4eeeb');
                    continue;
                }
                const { x, z, shade } = building;
                const halfWidth = 6.8 + shade * .8;
                const wallHeight = 7.6 + shade * .5;
                const left = x - halfWidth;
                const right = x + halfWidth;
                const front = z - 6.5;
                const back = z + 6.5;
                const wall = ['#aab0ad', '#b5a99b', '#8e9da2'][shade];
                const facingZ = camera.z < z ? front : back;
                const facingX = camera.x < x ? left : right;
                polygon([{ x: facingX, z: front }, { x: facingX, z: back },
                    { x: facingX, y: wallHeight, z: back }, { x: facingX, y: wallHeight, z: front }], '#788990');
                if (building.depth < 130) {
                    for (let siding = 1.1; siding < wallHeight; siding += .9) {
                        polygon([{ x: facingX, y: siding, z: front }, { x: facingX, y: siding, z: back },
                            { x: facingX, y: siding + .035, z: back },
                            { x: facingX, y: siding + .035, z: front }], 'rgba(49,67,72,.25)');
                    }
                    for (const offset of [-3, 3]) {
                        for (const bottom of [2.1, 5.1]) {
                            polygon([{ x: facingX, y: bottom, z: z + offset - 1.15 },
                                { x: facingX, y: bottom, z: z + offset + 1.15 },
                                { x: facingX, y: bottom + 1.8, z: z + offset + 1.15 },
                                { x: facingX, y: bottom + 1.8, z: z + offset - 1.15 }], '#cbd7d4');
                            polygon([{ x: facingX, y: bottom + .18, z: z + offset - .97 },
                                { x: facingX, y: bottom + .18, z: z + offset + .97 },
                                { x: facingX, y: bottom + 1.62, z: z + offset + .97 },
                                { x: facingX, y: bottom + 1.62, z: z + offset - .97 }], '#4c6874');
                            polygon([{ x: facingX, y: bottom + .18, z: z + offset - .05 },
                                { x: facingX, y: bottom + .18, z: z + offset + .05 },
                                { x: facingX, y: bottom + 1.62, z: z + offset + .05 },
                                { x: facingX, y: bottom + 1.62, z: z + offset - .05 }], '#cbd7d4');
                        }
                    }
                }
                polygon([{ x: left, z: facingZ }, { x: right, z: facingZ },
                    { x: right, y: wallHeight, z: facingZ }, { x: left, y: wallHeight, z: facingZ }], wall);
                if (building.depth < 130) {
                    for (let siding = 1.1; siding < wallHeight; siding += .9) {
                        polygon([{ x: left, y: siding, z: facingZ }, { x: right, y: siding, z: facingZ },
                            { x: right, y: siding + .035, z: facingZ },
                            { x: left, y: siding + .035, z: facingZ }], 'rgba(77,88,88,.23)');
                    }
                }
                polygon([{ x: left, z: facingZ }, { x: right, z: facingZ },
                    { x: right, y: .65, z: facingZ }, { x: left, y: .65, z: facingZ }], '#778589');
                for (const offset of [-3.6, 3.6]) {
                    for (const bottom of [2.1, 5.1]) {
                        polygon([{ x: x + offset - 1.25, y: bottom, z: facingZ },
                            { x: x + offset + 1.25, y: bottom, z: facingZ },
                            { x: x + offset + 1.25, y: bottom + 1.8, z: facingZ },
                            { x: x + offset - 1.25, y: bottom + 1.8, z: facingZ }], '#d2dbd8');
                        polygon([{ x: x + offset - 1.05, y: bottom + .2, z: facingZ },
                            { x: x + offset + 1.05, y: bottom + .2, z: facingZ },
                            { x: x + offset + 1.05, y: bottom + 1.6, z: facingZ },
                            { x: x + offset - 1.05, y: bottom + 1.6, z: facingZ }], '#536b76');
                        polygon([{ x: x + offset - .06, y: bottom + .2, z: facingZ },
                            { x: x + offset + .06, y: bottom + .2, z: facingZ },
                            { x: x + offset + .06, y: bottom + 1.6, z: facingZ },
                            { x: x + offset - .06, y: bottom + 1.6, z: facingZ }], '#ccd4d2');
                        polygon([{ x: x + offset - 1.05, y: bottom + .82, z: facingZ },
                            { x: x + offset + 1.05, y: bottom + .82, z: facingZ },
                            { x: x + offset + 1.05, y: bottom + .92, z: facingZ },
                            { x: x + offset - 1.05, y: bottom + .92, z: facingZ }], '#ccd4d2');
                        polygon([{ x: x + offset - 1.4, y: bottom - .08, z: facingZ },
                            { x: x + offset + 1.4, y: bottom - .08, z: facingZ },
                            { x: x + offset + 1.4, y: bottom + .09, z: facingZ },
                            { x: x + offset - 1.4, y: bottom + .09, z: facingZ }], '#e3ece9');
                    }
                }
                polygon([{ x: x - 1.2, z: facingZ }, { x: x + 1.2, z: facingZ },
                    { x: x + 1.2, y: 3.2, z: facingZ }, { x: x - 1.2, y: 3.2, z: facingZ }], '#d2d9d4');
                polygon([{ x: x - 1, z: facingZ }, { x: x + 1, z: facingZ },
                    { x: x + 1, y: 3, z: facingZ }, { x: x - 1, y: 3, z: facingZ }], '#53636a');
                polygon([{ x: x + .55, y: 1.4, z: facingZ }, { x: x + .7, y: 1.4, z: facingZ },
                    { x: x + .7, y: 1.55, z: facingZ }, { x: x + .55, y: 1.55, z: facingZ }], '#d8d1b7');
                if (building.depth < 130) {
                    const porchZ = facingZ + (camera.z < z ? -1.2 : 1.2);
                    polygon([{ x: x - 1.6, y: 3.25, z: facingZ },
                        { x: x + 1.6, y: 3.25, z: facingZ },
                        { x: x + 1.6, y: 3.25, z: porchZ },
                        { x: x - 1.6, y: 3.25, z: porchZ }], '#68777a');
                    polygon([{ x: x - 1.6, y: 3.35, z: facingZ },
                        { x: x + 1.6, y: 3.35, z: facingZ },
                        { x: x + 1.6, y: 3.35, z: porchZ },
                        { x: x - 1.6, y: 3.35, z: porchZ }], '#e5eeeb');
                }
                const roofZ = camera.z < z ? front : back;
                const roofX = camera.x < x ? left - 1 : right + 1;
                polygon([{ x: left, y: wallHeight, z: roofZ }, { x: right, y: wallHeight, z: roofZ },
                    { x, y: wallHeight + 3, z: roofZ }], wall);
                polygon([{ x: roofX, y: wallHeight - .25, z: front - 1 },
                    { x: roofX, y: wallHeight - .25, z: back + 1 },
                    { x, y: wallHeight + 3, z: back + 1 },
                    { x, y: wallHeight + 3, z: front - 1 }], '#68777b');
                polygon([{ x: roofX, y: wallHeight + .05, z: front - 1 },
                    { x: roofX, y: wallHeight + .05, z: back + 1 },
                    { x, y: wallHeight + 3.1, z: back + 1 },
                    { x, y: wallHeight + 3.1, z: front - 1 }], '#d9e5e4');
                polygon([{ x: roofX, y: wallHeight + .05, z: front - 1 },
                    { x: roofX, y: wallHeight + .05, z: back + 1 },
                    { x: roofX, y: wallHeight - .2, z: back + 1 },
                    { x: roofX, y: wallHeight - .2, z: front - 1 }], '#f0f5f2');
                if (building.depth < 130) {
                    const chimneyX = x + (roofX - x) * .4;
                    const chimneyZ = z + (camera.z < z ? -2 : 2);
                    const chimneyBase = wallHeight + 1.7;
                    polygon([{ x: chimneyX - .65, y: chimneyBase, z: chimneyZ },
                        { x: chimneyX + .65, y: chimneyBase, z: chimneyZ },
                        { x: chimneyX + .65, y: chimneyBase + 2.2, z: chimneyZ },
                        { x: chimneyX - .65, y: chimneyBase + 2.2, z: chimneyZ }], '#857b72');
                    polygon([{ x: chimneyX - .75, y: chimneyBase + 2.2, z: chimneyZ },
                        { x: chimneyX + .75, y: chimneyBase + 2.2, z: chimneyZ },
                        { x: chimneyX + .75, y: chimneyBase + 2.4, z: chimneyZ },
                        { x: chimneyX - .75, y: chimneyBase + 2.4, z: chimneyZ }], '#e4eeeb');
                    const fenceZ = facingZ + (camera.z < z ? -4 : 4);
                    for (const offset of [-6, -2, 2, 6]) {
                        polygon([{ x: x + offset - .15, z: fenceZ }, { x: x + offset + .15, z: fenceZ },
                            { x: x + offset + .15, y: 1.8, z: fenceZ },
                            { x: x + offset - .15, y: 1.8, z: fenceZ }], '#8f9997');
                    }
                    for (const rail of [.6, 1.4]) {
                        polygon([{ x: x - 6, y: rail, z: fenceZ }, { x: x + 6, y: rail, z: fenceZ },
                            { x: x + 6, y: rail + .12, z: fenceZ },
                            { x: x - 6, y: rail + .12, z: fenceZ }], '#a6b0ad');
                    }
                }
            }
            context.globalAlpha = 1;

            if (this.delivery) {
                const marker = (point, y, label, color) => {
                    const projected = toCamera(point);
                    if (projected.z < near || projected.z > 220) return;
                    const screenX = width / 2 + focal * projected.x / projected.z;
                    if (screenX < 12 || screenX > width - 12) return;
                    const screenY = clamp(horizon + focal * (1.7 - y) / projected.z, 25, height - 35);
                    context.fillStyle = color;
                    context.beginPath();
                    context.moveTo(screenX, screenY + 9);
                    context.lineTo(screenX - 7, screenY);
                    context.lineTo(screenX, screenY - 9);
                    context.lineTo(screenX + 7, screenY);
                    context.closePath();
                    context.fill();
                    context.fillStyle = '#fff';
                    context.textAlign = 'center';
                    context.font = 'bold 12px Inter, sans-serif';
                    context.fillText(label, screenX, screenY - 13);
                };
                const target = this.deliveryTarget();
                marker({ x: target.x, z: target.houseZ }, 13, 'ZIELHAUS', '#f0c967');
                const objective = this.deliveryObjective();
                marker(objective.point, 3.5, 'HIERHIN', '#76ddeb');
            }

            const top = height - 207;
            if (this.delivery && this.delivery.onFoot) {
                if (this.delivery.carrying) {
                    context.drawImage(gift, width - 165, height - 170, 140, 175);
                }
                context.textAlign = 'left';
                return;
            }
            context.drawImage(cockpit, 0, 0, width, height);
            const wheel = this.wheelBounds(height);
            if (Math.abs(this.steering) > .01) {
                context.save();
                context.beginPath();
                context.ellipse(wheel.x, wheel.y, wheel.rx * .7, wheel.ry * .7, 0, 0, Math.PI * 2);
                context.clip();
                context.translate(wheel.x, wheel.y);
                context.scale(wheel.rx, wheel.ry);
                context.rotate(this.steering * .65);
                context.scale(1 / wheel.rx, 1 / wheel.ry);
                context.translate(-wheel.x, -wheel.y);
                context.drawImage(cockpit, 0, 0, width, height);
                context.restore();
            }
            context.fillStyle = '#f1f1ef';
            context.fillRect(453, top + 50, 23, 12);
            context.fillStyle = '#282d30';
            context.textAlign = 'left';
            context.font = '8px Inter, sans-serif';
            context.fillText(String(Math.round(Math.abs(this.speed))), 456, top + 59);

            context.fillStyle = 'rgba(0,0,0,.7)';
            context.fillRect(width - 112, 12, 100, 45);
            context.fillStyle = '#fff';
            context.textAlign = 'right';
            context.font = '28px Inter, sans-serif';
            context.fillText(String(Math.round(Math.abs(this.speed))), width - 25, 41);
            context.font = '9px Inter, sans-serif';
            context.fillText(`${this.speed < -.5 ? 'R · ' : 'D · '}KM/H`, width - 25, 53);
            context.textAlign = 'left';
            context.font = '11px Inter, sans-serif';
            context.fillText(`${Math.floor(this.distance)} M`, 16, height - 14);
        }
    }

    window.VideoDriveWorld = VideoDriveWorld;
})();
