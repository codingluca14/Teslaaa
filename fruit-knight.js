(() => {
    'use strict';

    const width = 720;
    const height = 480;
    const gravity = 500;
    const fruits = [
        { type: 'apple', color: '#b9251d', light: '#ff9561', flesh: '#fff2ca', juice: '#e44b38' },
        { type: 'orange', color: '#e77b0c', light: '#ffd36e', flesh: '#ffc95a', juice: '#ef8b1c' },
        { type: 'watermelon', color: '#236e30', light: '#a4ce65', flesh: '#e94c4c', juice: '#e74e4a' },
        { type: 'pineapple', color: '#b87b19', light: '#f6d05b', flesh: '#ffe48b', juice: '#eabf29' },
        { type: 'banana', color: '#e8b52f', light: '#fff29d', flesh: '#fff0bd', juice: '#e4c650' }
    ];

    function segmentHitsCircle(x1, y1, x2, y2, x, y, radius) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lengthSquared = dx * dx + dy * dy;
        const projection = lengthSquared ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSquared)) : 0;
        return Math.hypot(x - (x1 + projection * dx), y - (y1 + projection * dy)) <= radius;
    }

    class FruitKnight {
        constructor() {
            this.score = 0;
            this.lives = 3;
            this.finished = false;
            this.objects = [];
            this.fragments = [];
            this.splashes = [];
            this.trail = [];
            this.spawnTimer = .25;
            this.combo = 0;
            this.comboTime = 0;
        }

        beginSwipe() {
            this.combo = 0;
        }

        slice(x1, y1, x2, y2) {
            if (this.finished || (x1 === x2 && y1 === y2)) return;
            this.trail.push({ x1, y1, x2, y2, life: .18 });
            for (const object of this.objects) {
                if (object.cut || !segmentHitsCircle(x1, y1, x2, y2, object.x, object.y, object.radius)) continue;
                object.cut = true;
                if (object.bomb) {
                    this.lives -= 1;
                    this.combo = 0;
                    if (this.lives <= 0) {
                        this.finished = true;
                        break;
                    }
                } else {
                    this.score += 1;
                    this.combo += 1;
                    this.addSplash(object);
                    if (this.combo >= 3) {
                        this.score += 1;
                        this.comboTime = 1;
                    }
                    for (const side of [-1, 1]) {
                        this.fragments.push({
                            x: object.x, y: object.y, vx: object.vx + side * 75,
                            vy: object.vy - 40, radius: object.radius, fruit: object.fruit, side, life: .8
                        });
                    }
                }
            }
            this.objects = this.objects.filter(object => !object.cut);
        }

        addSplash(object) {
            const points = Array.from({ length: 16 }, (_, index) => {
                const angle = index * Math.PI * 2 / 16;
                const distance = object.radius * (.65 + Math.random() * .55);
                return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
            });
            const droplets = Array.from({ length: 8 }, () => {
                const angle = Math.random() * Math.PI * 2;
                const speed = 35 + Math.random() * 110;
                return {
                    x: 0, y: 0, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                    radius: 2 + Math.random() * 4, life: .45 + Math.random() * .35
                };
            });
            this.splashes.push({
                x: object.x, y: object.y, color: object.fruit.juice || object.fruit.flesh,
                points, droplets, life: 4
            });
            if (this.splashes.length > 18) this.splashes.shift();
        }

        spawnWave() {
            const count = 1 + Math.floor(Math.random() * 3);
            const origin = 100 + Math.random() * (width - 200);
            for (let i = 0; i < count; i += 1) {
                const x = Math.max(40, Math.min(width - 40, origin + (i - (count - 1) / 2) * 70));
                const bomb = i > 0 && Math.random() < .25;
                this.objects.push({
                    x, y: height + 35, vx: (width / 2 - x) * .22 + (Math.random() - .5) * 55,
                    vy: -590 - Math.random() * 100, radius: bomb ? 27 : 26 + Math.random() * 8,
                    bomb, fruit: fruits[Math.floor(Math.random() * fruits.length)]
                });
            }
        }

        update(delta) {
            if (this.finished) return;
            this.spawnTimer -= delta;
            if (this.spawnTimer <= 0) {
                this.spawnWave();
                this.spawnTimer = Math.max(.55, 1.15 - this.score * .004);
            }
            for (const object of this.objects) {
                object.x += object.vx * delta;
                object.y += object.vy * delta;
                object.vy += gravity * delta;
                if (object.y > height + object.radius && object.vy > 0) {
                    object.cut = true;
                    if (!object.bomb) this.lives -= 1;
                    if (this.lives <= 0) {
                        this.finished = true;
                        break;
                    }
                }
            }
            this.objects = this.objects.filter(object => !object.cut);
            for (const fragment of this.fragments) {
                fragment.x += fragment.vx * delta;
                fragment.y += fragment.vy * delta;
                fragment.vy += gravity * delta;
                fragment.life -= delta;
            }
            this.fragments = this.fragments.filter(fragment => fragment.life > 0);
            for (const splash of this.splashes) {
                splash.life -= delta;
                for (const droplet of splash.droplets) {
                    droplet.x += droplet.vx * delta;
                    droplet.y += droplet.vy * delta;
                    droplet.vy += 180 * delta;
                    droplet.life -= delta;
                }
            }
            this.splashes = this.splashes.filter(splash => splash.life > 0);
            for (const segment of this.trail) segment.life -= delta;
            this.trail = this.trail.filter(segment => segment.life > 0);
            this.comboTime = Math.max(0, this.comboTime - delta);
        }

        draw(ctx) {
            const background = ctx.createLinearGradient(0, 0, width, height);
            background.addColorStop(0, '#d4a778');
            background.addColorStop(.5, '#f2d5a5');
            background.addColorStop(1, '#bb8357');
            ctx.fillStyle = background;
            ctx.fillRect(0, 0, width, height);
            ctx.fillStyle = 'rgba(107, 57, 34, .08)';
            for (let i = 0; i < 180; i += 1) {
                const x = (i * 197 + 31) % width;
                const y = (i * 113 + 17) % height;
                ctx.fillRect(x, y, 2 + i % 4, 1 + i % 3);
            }
            for (const splash of this.splashes) this.drawSplash(ctx, splash);
            for (const object of this.objects) {
                if (object.bomb) this.drawBomb(ctx, object);
                else this.drawFruit(ctx, object);
            }
            for (const fragment of this.fragments) {
                this.drawFragment(ctx, fragment);
            }
            ctx.lineCap = 'round';
            for (const segment of this.trail) {
                ctx.strokeStyle = `rgba(255, 255, 245, ${Math.min(1, segment.life / .18)})`;
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(segment.x1, segment.y1);
                ctx.lineTo(segment.x2, segment.y2);
                ctx.stroke();
            }
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'left';
            ctx.fillStyle = '#4b2d1f';
            ctx.fillText(`PUNKTE ${this.score}`, 20, 34);
            ctx.textAlign = 'right';
            ctx.fillText(`LEBEN ${this.lives}`, width - 20, 34);
            if (this.comboTime > 0) {
                ctx.textAlign = 'center';
                ctx.fillStyle = '#78431c';
                ctx.font = 'bold 22px Arial';
                ctx.fillText(`${this.combo} FRÜCHTE · COMBO!`, width / 2, 70);
            }
        }

        drawSplash(ctx, splash) {
            ctx.save();
            ctx.translate(splash.x, splash.y);
            ctx.fillStyle = splash.color;
            ctx.globalAlpha = .68 * Math.min(1, splash.life);
            ctx.beginPath();
            splash.points.forEach((point, index) => {
                if (index === 0) ctx.moveTo(point.x, point.y);
                else ctx.lineTo(point.x, point.y);
            });
            ctx.closePath();
            ctx.fill();
            for (const droplet of splash.droplets) {
                if (droplet.life <= 0) continue;
                ctx.beginPath();
                ctx.arc(droplet.x, droplet.y, droplet.radius, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        drawFruit(ctx, object) {
            const { x, y, radius, fruit } = object;
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(radius, radius);
            const skin = ctx.createRadialGradient(-.35, -.45, .05, 0, 0, 1.1);
            skin.addColorStop(0, fruit.light);
            skin.addColorStop(.58, fruit.color);
            skin.addColorStop(1, '#573720');
            ctx.fillStyle = skin;
            ctx.strokeStyle = 'rgba(65, 43, 21, .65)';
            ctx.lineWidth = .035;
            ctx.beginPath();
            if (fruit.type === 'apple') {
                ctx.moveTo(0, -.75);
                ctx.bezierCurveTo(-.65, -1.05, -1, -.55, -.86, .12);
                ctx.bezierCurveTo(-.76, .68, -.42, 1, 0, .8);
                ctx.bezierCurveTo(.42, 1, .76, .68, .86, .12);
                ctx.bezierCurveTo(1, -.55, .65, -1.05, 0, -.75);
            } else if (fruit.type === 'banana') {
                ctx.moveTo(-.9, -.55);
                ctx.bezierCurveTo(-.62, .2, .15, .55, .84, -.36);
                ctx.lineTo(.96, -.2);
                ctx.bezierCurveTo(.52, .92, -.52, .94, -.98, -.4);
            } else if (fruit.type === 'pineapple') {
                ctx.ellipse(0, .15, .67, .82, 0, 0, Math.PI * 2);
            } else {
                ctx.arc(0, 0, .9, 0, Math.PI * 2);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (fruit.type === 'watermelon') {
                ctx.save();
                ctx.clip();
                ctx.strokeStyle = '#194b27';
                ctx.lineWidth = .13;
                for (let offset = -.7; offset <= .7; offset += .35) {
                    ctx.beginPath();
                    ctx.moveTo(offset - .12, -1);
                    ctx.bezierCurveTo(offset + .12, -.5, offset - .15, .15, offset + .1, 1);
                    ctx.stroke();
                }
                ctx.restore();
            } else if (fruit.type === 'pineapple') {
                ctx.save();
                ctx.clip();
                ctx.strokeStyle = 'rgba(97, 63, 17, .7)';
                ctx.lineWidth = .035;
                for (let offset = -2; offset < 2; offset += .28) {
                    ctx.beginPath();
                    ctx.moveTo(offset, -1);
                    ctx.lineTo(offset + 1.3, 1.2);
                    ctx.moveTo(offset, 1.2);
                    ctx.lineTo(offset + 1.3, -1);
                    ctx.stroke();
                }
                ctx.restore();
                ctx.fillStyle = '#4c822f';
                ctx.strokeStyle = '#285321';
                ctx.lineWidth = .04;
                for (const tip of [-.65, -.32, 0, .32, .65]) {
                    ctx.beginPath();
                    ctx.moveTo(-.12, -.53);
                    ctx.quadraticCurveTo(tip * .8, -.85, tip, -1.05);
                    ctx.quadraticCurveTo(tip * .2, -.93, .12, -.53);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }
            } else if (fruit.type === 'orange') {
                ctx.fillStyle = 'rgba(255, 230, 150, .4)';
                for (let i = 0; i < 32; i += 1) {
                    const px = ((i * 37) % 17 - 8) / 10;
                    const py = ((i * 23) % 17 - 8) / 10;
                    if (px * px + py * py < .68) ctx.fillRect(px, py, .035, .035);
                }
            } else if (fruit.type === 'banana') {
                ctx.strokeStyle = '#bd841b';
                ctx.lineWidth = .04;
                ctx.beginPath();
                ctx.moveTo(-.75, -.25);
                ctx.quadraticCurveTo(-.2, .62, .65, -.18);
                ctx.stroke();
                ctx.fillStyle = '#704a25';
                ctx.fillRect(-.98, -.55, .12, .13);
                ctx.fillRect(.82, -.37, .13, .12);
            }
            ctx.fillStyle = 'rgba(255,255,255,.28)';
            ctx.beginPath();
            ctx.ellipse(fruit.type === 'banana' ? -.1 : -.35, fruit.type === 'banana' ? .35 : -.36,
                .21, .1, -.6, 0, Math.PI * 2);
            ctx.fill();
            if (fruit.type === 'apple') {
                ctx.strokeStyle = '#654422';
                ctx.lineWidth = .07;
                ctx.beginPath();
                ctx.moveTo(0, -.75);
                ctx.lineTo(.08, -.99);
                ctx.stroke();
                ctx.fillStyle = '#477631';
                ctx.beginPath();
                ctx.ellipse(.2, -.94, .2, .08, -.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        drawFragment(ctx, fragment) {
            const { fruit, radius, side } = fragment;
            ctx.save();
            ctx.globalAlpha = Math.min(1, fragment.life * 3);
            ctx.translate(fragment.x, fragment.y);
            ctx.rotate(side * .4);
            ctx.scale(radius, radius);
            ctx.fillStyle = fruit.color;
            ctx.beginPath();
            ctx.arc(0, 0, .9, side < 0 ? Math.PI / 2 : -Math.PI / 2,
                side < 0 ? Math.PI * 1.5 : Math.PI / 2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = fruit.type === 'watermelon' ? '#e5f0bc' : fruit.flesh;
            ctx.beginPath();
            ctx.ellipse(side * .08, 0, .27, .8, 0, 0, Math.PI * 2);
            ctx.fill();
            if (fruit.type === 'watermelon') {
                ctx.fillStyle = fruit.flesh;
                ctx.beginPath();
                ctx.ellipse(side * .08, 0, .21, .69, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#38221c';
                for (const seed of [-.35, 0, .35]) {
                    ctx.beginPath();
                    ctx.ellipse(side * .08, seed, .035, .06, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else if (fruit.type === 'orange') {
                ctx.strokeStyle = '#fff1bb';
                ctx.lineWidth = .035;
                for (const position of [-.4, -.2, 0, .2, .4]) {
                    ctx.beginPath();
                    ctx.moveTo(side * .08, 0);
                    ctx.lineTo(side * .2, position);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }

        drawBomb(ctx, object) {
            ctx.save();
            ctx.translate(object.x, object.y);
            ctx.fillStyle = '#263039';
            ctx.strokeStyle = '#c64b37';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, object.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#774a30';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(5, -object.radius + 3);
            ctx.quadraticCurveTo(10, -object.radius - 12, 17, -object.radius - 8);
            ctx.stroke();
            ctx.fillStyle = '#ffe27b';
            ctx.beginPath();
            ctx.arc(18, -object.radius - 9, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    window.FruitKnight = FruitKnight;
})();
