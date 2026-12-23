(() => {
    'use strict';

    const canvas = document.getElementById('scene');
    const context = canvas.getContext('2d');
    const doorVideo = document.getElementById('door-video');
    const cybertruckDoorVideo = document.getElementById('cybertruck-door-video');
    const viewer = document.getElementById('viewer');
    const vehiclePicker = document.getElementById('vehicle-picker');
    const speedOutput = document.getElementById('speed');
    const gearOutput = document.getElementById('gear');
    const statusOutput = document.getElementById('drive-status');
    const powerBar = document.getElementById('power-bar');
    const reticle = document.getElementById('reticle');
    const soundButton = document.getElementById('sound');
    const ambienceAudio = document.getElementById('ambience-audio');
    const doorOpenAudio = document.getElementById('door-open-audio');
    const hornAudio = document.getElementById('horn-audio');
    const cybertruckHornAudio = new Audio();
    if (window.cybertruckHornData) cybertruckHornAudio.src = window.cybertruckHornData;
    const cybertruckSeatAudio = new Audio();
    if (window.cybertruckSeatSoundData) cybertruckSeatAudio.src = window.cybertruckSeatSoundData;
    const cybertruckWiperAudio = new Audio('assets/cybertruck-wiper-sound.mp3');
    cybertruckWiperAudio.loop = true;
    cybertruckWiperAudio.preload = 'auto';
    const speedWarningAudio = document.getElementById('speed-warning-audio');
    const outside = document.getElementById('outside');
    const outsideImage = document.getElementById('outside-image');
    const outsideVideo = document.getElementById('outside-video');
    const outsideSnow = document.getElementById('outside-snow');
    const outsideSnowContext = outsideSnow.getContext('2d');
    const outsideStatus = document.getElementById('outside-status');
    const outsideFront = document.getElementById('outside-front');
    const outsideRear = document.getElementById('outside-rear');
    const outsideAction = document.getElementById('outside-action');
    const outsideHotspot = document.getElementById('outside-hotspot');
    const outsideDelivery = document.getElementById('outside-delivery');
    const outsideDeliveryStatus = document.getElementById('outside-delivery-status');
    const outsidePickup = document.getElementById('outside-pickup');
    const outsideTransfer = document.getElementById('outside-transfer');
    const outsideGifts = document.getElementById('outside-gifts');
    const outsideHeldGift = document.getElementById('outside-held-gift');
    const outsideEnter = document.getElementById('enter-car');
    const gameHoverAudio = new Audio();
    gameHoverAudio.src = window.arcadeHoverSoundData;
    if (window.arcadeSoundData) ambienceAudio.src = window.arcadeSoundData;
    const teslaScreen = document.getElementById('tesla-screen');
    const gamePicker = document.getElementById('game-picker');
    const gameStage = document.getElementById('game-stage');
    const gameCanvas = document.getElementById('game-canvas');
    const gameContext = gameCanvas.getContext('2d');
    const driveVideo = document.getElementById('drive-video');
    const driveVideoUrl = driveVideo.src;
    const driveModes = document.getElementById('drive-modes');
    const driveCockpit = new Image();
    driveCockpit.src = 'assets/video-drive-cockpit.png';
    const driveRoadTexture = new Image();
    driveRoadTexture.src = 'assets/outside-front-closed.jpg';
    const driveGift = new Image();
    driveGift.src = 'assets/delivery-gift.png';
    const drivePlayerCar = new Image();
    drivePlayerCar.src = 'assets/video-drive-tesla.png';
    const drivePlayerCarAngle = new Image();
    drivePlayerCarAngle.src = 'assets/video-drive-tesla-angle.png';
    const cybertruckBackground = new Image();
    cybertruckBackground.src = 'assets/cybertruck-cockpit-background.png';
    const cybertruckWheel = new Image();
    cybertruckWheel.src = 'assets/cybertruck-wheel.png';
    const cybertruckDoor = new Image();
    cybertruckDoor.src = 'assets/cybertruck-door-open.jpg';
    const cybertruckPassengerDoor = new Image();
    cybertruckPassengerDoor.src = 'assets/cybertruck-passenger-open.jpg';
    const cybertruckSeatUp = new Image();
    cybertruckSeatUp.src = 'assets/cybertruck-seat-up.jpg';
    const gameOverlay = document.getElementById('game-overlay');
    const frogIntro = document.getElementById('frog-intro');
    const frogTitleScreen = document.getElementById('frog-title-screen');
    const frogInstructions = document.getElementById('frog-instructions');
    const gameScoreOutput = document.getElementById('game-score');
    const deliveryHud = document.getElementById('delivery-hud');
    const deliveryAction = document.getElementById('delivery-action');
    const raceShellAction = document.getElementById('race-shell-action');

    const vehicleViews = Object.fromEntries(Object.entries({
        tesla: [
            { name: 'Cockpit', src: 'assets/tesla-interior.png', rotateWheel: true },
            { name: 'Cockpit nah', src: 'assets/cockpit-close.png' },
            { name: 'Seitensicht', src: 'assets/cockpit-side.png' },
            { name: 'Weitwinkel', src: 'assets/cockpit-wide.png' },
            { name: 'Rückblick', src: 'assets/rear-view.png' }
        ],
        cybertruck: [
            { name: 'Cockpit', src: 'assets/cybertruck-cockpit.png' },
            { name: 'Rückblick', src: 'assets/cybertruck-rear.png' }
        ]
    }).map(([vehicle, entries]) => [vehicle, entries.map(view => {
        const image = new Image();
        image.src = view.src;
        return { ...view, image };
    })]));

    let activeVehicle = 'tesla';
    let views = vehicleViews[activeVehicle];
    let activeView = 0;
    let passengerDoorOpen = false;
    let rearSeatRaised = false;
    let visibleCybertruckDoor = 'driver';

    const state = {
        yaw: 0,
        pitch: 0,
        targetYaw: 0,
        targetPitch: 0,
        zoom: 1,
        targetZoom: 1,
        speed: 1,
        steering: 0,
        wheelAngle: 0,
        distance: 0,
        dragging: false,
        pointerX: 0,
        pointerY: 0,
        doorOpen: false,
        doorProgress: 0,
        doorAnimating: false,
        wiperMode: 0,
        wiperPhase: 0,
        lastTime: performance.now()
    };

    const keys = new Set();
    const particles = [];
    const snowflakes = Array.from({ length: 85 }, () => ({
        x: Math.random(),
        y: Math.random(),
        speed: .035 + Math.random() * .075,
        drift: (Math.random() - .5) * .025,
        radius: .001 + Math.random() * .002,
        alpha: .35 + Math.random() * .55
    }));
    let audioContext;
    let soundEnabled = false;
    let soundMuted = false;
    let speedWarningActive = false;
    let hoveredGameCard = null;
    let activeGame = '';
    let gameRunning = false;
    let gameAnimationFrame = 0;
    let gameLastTime = 0;
    let doorAnimationTimeout = 0;
    let cybertruckDoorAnimation = null;
    let outsideView = 'front';
    const outsideOpenByVehicle = {
        tesla: { front: false, rear: false },
        cybertruck: { front: false, rear: false }
    };
    let outsideOpen = outsideOpenByVehicle.tesla;
    let outsideAnimating = false;
    let deliveryOutside = false;
    let snakeAccumulator = 0;
    let gameState = null;
    let gameSession = 0;
    let videoPlayPending = false;
    let videoSteeringPointer = null;
    let fruitSwipePointer = null;
    let parkingPointer = null;
    let game2048Pointer = null;
    let videoSourcePromise = null;
    let videoSourceReady = false;
    let videoDriveMode = 'delivery';
    const gameKeys = new Set();

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const lerp = (start, end, amount) => start + (end - start) * amount;

    function cybertruckVideoSource(side, direction) {
        if (window.location.protocol === 'file:' && window.cybertruckAnimationData) {
            return `data:video/mp4;base64,${window.cybertruckAnimationData[`${side}-${direction}`]}`;
        }
        return `assets/cybertruck-${side}-${direction}.mp4`;
    }

    function resize() {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(window.innerWidth * pixelRatio);
        canvas.height = Math.round(window.innerHeight * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        outsideSnow.width = canvas.width;
        outsideSnow.height = canvas.height;
        outsideSnowContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    function updateControls(delta) {
        if (!outside.hidden) return;
        if (state.doorAnimating) {
            state.speed = lerp(state.speed, 1, 1 - Math.exp(-delta * 5));
            state.steering = lerp(state.steering, 0, 1 - Math.exp(-delta * 7));
            return;
        }
        const accelerating = keys.has('w') || keys.has('arrowup');
        const braking = keys.has('s') || keys.has('arrowdown') || keys.has(' ');
        const left = keys.has('a') || keys.has('arrowleft');
        const right = keys.has('d') || keys.has('arrowright');

        if (accelerating) {
            state.speed += 31 * delta;
        } else if (braking) {
            state.speed -= 55 * delta;
        } else {
            state.speed -= (1.8 + state.speed * 0.018) * delta;
        }

        state.speed = clamp(state.speed, 1, 160);

        const steeringTarget = (right ? 1 : 0) - (left ? 1 : 0);
        state.steering = lerp(state.steering, steeringTarget, 1 - Math.exp(-delta * 7));

        const moving = state.speed > 0.5;
        state.targetYaw += state.steering * delta * (18 + state.speed * 0.12);
        state.targetYaw = clamp(state.targetYaw, -350, 350);
        state.distance += state.speed * delta / 3.6;

        const displaySpeed = Math.round(state.speed);
        speedOutput.textContent = displaySpeed;
        gearOutput.textContent = braking ? 'B' : moving ? 'D' : 'P';
        statusOutput.textContent = braking
            ? 'Rekuperation'
            : accelerating
                ? 'Beschleunigung'
                : moving
                    ? 'Ausrollen'
                    : 'Bereit zum Fahren';
        powerBar.style.width = `${accelerating ? 85 : braking ? 32 : state.speed / 2}%`;

    }

    function updateCamera(delta) {
        state.yaw = lerp(state.yaw, state.targetYaw, 1 - Math.exp(-delta * 5));
        state.pitch = lerp(state.pitch, state.targetPitch, 1 - Math.exp(-delta * 5));
        state.zoom = lerp(state.zoom, state.targetZoom, 1 - Math.exp(-delta * 8));
        state.doorProgress = lerp(
            state.doorProgress,
            state.doorOpen ? 1 : 0,
            1 - Math.exp(-delta * 5.5)
        );
        state.wheelAngle = lerp(
            state.wheelAngle,
            state.steering * (.16 + Math.min(state.speed / 100, 1) * .12),
            1 - Math.exp(-delta * 10)
        );
    }

    function updateWipers(delta) {
        if (!state.wiperMode) return;
        const frequency = state.wiperMode === 1 ? 1.35 : 2.7;
        state.wiperPhase += delta * frequency * Math.PI * 2;
    }

    function updateWiperButton() {
        const button = document.getElementById('wiper-toggle');
        const label = document.getElementById('wiper-label');
        const visible = activeVehicle === 'cybertruck' && activeView === 0 && !doorViewOpen();
        button.hidden = !visible;
        button.setAttribute('aria-pressed', String(state.wiperMode !== 0));
        button.setAttribute(
            'aria-label',
            state.wiperMode === 0 ? 'Scheibenwischer einschalten'
                : state.wiperMode === 1 ? 'Scheibenwischer auf schnell stellen'
                : 'Scheibenwischer ausschalten'
        );
        label.textContent = state.wiperMode === 0 ? 'Wischer aus'
            : state.wiperMode === 1 ? 'Wischer langsam'
            : 'Wischer schnell';
        updateWiperAudio();
    }

    function doorViewOpen() {
        return state.doorOpen || passengerDoorOpen;
    }

    function toggleWipers() {
        if (activeVehicle !== 'cybertruck') return;
        state.wiperMode = (state.wiperMode + 1) % 3;
        updateWiperButton();
        updateWiperAudio();
    }

    function updateWiperAudio() {
        if (state.wiperMode === 0 || soundMuted || activeVehicle !== 'cybertruck'
            || activeView !== 0 || doorViewOpen()) {
            cybertruckWiperAudio.pause();
            cybertruckWiperAudio.currentTime = 0;
            return;
        }
        cybertruckWiperAudio.playbackRate = state.wiperMode === 1 ? .82 : 1.35;
        cybertruckWiperAudio.play().catch(error => {
            if (error.name === 'AbortError') return;
            statusOutput.textContent = 'Wischerton konnte nicht abgespielt werden';
            console.error('Der Wischerton konnte nicht abgespielt werden:', error);
        });
    }

    function drawCybertruckWipers(context, x, y, drawnWidth, drawnHeight) {
        if (!state.wiperMode) return;
        const pivotX = x + drawnWidth * .49;
        const pivotY = y + drawnHeight * .38;
        const sweep = Math.sin(state.wiperPhase);
        const angle = -1.78 + sweep * .72;
        const length = drawnWidth * .34;
        const endX = pivotX + Math.cos(angle) * length;
        const endY = pivotY + Math.sin(angle) * length;

        context.save();
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.strokeStyle = 'rgba(9, 12, 15, .95)';
        context.lineWidth = Math.max(4, drawnWidth * .006);
        context.beginPath();
        context.moveTo(pivotX, pivotY);
        context.lineTo(pivotX + (endX - pivotX) * .35, pivotY + (endY - pivotY) * .35 - drawnHeight * .015);
        context.lineTo(endX, endY);
        context.stroke();
        context.strokeStyle = 'rgba(220, 232, 238, .72)';
        context.lineWidth = Math.max(2, drawnWidth * .003);
        context.beginPath();
        context.moveTo(pivotX + (endX - pivotX) * .08, pivotY + (endY - pivotY) * .08);
        context.lineTo(endX - (endX - pivotX) * .08, endY - (endY - pivotY) * .08);
        context.stroke();
        context.restore();
    }

    function drawImage(now) {
        const view = views[activeView];
        const doorView = activeVehicle === 'cybertruck' && (state.doorOpen || passengerDoorOpen);
        const wheelView = activeVehicle === 'cybertruck' && activeView === 0 && !doorView;
        const image = doorView ? visibleCybertruckDoor === 'passenger' ? cybertruckPassengerDoor : cybertruckDoor
            : activeVehicle === 'cybertruck' && activeView === 1 && rearSeatRaised ? cybertruckSeatUp
            : wheelView && cybertruckBackground.complete && cybertruckBackground.naturalWidth
                && cybertruckWheel.complete && cybertruckWheel.naturalWidth
                ? cybertruckBackground : view.image;
        if (!image.complete || !image.naturalWidth) return;

        const width = window.innerWidth;
        const height = window.innerHeight;
        const baseScale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * 1.06;
        const scale = baseScale * state.zoom;
        const drawnWidth = image.naturalWidth * scale;
        const drawnHeight = image.naturalHeight * scale;
        const maxPanX = Math.max(0, (drawnWidth - width) * .48);
        const maxPanY = Math.max(0, (drawnHeight - height) * .48);
        const motion = Math.min(state.speed / 160, 1);
        const bob = motion * Math.sin(now * .022) * 1.6;
        const drivingYaw = state.steering * motion * 15;

        const x = width / 2 - drawnWidth / 2 + clamp(state.yaw, -maxPanX, maxPanX) + drivingYaw;
        const y = height / 2 - drawnHeight / 2 + clamp(state.pitch, -maxPanY, maxPanY) + bob;

        context.save();
        context.translate(width / 2, height / 2);
        context.rotate(state.steering * (.004 + motion * .003));
        context.translate(-width / 2, -height / 2);
        context.drawImage(image, x, y, drawnWidth, drawnHeight);

        if (activeVehicle === 'cybertruck') {
            const windows = doorView && visibleCybertruckDoor === 'passenger'
                ? [[[.47, .34], [.68, .15], [.82, .18], [.83, .3], [.68, .42], [.47, .47]]]
                : doorView
                ? [[[0, .2], [.27, .14], [.68, .47], [.66, .55], [.26, .53], [.03, .76]]]
                : activeView === 0
                    ? [[[.02, .19], [.68, .16], [.59, .25], [.76, .25], [.89, .19], [.88, .29], [.72, .36], [.14, .40]]]
                    : rearSeatRaised
                        ? [[[.25, 0], [.5, 0], [.5, .08], [.31, .12]]]
                        : [[[0, 0], [1, 0], [1, .24], [.44, .24], [0, .12]]];
            context.save();
            context.beginPath();
            windows.forEach(polygon => {
                polygon.forEach(([px, py], index) => {
                    if (index === 0) context.moveTo(x + px * drawnWidth, y + py * drawnHeight);
                    else context.lineTo(x + px * drawnWidth, y + py * drawnHeight);
                });
                context.closePath();
            });
            context.clip();
            drawSnow(context, x, y, drawnWidth, drawnHeight);
            if (activeView === 0 && !doorView) drawCybertruckWipers(context, x, y, drawnWidth, drawnHeight);
            context.restore();

            if (activeVehicle === 'cybertruck' && activeView === 0 && !doorView) {
                context.save();
                context.lineJoin = 'round';
                context.lineCap = 'round';
                context.strokeStyle = 'rgba(4, 6, 8, .96)';
                context.lineWidth = Math.max(5, drawnWidth * .007);
                context.beginPath();
                const windshield = windows[0];
                windshield.forEach(([px, py], index) => {
                    if (index === 0) context.moveTo(x + px * drawnWidth, y + py * drawnHeight);
                    else context.lineTo(x + px * drawnWidth, y + py * drawnHeight);
                });
                context.closePath();
                context.stroke();
                context.restore();
            }
        }

        if (wheelView && image === cybertruckBackground) {
            const wheelX = x + image.naturalWidth * .337 * scale;
            const wheelY = y + image.naturalHeight * .85 * scale;
            context.save();
            context.translate(wheelX, wheelY);
            context.rotate(state.wheelAngle);
            context.translate(-wheelX, -wheelY);
            context.drawImage(cybertruckWheel, x, y, drawnWidth, drawnHeight);
            context.restore();
        }

        if (view.rotateWheel) {
            const wheelX = x + image.naturalWidth * .425 * scale;
            const wheelY = y + image.naturalHeight * .79 * scale;
            const wheelRadiusX = image.naturalWidth * .175 * scale;
            const wheelRadiusY = image.naturalHeight * .245 * scale;
            context.save();
            context.beginPath();
            context.ellipse(wheelX, wheelY, wheelRadiusX, wheelRadiusY, 0, 0, Math.PI * 2);
            context.clip();
            context.translate(wheelX, wheelY);
            context.rotate(state.wheelAngle);
            context.translate(-wheelX, -wheelY);
            context.drawImage(image, x, y, drawnWidth, drawnHeight);
            context.restore();
        }

        context.restore();
    }

    function drawSnow(target, x, y, width, height) {
        target.save();
        for (const flake of snowflakes) {
            target.beginPath();
            target.fillStyle = `rgba(235, 248, 255, ${flake.alpha})`;
            target.arc(x + flake.x * width, y + flake.y * height,
                Math.max(.8, flake.radius * width), 0, Math.PI * 2);
            target.fill();
        }
        target.restore();
    }

    function updateSnow(delta) {
        for (const flake of snowflakes) {
            flake.y = (flake.y + flake.speed * delta) % 1;
            flake.x = (flake.x + flake.drift * delta + 1) % 1;
        }
        outsideSnowContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
        if (activeVehicle === 'cybertruck' && !outside.hidden && !deliveryOutside) {
            drawSnow(outsideSnowContext, 0, 0, window.innerWidth, window.innerHeight);
        }
    }

    function spawnParticles(delta) {
        if (state.speed < 18) return;

        const amount = Math.floor((state.speed / 160) * delta * 75);
        for (let index = 0; index < amount; index += 1) {
            const fromLeft = Math.random() < .5;
            particles.push({
                x: fromLeft
                    ? Math.random() * window.innerWidth * .28
                    : window.innerWidth * (.72 + Math.random() * .28),
                y: window.innerHeight * (.12 + Math.random() * .7),
                length: 8 + Math.random() * 28,
                alpha: .07 + Math.random() * .2,
                side: fromLeft ? -1 : 1,
                life: 0
            });
        }
    }

    function drawMotion(delta) {
        context.save();
        context.lineWidth = 1;
        for (let index = particles.length - 1; index >= 0; index -= 1) {
            const particle = particles[index];
            particle.life += delta;
            const velocity = 4 + state.speed * .035;
            particle.y += particle.length * delta * velocity * .25;
            particle.x += particle.side * particle.length * delta * velocity;

            context.strokeStyle = `rgba(170, 220, 255, ${particle.alpha * (1 - particle.life / .7)})`;
            context.beginPath();
            context.moveTo(particle.x, particle.y);
            context.lineTo(
                particle.x + particle.side * particle.length * .8,
                particle.y - particle.length * .25
            );
            context.stroke();

            if (particle.life > .7) particles.splice(index, 1);
        }
        context.restore();
    }

    function drawVignette() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        const gradient = context.createRadialGradient(
            width / 2,
            height * .44,
            Math.min(width, height) * .24,
            width / 2,
            height / 2,
            Math.max(width, height) * .68
        );
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, `rgba(0,0,0,${.28 + state.speed * .0005})`);
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);
    }

    function frame(now) {
        const delta = Math.min((now - state.lastTime) / 1000, .05);
        state.lastTime = now;

        updateControls(delta);
        updateSpeedWarning();
        updateCamera(delta);
        updateWipers(delta);
        spawnParticles(delta);
        updateSnow(delta);

        context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        drawImage(now);
        drawMotion(delta);
        drawVignette();

        requestAnimationFrame(frame);
    }

    function reset() {
        window.clearTimeout(doorAnimationTimeout);
        doorAnimationTimeout = 0;
        cybertruckDoorAnimation = null;
        cybertruckDoorVideo.pause();
        cybertruckDoorVideo.hidden = true;
        cybertruckSeatAudio.pause();
        viewer.classList.remove('cybertruck-door-animating');
        state.targetYaw = 0;
        state.targetPitch = 0;
        state.targetZoom = 1;
        state.speed = 1;
        state.wiperMode = 0;
        state.wiperPhase = 0;
        cybertruckWiperAudio.pause();
        cybertruckWiperAudio.currentTime = 0;
        updateSpeedWarning();
        state.steering = 0;
        state.doorOpen = false;
        passengerDoorOpen = false;
        rearSeatRaised = false;
        state.doorAnimating = false;
        doorVideo.pause();
        doorVideo.currentTime = 0;
        doorVideo.hidden = true;
        keys.clear();
        updateDoorButton();
    }

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            viewer.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    }

    function switchCamera() {
        if (state.doorAnimating) return;
        if (activeVehicle === 'cybertruck' && (state.doorOpen || passengerDoorOpen)) {
            state.doorOpen = false;
            passengerDoorOpen = false;
            updateDoorButton();
        }
        activeView = (activeView + 1) % views.length;
        document.getElementById('camera-label').textContent = views[activeView].name;
        state.targetYaw = 0;
        state.targetPitch = 0;
        state.targetZoom = 1;
        doorVideo.hidden = true;
        doorVideo.pause();
        updateSeatButton();
        updateWiperButton();
    }

    function toggleDoor() {
        if (state.doorAnimating) return;
        if (activeVehicle === 'cybertruck') {
            animateCybertruckPart('driver');
            return;
        }
        state.doorOpen = !state.doorOpen;
        doorVideo.hidden = false;
        if (state.doorOpen) {
            state.doorAnimating = true;
            if (!soundMuted) {
                doorOpenAudio.currentTime = 0;
                doorOpenAudio.play().catch(error => {
                    if (error.name === 'AbortError') return;
                    statusOutput.textContent = 'Türsound konnte nicht abgespielt werden';
                    console.error('Der Türsound konnte nicht abgespielt werden:', error);
                });
            }
            if (doorVideo.duration && doorVideo.currentTime >= doorVideo.duration - .1) {
                doorVideo.currentTime = 0;
            }
            doorVideo.playbackRate = 1;
            const playPromise = doorVideo.play();
            if (playPromise) {
                playPromise.catch(() => finishDoorAnimation());
            }
            doorAnimationTimeout = window.setTimeout(
                finishDoorAnimation,
                doorVideo.duration ? doorVideo.duration * 1000 + 500 : 13000
            );
        } else {
            state.doorAnimating = true;
            doorVideo.pause();
            doorVideo.playbackRate = 1;
            const closeFrame = () => {
                if (!state.doorAnimating) return;
                if (!state.doorOpen && doorVideo.currentTime > .04) {
                    doorVideo.currentTime = Math.max(0, doorVideo.currentTime - 1 / 30);
                    requestAnimationFrame(closeFrame);
                } else {
                    doorVideo.currentTime = 0;
                    finishDoorAnimation();
                }
            };
            requestAnimationFrame(closeFrame);
        }
        updateDoorButton();
    }

    function updateDoorButton() {
        const doorButton = document.getElementById('door');
        const passengerButton = document.getElementById('passenger-door');
        doorButton.disabled = state.doorAnimating;
        passengerButton.disabled = state.doorAnimating;
        viewer.classList.toggle('cybertruck-door-open', activeVehicle === 'cybertruck' && (state.doorOpen || passengerDoorOpen));
        passengerButton.setAttribute('aria-pressed', String(passengerDoorOpen));
        passengerButton.textContent = passengerDoorOpen ? 'Beifahrertür schließen' : 'Beifahrertür öffnen';
        doorButton.setAttribute('aria-pressed', String(state.doorOpen));
        doorButton.setAttribute(
            'aria-label',
            state.doorOpen ? 'Fahrertür schließen' : 'Fahrertür öffnen'
        );
        document.getElementById('door-label').textContent =
            state.doorOpen ? 'Tür schließen' : 'Tür öffnen';
        updateSeatButton();
        updateWiperButton();
    }

    function updateSeatButton() {
        const button = document.getElementById('rear-seat-toggle');
        const rearView = activeVehicle === 'cybertruck' && activeView === 1;
        viewer.classList.toggle('cybertruck-rear-view', rearView);
        button.hidden = !rearView || state.doorOpen || passengerDoorOpen;
        button.disabled = state.doorAnimating;
        button.setAttribute('aria-pressed', String(rearSeatRaised));
        button.textContent = rearSeatRaised ? 'Sitzfläche herunterklappen' : 'Sitzfläche hochklappen';
    }

    function finishDoorAnimation() {
        if (doorAnimationTimeout) {
            window.clearTimeout(doorAnimationTimeout);
            doorAnimationTimeout = 0;
        }
        state.doorAnimating = false;
        doorVideo.pause();
        doorVideo.hidden = true;
        activeView = 0;
        document.getElementById('camera-label').textContent = views[0].name;
        state.targetYaw = 0;
        state.targetPitch = 0;
        state.targetZoom = 1;
        keys.clear();
        statusOutput.textContent = 'Bereit zum Fahren';
        updateDoorButton();
    }

    doorVideo.addEventListener('ended', finishDoorAnimation);

    function animateCybertruckPart(side) {
        if (state.doorAnimating) return;
        const opening = side === 'driver' ? !state.doorOpen
            : side === 'passenger' ? !passengerDoorOpen : !rearSeatRaised;
        const animation = { side, opening };
        cybertruckDoorAnimation = animation;
        state.doorAnimating = true;
        keys.clear();
        viewer.classList.add('cybertruck-door-animating');
        updateDoorButton();
        cybertruckDoorVideo.setAttribute('aria-label', side === 'seat' ? 'Rücksitzanimation' : 'Cybertruck-Türanimation');
        cybertruckDoorVideo.hidden = true;
        cybertruckDoorVideo.src = cybertruckVideoSource(side, opening ? 'opening' : 'closing');
        if (side === 'seat' && !soundMuted) {
            cybertruckSeatAudio.currentTime = 0;
            cybertruckSeatAudio.play().catch(error => {
                if (error.name === 'AbortError') return;
                statusOutput.textContent = 'Sitzsound konnte nicht abgespielt werden';
                console.error('Der Sitzsound konnte nicht abgespielt werden:', error);
            });
        }
        cybertruckDoorVideo.play().catch(error => {
            if (cybertruckDoorAnimation === animation) failCybertruckDoorAnimation(error);
        });
        doorAnimationTimeout = window.setTimeout(() => {
            if (cybertruckDoorAnimation === animation) {
                failCybertruckDoorAnimation(new Error('Zeitüberschreitung bei der Animation'));
            }
        }, 10000);
    }

    function stopCybertruckDoorAnimation() {
        window.clearTimeout(doorAnimationTimeout);
        doorAnimationTimeout = 0;
        cybertruckDoorAnimation = null;
        state.doorAnimating = false;
        cybertruckDoorVideo.pause();
        cybertruckDoorVideo.hidden = true;
        viewer.classList.remove('cybertruck-door-animating');
        updateDoorButton();
    }

    function failCybertruckDoorAnimation(error) {
        if (!cybertruckDoorAnimation) return;
        cybertruckSeatAudio.pause();
        stopCybertruckDoorAnimation();
        statusOutput.textContent = 'Animation konnte nicht abgespielt werden';
        console.error('Die Cybertruck-Animation konnte nicht abgespielt werden:', error);
    }

    cybertruckDoorVideo.addEventListener('playing', () => {
        if (cybertruckDoorAnimation) cybertruckDoorVideo.hidden = false;
    });
    cybertruckDoorVideo.addEventListener('ended', () => {
        if (!cybertruckDoorAnimation) return;
        const { side, opening } = cybertruckDoorAnimation;
        if (side === 'driver') state.doorOpen = opening;
        else if (side === 'passenger') passengerDoorOpen = opening;
        else rearSeatRaised = opening;
        if (side !== 'seat') visibleCybertruckDoor = opening ? side : state.doorOpen ? 'driver' : 'passenger';
        state.targetYaw = 0;
        state.targetPitch = 0;
        state.targetZoom = 1;
        stopCybertruckDoorAnimation();
    });
    cybertruckDoorVideo.addEventListener('error', () => {
        if (cybertruckDoorAnimation) failCybertruckDoorAnimation(cybertruckDoorVideo.error);
    });

    function renderOutside() {
        const cybertruckOutside = activeVehicle === 'cybertruck' && !deliveryOutside;
        const isFront = outsideView === 'front';
        const label = isFront ? 'Frunk' : cybertruckOutside ? 'Ladefläche' : 'Kofferraum';
        const action = `${label} ${outsideOpen[outsideView] ? 'schließen' : 'öffnen'}`;
        outsideImage.src = cybertruckOutside
            ? `assets/cybertruck-${outsideView}-${outsideOpen[outsideView] ? 'open' : 'closed'}.jpg`
            : `assets/outside-${outsideView}-${outsideOpen[outsideView] ? 'open' : 'closed'}.jpg`;
        outsideImage.alt = `${isFront ? 'Vorderseite' : 'Rückseite'} des ${cybertruckOutside ? 'Cybertruck' : 'Tesla'}`;
        outsideStatus.textContent = `${isFront ? 'Vorderseite' : 'Rückseite'}${cybertruckOutside ? ' · Cybertruck' : ''}`;
        outsideFront.setAttribute('aria-pressed', String(isFront));
        outsideRear.setAttribute('aria-pressed', String(!isFront));
        outsideAction.textContent = action;
        outsideHotspot.setAttribute('aria-label', action);
        outsideFront.disabled = outsideAnimating;
        outsideRear.disabled = outsideAnimating;
        outsideAction.disabled = outsideAnimating;
        outsideHotspot.disabled = outsideAnimating;
        outsideDelivery.hidden = !deliveryOutside;
        outsideGifts.hidden = true;
        outsideHeldGift.hidden = true;
        outsideEnter.disabled = false;
        if (deliveryOutside) {
            const delivery = gameState.delivery;
            delivery.hatches.front = outsideOpen.front;
            delivery.hatches.rear = outsideOpen.rear;
            const count = delivery.cargo[outsideView];
            const atDepot = Math.hypot(gameState.x - delivery.depot.x, gameState.z - delivery.depot.z) <= 16;
            outsidePickup.hidden = !atDepot;
            outsidePickup.disabled = outsideAnimating || Boolean(delivery.carrying)
                || delivery.cargo.front + delivery.cargo.rear >= 8;
            outsideTransfer.hidden = !outsideOpen[outsideView];
            outsideTransfer.disabled = outsideAnimating
                || (delivery.carrying ? count >= 4 : count === 0);
            outsideTransfer.textContent = delivery.carrying
                ? `Geschenk in ${label} legen` : `Geschenk aus ${label} nehmen`;
            document.getElementById('outside-walk').disabled = outsideAnimating;
            outsideEnter.disabled = outsideAnimating || Boolean(delivery.carrying)
                || outsideOpen.front || outsideOpen.rear;
            outsideDeliveryStatus.textContent = `Frunk ${delivery.cargo.front}/4 · Kofferraum ${delivery.cargo.rear}/4`
                + (delivery.carrying ? ' · Geschenk in der Hand' : '')
                + (delivery.carrying ? ' · Zum Einsteigen Geschenk abgeben oder verstauen' : '')
                + (outsideOpen.front || outsideOpen.rear ? ' · Vor dem Einsteigen beide Klappen schließen' : '');
            outsideGifts.hidden = !outsideOpen[outsideView] || outsideAnimating || count === 0;
            outsideGifts.querySelectorAll('img').forEach((image, index) => {
                image.hidden = index >= count;
            });
            outsideHeldGift.hidden = !delivery.carrying;
        }
    }

    function openDeliveryOutside() {
        deliveryOutside = true;
        outsideOpen = outsideOpenByVehicle.tesla;
        outsideView = 'front';
        outsideOpen.front = gameState.delivery.hatches.front;
        outsideOpen.rear = gameState.delivery.hatches.rear;
        gameKeys.clear();
        videoSteeringPointer = null;
        outside.hidden = false;
        viewer.classList.add('outside-active');
        renderOutside();
        outsideAction.focus();
    }

    function closeDeliveryOutside() {
        if (outsideAnimating) return;
        outside.hidden = true;
        deliveryOutside = false;
        outsideOpen = outsideOpenByVehicle[activeVehicle];
        viewer.classList.remove('outside-active');
        gameKeys.clear();
        updateDeliveryHud();
        gameState.draw(gameContext, gameCanvas, driveCockpit, driveRoadTexture, driveGift, drivePlayerCar, drivePlayerCarAngle);
        document.getElementById('game-title').focus({ preventScroll: true });
    }

    function exitCar() {
        if (state.doorAnimating || !teslaScreen.hidden) return;
        keys.clear();
        state.speed = 1;
        state.steering = 0;
        updateSpeedWarning();
        outsideView = 'front';
        outside.hidden = false;
        viewer.classList.add('outside-active');
        renderOutside();
        outsideAction.focus();
    }

    function enterCar() {
        if (deliveryOutside) {
            if (outsideAnimating || !gameState.enterVehicle()) {
                outsideDeliveryStatus.textContent = 'Geschenk abgeben oder verstauen und beide Klappen schließen.';
                return;
            }
            closeDeliveryOutside();
            return;
        }
        outsideAnimating = false;
        outsideVideo.pause();
        outsideVideo.hidden = true;
        outside.hidden = true;
        viewer.classList.remove('outside-active');
        keys.clear();
        document.getElementById('exit-car').focus();
    }

    function showOutsideView(view) {
        if (outsideAnimating) return;
        outsideView = view;
        renderOutside();
    }

    function outsideAnimationFailed(error) {
        if (outside.hidden || !outsideAnimating) return;
        outsideAnimating = false;
        outsideVideo.pause();
        outsideVideo.hidden = true;
        renderOutside();
        outsideStatus.textContent = 'Animation konnte nicht abgespielt werden';
        console.error('Die Außenanimation konnte nicht abgespielt werden:', error);
    }

    function toggleOutsideHatch() {
        if (outsideAnimating) return;
        outsideAnimating = true;
        const direction = outsideOpen[outsideView] ? 'closing' : 'opening';
        outsideVideo.hidden = true;
        const prefix = activeVehicle === 'cybertruck' && !deliveryOutside ? 'cybertruck' : 'outside';
        outsideVideo.src = prefix === 'cybertruck'
            ? cybertruckVideoSource(outsideView, direction)
            : `assets/outside-${outsideView}-${direction}.mp4`;
        renderOutside();
        outsideVideo.play().catch(error => {
            if (error.name !== 'AbortError') outsideAnimationFailed(error);
        });
    }

    outsideVideo.addEventListener('playing', () => {
        if (!outside.hidden && outsideAnimating) outsideVideo.hidden = false;
    });
    outsideVideo.addEventListener('ended', () => {
        if (outside.hidden || !outsideAnimating) return;
        outsideOpen[outsideView] = !outsideOpen[outsideView];
        outsideAnimating = false;
        renderOutside();
        outsideVideo.hidden = true;
        outsideAction.focus();
    });
    outsideVideo.addEventListener('error', () => {
        outsideAnimationFailed(outsideVideo.error);
    });
    outsideImage.addEventListener('error', () => {
        outsideStatus.textContent = 'Außenansicht konnte nicht geladen werden';
        console.error(`Die Außenansicht konnte nicht geladen werden: ${outsideImage.src}`);
    });


    async function enableSound() {
        try {
            if (!audioContext) {
                audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            const playback = ambienceAudio.play();
            await Promise.all([playback, audioContext.resume()]);
        } catch (error) {
            ambienceAudio.pause();
            ambienceAudio.currentTime = 0;
            statusOutput.textContent = 'Sound konnte nicht gestartet werden';
            console.error('Die Audio-Datei konnte nicht abgespielt werden:', error);
            return;
        }
        soundMuted = false;
        soundEnabled = true;
        soundButton.setAttribute('aria-pressed', String(soundEnabled));
        soundButton.setAttribute('aria-label', 'Sounds ausschalten');
        soundButton.querySelector('span').textContent = 'Sounds an';
    }

    async function toggleSound() {
        if (!soundEnabled) {
            await enableSound();
            updateWiperAudio();
            return;
        }
        soundEnabled = false;
        soundMuted = true;
        updateSpeedWarning();
        updateWiperAudio();
        ambienceAudio.pause();
        ambienceAudio.currentTime = 0;
        soundButton.setAttribute('aria-pressed', 'false');
        soundButton.setAttribute('aria-label', 'Sounds einschalten');
        soundButton.querySelector('span').textContent = 'Sound';
    }

    function playHorn() {
        const audio = activeVehicle === 'cybertruck' ? cybertruckHornAudio : hornAudio;
        audio.currentTime = 0;
        audio.play().catch(error => {
            if (error.name === 'AbortError') return;
            statusOutput.textContent = 'Hupe konnte nicht abgespielt werden';
            console.error('Die Hupe konnte nicht abgespielt werden:', error);
        });
    }

    function updateSpeedWarning() {
        const shouldPlay = state.speed > 50 && !soundMuted;
        if (shouldPlay === speedWarningActive) return;
        speedWarningActive = shouldPlay;
        if (!shouldPlay) {
            speedWarningAudio.pause();
            speedWarningAudio.currentTime = 0;
            return;
        }
        speedWarningAudio.play().catch(error => {
            if (error.name === 'AbortError') return;
            statusOutput.textContent = 'Warnton konnte nicht abgespielt werden';
            console.error('Der Geschwindigkeitswarnton konnte nicht abgespielt werden:', error);
        });
    }

    function playGameHoverSound(card) {
        if (soundMuted || hoveredGameCard === card) return;
        hoveredGameCard = card;
        gameHoverAudio.pause();
        gameHoverAudio.currentTime = 0;
        const playback = gameHoverAudio.play();
        playback.catch(error => {
            if (error.name === 'AbortError') return;
            statusOutput.textContent = 'Spielton konnte nicht gestartet werden';
            console.error('Der Hover-Sound konnte nicht abgespielt werden:', error);
        });
    }

    function playSoftTone(frequency, duration, volume) {
        if (!soundEnabled || !audioContext) return;
        const tone = audioContext.createOscillator();
        const toneGain = audioContext.createGain();
        const now = audioContext.currentTime;
        tone.type = 'sine';
        tone.frequency.setValueAtTime(frequency, now);
        toneGain.gain.setValueAtTime(.0001, now);
        toneGain.gain.exponentialRampToValueAtTime(volume, now + .12);
        toneGain.gain.exponentialRampToValueAtTime(.0001, now + duration);
        tone.connect(toneGain);
        toneGain.connect(audioContext.destination);
        tone.start(now);
        tone.stop(now + duration + .05);
        tone.addEventListener('ended', () => {
            tone.disconnect();
            toneGain.disconnect();
        }, { once: true });
    }

    function showGameOverlay(title, message, buttonText) {
        document.getElementById('game-overlay-title').textContent = title;
        document.getElementById('game-overlay-message').textContent = message;
        document.getElementById('game-start').textContent = buttonText;
        gameOverlay.hidden = false;
    }

    function raceCockpitImages() {
        return activeVehicle === 'cybertruck' ? [cybertruckBackground, cybertruckWheel] : [driveCockpit];
    }

    async function prepareVideoDrive() {
        if (window.location.protocol === 'file:') {
            driveVideo.preload = 'metadata';
            driveVideo.load();
            videoSourceReady = true;
            return;
        }
        if (!videoSourcePromise) {
            videoSourcePromise = (async () => {
                const response = await fetch(driveVideoUrl);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const url = URL.createObjectURL(await response.blob());
                try {
                    await new Promise((resolve, reject) => {
                        const cleanup = () => {
                            driveVideo.removeEventListener('loadedmetadata', loaded);
                            driveVideo.removeEventListener('error', failed);
                        };
                        const loaded = () => {
                            cleanup();
                            resolve();
                        };
                        const failed = () => {
                            cleanup();
                            reject(driveVideo.error);
                        };
                        driveVideo.addEventListener('loadedmetadata', loaded);
                        driveVideo.addEventListener('error', failed);
                        driveVideo.preload = 'metadata';
                        driveVideo.src = url;
                        driveVideo.load();
                    });
                } catch (error) {
                    URL.revokeObjectURL(url);
                    driveVideo.src = driveVideoUrl;
                    throw error;
                }
                videoSourceReady = true;
            })().catch(error => {
                videoSourcePromise = null;
                throw error;
            });
        }
        await videoSourcePromise;
    }

    async function openGame(game) {
        stopGame();
        activeGame = game;
        document.getElementById('game-start').disabled = false;
        document.getElementById('game-restart').disabled = false;
        const isVideoDrive = game === 'video-drive';
        const isWorld = isVideoDrive && videoDriveMode !== 'video';
        const isDelivery = isVideoDrive && videoDriveMode === 'delivery';
        gameCanvas.width = game === 'frog-jump' ? 520 : 720;
        gameCanvas.height = game === 'frog-jump' ? 560 : isWorld ? 400 : isVideoDrive ? 333 : 480;
        gameCanvas.parentElement.classList.toggle('video-board', isVideoDrive && !isWorld);
        gameCanvas.parentElement.classList.toggle('world-board', isWorld);
        gameCanvas.parentElement.classList.toggle('frog-board', game === 'frog-jump');
        driveVideo.hidden = !isVideoDrive || isWorld;
        driveModes.hidden = !isVideoDrive;
        driveModes.querySelectorAll('button').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.driveMode === videoDriveMode));
        });
        document.querySelector('.touch-controls').hidden = ['tic-tac-toe', 'hangman', 'fruit-knight'].includes(game);
        deliveryHud.hidden = true;
        deliveryAction.hidden = true;
        raceShellAction.hidden = game !== 'race';
        raceShellAction.disabled = true;
        document.querySelector('.arcade-main').scrollTop = 0;
        document.getElementById('arcade-title').hidden = true;
        gamePicker.hidden = true;
        gameStage.hidden = false;
        gameStage.classList.toggle('race-stage', game === 'race');
        gameScoreOutput.textContent = '0';
        document.querySelector('.game-score span').textContent = game === 'race' ? 'PLATZ' : game === 'car-parking' ? 'LEVEL' : 'PUNKTE';
        const gameDetails = {
            race: {
                title: 'Tesla Race',
                instructions: 'Fahre drei Runden und wirf gesammelte Panzer auf Gegner.',
                controls: '↑ / W GAS · ↓ / S BREMSEN · ← / → LENKEN · Q PANZER',
                intro: 'Fahre drei Runden gegen drei Gegner. Sammle blaue Blitze für einen Boost und grüne Panzer als Wurfgeschoss. Mit Q oder dem Button wirfst du den Panzer geradeaus auf Gegner in deiner Spur.'
            },
            'car-parking': {
                title: 'Car Parking',
                instructions: 'Schiebe die Autos zur Seite und befreie das rote Auto in 12 Levels.',
                controls: 'AUTOS ZIEHEN · Q AUTO WÄHLEN · PFEILTASTEN ZUM SCHIEBEN',
                intro: 'Ziehe die Autos mit der Maus oder dem Finger in ihre Fahrtrichtung und schiebe das rote Auto zur Ausfahrt. Die ersten neun Levels sind leichter, ab Level 10 wird es schwieriger. Du hast pro Level 90 Sekunden und drei Leben. Läuft die Zeit ab, verlierst du ein Leben und erhältst erneut 90 Sekunden. Mit Q wählst du ein Auto und mit den Pfeiltasten verschiebst du es.'
            },
            2048: {
                title: '2048',
                instructions: 'Verschiebe gleiche Zahlen zusammen und erreiche die Zahl 2048.',
                controls: 'PFEILTASTEN, WASD, TOUCH ODER MIT DER MAUS WISCHEN',
                intro: 'Bewege alle Felder in eine Richtung. Treffen zwei gleiche Zahlen aufeinander, verschmelzen sie zu ihrem doppelten Wert. Nach jedem gültigen Zug entsteht eine neue 2 oder 4. Erreiche 2048, bevor das Feld blockiert ist.'
            },
            'frog-jump': {
                title: 'Jumper Frog',
                instructions: 'Überquere Straße und Fluss in 12 immer schnelleren Levels.',
                controls: 'PFEILTASTEN ODER W A S D · AUCH PER TOUCH',
                intro: 'Weiche den Autos aus und springe auf Baumstämme und Schildkröten, um den Fluss zu überqueren. Fülle in jedem der 12 Levels alle fünf Zielplätze. Mit jedem Level werden die Autos schneller. Zu Beginn jedes Levels erhältst du wieder fünf Leben. Eine Fliege gibt Extrapunkte.'
            },
            'fruit-knight': {
                title: 'Fruit Knight',
                instructions: 'Schneide Früchte und vermeide Bomben.',
                controls: 'MIT MAUS ODER FINGER ÜBER FRÜCHTE WISCHEN',
                intro: 'Halte die Maustaste gedrückt oder wische mit dem Finger über die Früchte. Schneide mehrere Früchte in einem Wisch für Combopunkte. Bomben und verpasste Früchte kosten ein Leben. Du hast drei Leben.'
            },
            snake: {
                title: 'Snake',
                instructions: 'Sammle Punkte und weiche deinem eigenen Schwanz aus.',
                controls: 'PFEILTASTEN ODER W A S D ZUM STEUERN',
                intro: 'Steuere die Schlange mit den Pfeiltasten oder WASD. Sammle Punkte, ohne dich selbst zu treffen.'
            },
            breakout: {
                title: 'Brick Breaker',
                instructions: 'Zerstöre alle Steine und behalte deine Leben im Blick.',
                controls: '← / → ODER A / D · AUCH MIT DER MAUS',
                intro: 'Bewege das Paddle mit ← / → oder der Maus und halte den Ball im Spiel.'
            },
            drive: {
                title: 'Tesla Drive',
                instructions: 'Weiche dem Verkehr aus und sammle so viele Kilometer wie möglich.',
                controls: '← / → LENKEN · ↑ BESCHLEUNIGEN · ↓ BREMSEN',
                intro: 'Lenke mit ← / → oder WASD durch den Verkehr. Mit ↑ wirst du schneller, mit ↓ bremst du.'
            },
            'video-drive': isDelivery ? {
                title: 'Video Drive',
                instructions: 'Lade Geschenke ein und liefere sie an markierte Häuser.',
                controls: 'W / S FAHREN ODER LAUFEN · A / D LENKEN ODER DREHEN · E AKTION',
                intro: 'Steige mit E aus. Nimm am Depot Geschenke und öffne in der Tesla-Außenansicht Frunk oder Kofferraum zum Einladen. Fahre zum markierten Haus und bringe ein Geschenk zu Fuß zur Tür. Jede Lieferung gibt 10 Punkte.'
            } : isWorld ? {
                title: 'Video Drive',
                instructions: 'Fahre frei durch die nachgebaute Welt.',
                controls: 'W / ↑ VORWÄRTS · S / ↓ RÜCKWÄRTS · A D / ← → LENKEN',
                intro: 'Fahre mit W/↑ vorwärts und S/↓ rückwärts. Mit A/D oder ←/→ lenkst du frei durch die Welt. Das Cockpit stammt aus deiner Aufnahme.'
            } : {
                title: 'Video Drive',
                instructions: 'Fahre vorwärts oder rückwärts und lenke im Video.',
                controls: 'W / ↑ VORWÄRTS · S / ↓ RÜCKWÄRTS · A D / ← → LENKEN',
                intro: 'Fahre mit W/↑ vorwärts und mit S/↓ rückwärts. Lenke mit A/D, ←/→ oder ziehe das Lenkrad. Die Bewegung ist simuliert; das Lenkrad ist nur in der ersten Fahransicht steuerbar.'
            },
            stars: {
                title: 'Sternensammler',
                instructions: 'Sammle in 45 Sekunden so viele Sterne wie möglich.',
                controls: 'PFEILTASTEN ODER W A S D ZUM STEUERN',
                intro: 'Bewege den leuchtenden Kreis mit den Pfeiltasten oder WASD zu den Sternen, bevor die Zeit abläuft.'
            },
            'tic-tac-toe': {
                title: 'Tic-Tac-Toe',
                instructions: 'Drei Kreuze in eine Reihe setzen. Du hast drei Sekunden pro Zug.',
                controls: 'KLICKE ODER TIPPE AUF EIN FELD · 3 SEKUNDEN PRO ZUG',
                intro: 'Du spielst mit X. Setze drei Kreuze in eine Reihe. Wenn du nicht innerhalb von drei Sekunden ziehst, ist der Computer am Zug.'
            },
            hangman: {
                title: 'Galgenmännchen',
                instructions: 'Errate das Wort. Jeder falsche Buchstabe vervollständigt die Figur.',
                controls: 'BUCHSTABEN A–Z TIPEN ODER AUF DEM BILDSCHIRM WÄHLEN',
                intro: 'Errate das geheime Wort mit der Tastatur oder den Bildschirmtasten. Nach sechs Fehlern ist das Spiel vorbei.'
            }
        }[game];
        document.getElementById('game-title').textContent = gameDetails.title;
        document.getElementById('game-instructions').textContent = gameDetails.instructions;
        document.getElementById('game-controls-hint').textContent = gameDetails.controls;
        gameCanvas.setAttribute('aria-label', `Spielfeld ${gameDetails.title}`);
        document.getElementById('game-title').focus({ preventScroll: true });
        frogIntro.hidden = game !== 'frog-jump';
        if (game === 'frog-jump') {
            gameState = new window.FrogJump();
            gameState.drawTitle(gameContext);
            frogTitleScreen.hidden = false;
            frogInstructions.hidden = true;
            gameOverlay.hidden = true;
            document.getElementById('frog-play').focus({ preventScroll: true });
        } else {
            showGameOverlay('Bereit?', gameDetails.intro, 'Spiel starten');
        }
        if (game === 'race' && raceCockpitImages().some(image => !image.complete || !image.naturalWidth)) {
            const session = gameSession;
            const startButton = document.getElementById('game-start');
            const restartButton = document.getElementById('game-restart');
            startButton.disabled = true;
            restartButton.disabled = true;
            showGameOverlay('Cockpit wird geladen', 'Dein Fahrzeug wird für das Rennen vorbereitet.', 'Bitte warten');
            try {
                await Promise.all(raceCockpitImages().map(image => image.decode()));
                if (session !== gameSession) return;
                showGameOverlay('Bereit?', gameDetails.intro, 'Spiel starten');
            } catch (error) {
                if (session !== gameSession) return;
                console.error('Das Renncockpit konnte nicht geladen werden:', error);
                showGameOverlay('Cockpit nicht verfügbar', 'Das Fahrzeugbild konnte nicht geladen werden. Bitte versuche es erneut.', 'Erneut versuchen');
            }
            startButton.disabled = false;
            restartButton.disabled = false;
        } else if (isWorld && (!driveCockpit.complete || !driveCockpit.naturalWidth
            || !driveRoadTexture.complete || !driveRoadTexture.naturalWidth
            || (isDelivery && (!driveGift.complete || !driveGift.naturalWidth
                || !drivePlayerCar.complete || !drivePlayerCar.naturalWidth
                || !drivePlayerCarAngle.complete || !drivePlayerCarAngle.naturalWidth)))) {
            const session = gameSession;
            const startButton = document.getElementById('game-start');
            const restartButton = document.getElementById('game-restart');
            startButton.disabled = true;
            restartButton.disabled = true;
            showGameOverlay('Welt wird geladen', 'Die freie Fahrt wird vorbereitet.', 'Bitte warten');
            try {
                const images = [driveCockpit.decode(), driveRoadTexture.decode()];
                if (isDelivery) images.push(driveGift.decode(), drivePlayerCar.decode(), drivePlayerCarAngle.decode());
                await Promise.all(images);
                if (session !== gameSession) return;
                showGameOverlay('Bereit?', gameDetails.intro, 'Spiel starten');
            } catch (error) {
                if (session !== gameSession) return;
                console.error('Die freie Fahrt konnte nicht geladen werden:', error);
                showGameOverlay('Welt nicht verfügbar', 'Die freie Fahrt konnte nicht geladen werden. Bitte versuche es erneut.', 'Erneut versuchen');
            }
            startButton.disabled = false;
            restartButton.disabled = false;
        } else if (isVideoDrive && !isWorld && !videoSourceReady) {
            const session = gameSession;
            const startButton = document.getElementById('game-start');
            const restartButton = document.getElementById('game-restart');
            startButton.disabled = true;
            restartButton.disabled = true;
            showGameOverlay('Video wird geladen', 'Die Aufnahme wird für Vorwärts- und Rückwärtsfahrt vorbereitet.', 'Bitte warten');
            try {
                await prepareVideoDrive();
                if (session !== gameSession) return;
                showGameOverlay('Bereit?', gameDetails.intro, 'Spiel starten');
            } catch (error) {
                if (session !== gameSession) return;
                console.error('Das Fahrvideo konnte nicht geladen werden:', error);
                showGameOverlay('Video nicht verfügbar', 'Die Aufnahme konnte nicht geladen werden. Bitte versuche es erneut.', 'Erneut versuchen');
            }
            startButton.disabled = false;
            restartButton.disabled = false;
        }
    }

    function stopGame() {
        gameRunning = false;
        raceShellAction.disabled = true;
        gameSession += 1;
        videoPlayPending = false;
        videoSteeringPointer = null;
        fruitSwipePointer = null;
        parkingPointer = null;
        driveVideo.pause();
        gameKeys.clear();
        if (gameAnimationFrame) {
            cancelAnimationFrame(gameAnimationFrame);
            gameAnimationFrame = 0;
        }
    }

    function returnToGamePicker() {
        stopGame();
        frogIntro.hidden = true;
        activeGame = '';
        driveVideo.hidden = true;
        document.querySelector('.arcade-main').scrollTop = 0;
        document.getElementById('arcade-title').hidden = false;
        gameStage.hidden = true;
        gamePicker.hidden = false;
        gamePicker.querySelector('button').focus();
    }

    function setScore(score) {
        gameScoreOutput.textContent = String(score);
    }

    function updateDeliveryHud() {
        const delivery = gameState.delivery;
        const objective = gameState.deliveryObjective();
        const camera = gameState.camera();
        const dx = objective.point.x - camera.x;
        const dz = objective.point.z - camera.z;
        const angle = Math.atan2(Math.sin(Math.atan2(dx, dz) - camera.heading),
            Math.cos(Math.atan2(dx, dz) - camera.heading));
        const arrow = Math.abs(angle) > 2.5 ? '↓' : angle > .35 ? '→' : angle < -.35 ? '←' : '↑';
        const formatTime = seconds => {
            const total = Math.floor(seconds);
            return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
        };
        document.getElementById('delivery-objective').textContent = objective.text;
        document.getElementById('delivery-direction').textContent = `${arrow} ${Math.round(Math.hypot(dx, dz))} m`;
        document.getElementById('delivery-inventory').textContent =
            `Frunk ${delivery.cargo.front}/4 · Kofferraum ${delivery.cargo.rear}/4${delivery.carrying ? ' · Geschenk in der Hand' : ''}`;
        document.getElementById('delivery-time').textContent = `Zeit ${formatTime(gameState.time - delivery.lastTime)}`
            + (delivery.lastDuration === null ? '' : ` · Letzte Lieferung ${formatTime(delivery.lastDuration)}`);
        const action = gameState.deliveryAction();
        deliveryAction.disabled = !action;
        deliveryAction.textContent = action ? `${action.label} (E)` : delivery.onFoot
            ? 'Näher herangehen' : 'Zum Aussteigen anhalten';
    }

    function interactDelivery() {
        if (!gameRunning || activeGame !== 'video-drive' || videoDriveMode !== 'delivery') return;
        const action = gameState.deliveryAction();
        if (gameState.interact()) {
            videoSteeringPointer = null;
            setScore(gameState.delivery.delivered * 10);
            updateDeliveryHud();
            gameState.draw(gameContext, gameCanvas, driveCockpit, driveRoadTexture, driveGift, drivePlayerCar, drivePlayerCarAngle);
            if (action.kind === 'exit' || action.kind === 'car') openDeliveryOutside();
        }
    }

    function throwRaceShell() {
        if (!gameRunning || activeGame !== 'race') return;
        if (gameState.throwShell()) raceShellAction.disabled = true;
    }

    function startGame() {
        if (!activeGame) return;
        if (activeGame === 'race' && raceCockpitImages().some(image => !image.complete || !image.naturalWidth)) {
            raceCockpitImages().forEach(image => { image.src = image.src; });
            openGame(activeGame);
            return;
        }
        if (activeGame === 'video-drive' && videoDriveMode !== 'video'
            && (!driveCockpit.complete || !driveCockpit.naturalWidth
                || !driveRoadTexture.complete || !driveRoadTexture.naturalWidth
                || (videoDriveMode === 'delivery' && (!driveGift.complete || !driveGift.naturalWidth
                    || !drivePlayerCar.complete || !drivePlayerCar.naturalWidth
                    || !drivePlayerCarAngle.complete || !drivePlayerCarAngle.naturalWidth)))) {
            driveCockpit.src = 'assets/video-drive-cockpit.png';
            driveRoadTexture.src = 'assets/outside-front-closed.jpg';
            driveGift.src = 'assets/delivery-gift.png';
            drivePlayerCar.src = 'assets/video-drive-tesla.png';
            drivePlayerCarAngle.src = 'assets/video-drive-tesla-angle.png';
            openGame(activeGame);
            return;
        }
        if (activeGame === 'video-drive' && videoDriveMode === 'video' && !videoSourceReady) {
            openGame(activeGame);
            return;
        }
        if (!soundEnabled && !soundMuted) enableSound();
        stopGame();
        frogIntro.hidden = true;
        gameScoreOutput.textContent = '0';

        if (activeGame === 'race') {
            gameState = new window.TeslaRace(activeVehicle);
            setScore(`${gameState.position()} / 4`);
            gameState.draw(gameContext, gameCanvas, raceCockpitImages()[0], cybertruckWheel);
        } else if (activeGame === 'car-parking') {
            gameState = new window.CarParking();
            setScore(`${gameState.level} / ${gameState.totalLevels}`);
            gameState.draw(gameContext);
        } else if (activeGame === '2048') {
            gameState = new window.Game2048();
            setScore(gameState.score);
            gameState.draw(gameContext);
        } else if (activeGame === 'frog-jump') {
            gameState = new window.FrogJump();
            gameState.draw(gameContext);
        } else if (activeGame === 'fruit-knight') {
            gameState = new window.FruitKnight();
            gameState.draw(gameContext);
        } else if (activeGame === 'snake') {
            const centerX = Math.floor(gameCanvas.width / 2 / 24);
            const centerY = Math.floor(gameCanvas.height / 2 / 24);
            gameState = {
                cell: 24,
                columns: gameCanvas.width / 24,
                rows: gameCanvas.height / 24,
                snake: [{ x: centerX, y: centerY }, { x: centerX - 1, y: centerY }, { x: centerX - 2, y: centerY }],
                direction: { x: 1, y: 0 },
                nextDirection: { x: 1, y: 0 },
                food: null,
                score: 0
            };
            placeFood();
            snakeAccumulator = 0;
            drawSnake();
        } else if (activeGame === 'breakout') {
            const width = gameCanvas.width;
            const height = gameCanvas.height;
            const bricks = [];
            for (let row = 0; row < 5; row += 1) {
                for (let column = 0; column < 10; column += 1) {
                    bricks.push({
                        x: 30 + column * 66,
                        y: 52 + row * 28,
                        width: 58,
                        height: 17,
                        color: ['#78d7e9', '#77b8e4', '#b69ce8', '#edb777', '#ed8e8e'][row]
                    });
                }
            }
            gameState = {
                width,
                height,
                paddle: { x: (width - 112) / 2, y: height - 38, width: 112, height: 13, speed: 440 },
                ball: { x: width / 2, y: height - 62, radius: 8, vx: 210, vy: -260 },
                bricks,
                lives: 3,
                score: 0
            };
            drawBreakout();
        } else if (activeGame === 'drive') {
            gameState = {
                width: gameCanvas.width,
                height: gameCanvas.height,
                horizon: 58,
                playerY: gameCanvas.height - 82,
                carPosition: 0,
                speed: 72,
                distance: 0,
                obstacles: [],
                spawnTimer: .8,
                curve: 0,
                targetCurve: 0,
                curveTimer: 2.4
            };
            drawDrive();
        } else if (activeGame === 'video-drive') {
            if (videoDriveMode !== 'video') {
                gameState = new window.VideoDriveWorld(videoDriveMode === 'delivery');
                gameState.draw(gameContext, gameCanvas, driveCockpit, driveRoadTexture, driveGift, drivePlayerCar, drivePlayerCarAngle);
                if (videoDriveMode === 'delivery') {
                    deliveryHud.hidden = false;
                    deliveryAction.hidden = false;
                    updateDeliveryHud();
                }
            } else {
                gameState = { speed: 0, distance: 0, steering: 0, reverseTime: 0 };
                driveVideo.currentTime = 8;
                driveVideo.style.transform = '';
                drawVideoDrive();
            }
        } else if (activeGame === 'stars') {
            gameState = {
                x: gameCanvas.width / 2,
                y: gameCanvas.height / 2,
                time: 45,
                score: 0,
                star: null
            };
            placeStar();
            drawStars();
        } else if (activeGame === 'tic-tac-toe') {
            gameState = {
                board: Array(9).fill(''),
                turn: 'player',
                deadline: performance.now() + 3000,
                skippedTurn: false
            };
            drawTicTacToe();
        } else if (activeGame === 'hangman') {
            const words = ['TESLA', 'BATTERIE', 'AUTOPILOT', 'REIFEN', 'STRASSE', 'COCKPIT', 'SUPERCHARGER', 'LENKRAD'];
            gameState = {
                word: words[Math.floor(Math.random() * words.length)],
                guessed: new Set(),
                mistakes: 0,
                keys: []
            };
            drawHangman();
        }

        gameOverlay.hidden = true;
        gameRunning = true;
        gameLastTime = performance.now();
        document.querySelector('.arcade-main').scrollTop = 0;
        document.getElementById('game-title').focus({ preventScroll: true });
        gameAnimationFrame = requestAnimationFrame(gameFrame);
    }

    function placeFood() {
        const { columns, rows, snake } = gameState;
        const available = [];
        for (let y = 0; y < rows; y += 1) {
            for (let x = 0; x < columns; x += 1) {
                if (!snake.some(part => part.x === x && part.y === y)) available.push({ x, y });
            }
        }
        if (available.length === 0) {
            finishGame('Gewonnen!', 'Du hast das ganze Spielfeld gefüllt.');
            return;
        }
        gameState.food = available[Math.floor(Math.random() * available.length)];
    }

    function changeSnakeDirection(direction) {
        if (!gameState || activeGame !== 'snake' || !gameRunning) return;
        const current = gameState.direction;
        if (direction.x === -current.x && direction.y === -current.y) return;
        gameState.nextDirection = direction;
    }

    function tickSnake() {
        const { snake, nextDirection, food, columns, rows } = gameState;
        gameState.direction = nextDirection;
        const head = {
            x: snake[0].x + gameState.direction.x,
            y: snake[0].y + gameState.direction.y
        };
        const ateFood = head.x === food.x && head.y === food.y;
        const body = ateFood ? snake : snake.slice(0, -1);

        if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows
            || body.some(part => part.x === head.x && part.y === head.y)) {
            finishGame('Spiel vorbei', `Du hast ${gameState.score} Punkte gesammelt.`);
            return;
        }

        snake.unshift(head);
        if (ateFood) {
            gameState.score += 10;
            setScore(gameState.score);
            playSoftTone(523.25, .4, .045);
            placeFood();
        } else {
            snake.pop();
        }
    }

    function drawSnake() {
        const { cell, columns, rows, snake, food } = gameState;
        gameContext.fillStyle = '#091116';
        gameContext.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
        gameContext.strokeStyle = 'rgba(255,255,255,.035)';
        gameContext.lineWidth = 1;
        for (let x = 0; x <= columns; x += 1) {
            gameContext.beginPath();
            gameContext.moveTo(x * cell, 0);
            gameContext.lineTo(x * cell, gameCanvas.height);
            gameContext.stroke();
        }
        for (let y = 0; y <= rows; y += 1) {
            gameContext.beginPath();
            gameContext.moveTo(0, y * cell);
            gameContext.lineTo(gameCanvas.width, y * cell);
            gameContext.stroke();
        }

        gameContext.fillStyle = '#ff777b';
        gameContext.shadowColor = '#ff777b';
        gameContext.shadowBlur = 16;
        gameContext.beginPath();
        gameContext.arc((food.x + .5) * cell, (food.y + .5) * cell, 6, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.shadowBlur = 0;

        snake.forEach((part, index) => {
            gameContext.fillStyle = index === 0 ? '#d5fff0' : `hsl(158 62% ${48 - Math.min(index, 12)}%)`;
            gameContext.beginPath();
            gameContext.roundRect(part.x * cell + 2, part.y * cell + 2, cell - 4, cell - 4, 6);
            gameContext.fill();
        });
    }

    function movePaddleTo(clientX) {
        if (!gameState || activeGame !== 'breakout') return;
        const bounds = gameCanvas.getBoundingClientRect();
        const canvasX = (clientX - bounds.left) * gameCanvas.width / bounds.width;
        gameState.paddle.x = clamp(canvasX - gameState.paddle.width / 2, 0, gameState.width - gameState.paddle.width);
    }

    function updateBreakout(delta) {
        const { width, height, paddle, ball, bricks } = gameState;
        if (gameKeys.has('arrowleft') || gameKeys.has('a')) paddle.x -= paddle.speed * delta;
        if (gameKeys.has('arrowright') || gameKeys.has('d')) paddle.x += paddle.speed * delta;
        paddle.x = clamp(paddle.x, 0, width - paddle.width);

        ball.x += ball.vx * delta;
        ball.y += ball.vy * delta;
        if (ball.x - ball.radius < 0) {
            ball.x = ball.radius;
            ball.vx = Math.abs(ball.vx);
        } else if (ball.x + ball.radius > width) {
            ball.x = width - ball.radius;
            ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y - ball.radius < 0) {
            ball.y = ball.radius;
            ball.vy = Math.abs(ball.vy);
        }

        if (ball.vy > 0 && ball.y + ball.radius >= paddle.y
            && ball.y - ball.radius <= paddle.y + paddle.height
            && ball.x >= paddle.x && ball.x <= paddle.x + paddle.width) {
            const impact = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
            ball.vx = impact * 270;
            ball.vy = -Math.max(230, Math.abs(ball.vy));
            ball.y = paddle.y - ball.radius;
        }

        const hitIndex = bricks.findIndex(brick =>
            ball.x + ball.radius > brick.x && ball.x - ball.radius < brick.x + brick.width
            && ball.y + ball.radius > brick.y && ball.y - ball.radius < brick.y + brick.height
        );
        if (hitIndex !== -1) {
            bricks.splice(hitIndex, 1);
            ball.vy *= -1;
            gameState.score += 10;
            setScore(gameState.score);
            playSoftTone(392, .18, .025);
            if (bricks.length === 0) finishGame('Geschafft!', 'Du hast alle Steine abgeräumt.');
        }

        if (ball.y - ball.radius > height) {
            gameState.lives -= 1;
            if (gameState.lives === 0) {
                finishGame('Spiel vorbei', `Du hast ${gameState.score} Punkte gesammelt.`);
            } else {
                ball.x = width / 2;
                ball.y = height - 62;
                ball.vx = 210 * (Math.random() < .5 ? -1 : 1);
                ball.vy = -260;
            }
        }
    }

    function drawBreakout() {
        const { width, height, paddle, ball, bricks, lives } = gameState;
        const gradient = gameContext.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#101e25');
        gradient.addColorStop(1, '#080d10');
        gameContext.fillStyle = gradient;
        gameContext.fillRect(0, 0, width, height);

        gameContext.fillStyle = 'rgba(255,255,255,.65)';
        gameContext.font = '12px Inter, sans-serif';
        gameContext.fillText(`LEBEN  ${'● '.repeat(lives).trim()}`, 25, 28);
        bricks.forEach(brick => {
            gameContext.fillStyle = brick.color;
            gameContext.shadowColor = brick.color;
            gameContext.shadowBlur = 8;
            gameContext.beginPath();
            gameContext.roundRect(brick.x, brick.y, brick.width, brick.height, 4);
            gameContext.fill();
        });

        gameContext.shadowColor = '#8de8ff';
        gameContext.shadowBlur = 16;
        gameContext.fillStyle = '#d6f7ff';
        gameContext.beginPath();
        gameContext.roundRect(paddle.x, paddle.y, paddle.width, paddle.height, 7);
        gameContext.fill();
        gameContext.fillStyle = '#fff';
        gameContext.beginPath();
        gameContext.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.shadowBlur = 0;
    }

    function updateDrive(delta) {
        const steering = Number(gameKeys.has('arrowright') || gameKeys.has('d'))
            - Number(gameKeys.has('arrowleft') || gameKeys.has('a'));
        const accelerating = gameKeys.has('arrowup') || gameKeys.has('w');
        const braking = gameKeys.has('arrowdown') || gameKeys.has('s');

        gameState.steering = lerp(gameState.steering || 0, steering, 1 - Math.exp(-delta * 8));
        gameState.carPosition = clamp(
            gameState.carPosition + gameState.steering * delta * (.75 + gameState.speed * .002),
            -.85,
            .85
        );
        if (accelerating) {
            gameState.speed += 48 * delta;
        } else if (braking) {
            gameState.speed -= 82 * delta;
        } else {
            gameState.speed = Math.max(50, gameState.speed - 5 * delta);
        }
        gameState.speed = clamp(gameState.speed, 0, 160);
        gameState.distance += gameState.speed * delta / 3.6;
        setScore(Math.floor(gameState.distance));

        gameState.curveTimer -= delta;
        if (gameState.curveTimer <= 0) {
            gameState.targetCurve = (Math.random() - .5) * 260;
            gameState.curveTimer = 2.5 + Math.random() * 2.5;
        }
        gameState.curve = lerp(gameState.curve, gameState.targetCurve, 1 - Math.exp(-delta * .5));

        gameState.spawnTimer -= delta;
        if (gameState.spawnTimer <= 0 && gameState.speed > 15) {
            const lanes = [-.48, 0, .48];
            gameState.obstacles.push({
                y: gameState.horizon + 10,
                lane: lanes[Math.floor(Math.random() * lanes.length)],
                color: ['#c7cdd2', '#b6bec4', '#d2a4a0'][Math.floor(Math.random() * 3)]
            });
            gameState.spawnTimer = 1.15 + Math.random() * .55;
        }

        const obstacleSpeed = 62 + gameState.speed * 1.3;
        for (const obstacle of gameState.obstacles) {
            obstacle.y += obstacleSpeed * delta;
            if (obstacle.y >= gameState.playerY - 30 && obstacle.y <= gameState.playerY + 28
                && Math.abs(obstacle.lane - gameState.carPosition * .72) < .2) {
                finishGame('Zusammenstoß', `Du bist ${Math.floor(gameState.distance)} m gefahren.`);
                break;
            }
        }
        gameState.obstacles = gameState.obstacles.filter(obstacle => obstacle.y < gameState.height + 60);
    }

    function driveRoadDepth(y) {
        return clamp((y - gameState.horizon) / (gameState.height - gameState.horizon), 0, 1);
    }

    function driveRoadCenter(y) {
        const depth = driveRoadDepth(y);
        return gameState.width / 2 + gameState.curve * depth * depth;
    }

    function driveRoadHalfWidth(y) {
        return lerp(74, gameState.width * .38, driveRoadDepth(y));
    }

    function drawDriveCar(x, y, scale, color, player) {
        const width = (player ? 52 : 42) * scale;
        const height = (player ? 86 : 70) * scale;
        const bodyWidth = width * .72;
        gameContext.save();
        gameContext.translate(x, y);
        if (player) gameContext.rotate((gameState.steering || 0) * .075);
        gameContext.shadowColor = player ? 'rgba(125,215,255,.55)' : 'rgba(0,0,0,.7)';
        gameContext.shadowBlur = player ? 16 : 8;

        gameContext.fillStyle = '#090b0d';
        gameContext.beginPath();
        gameContext.roundRect(-width * .49, -height * .34, width * .18, height * .32, 3 * scale);
        gameContext.roundRect(width * .31, -height * .34, width * .18, height * .32, 3 * scale);
        gameContext.roundRect(-width * .49, height * .08, width * .18, height * .32, 3 * scale);
        gameContext.roundRect(width * .31, height * .08, width * .18, height * .32, 3 * scale);
        gameContext.fill();

        gameContext.fillStyle = color;
        gameContext.beginPath();
        gameContext.roundRect(-bodyWidth / 2, -height / 2, bodyWidth, height, 9 * scale);
        gameContext.fill();

        gameContext.fillStyle = player ? '#18242c' : '#273139';
        gameContext.beginPath();
        gameContext.roundRect(-bodyWidth * .36, -height * .27, bodyWidth * .72, height * .25, 6 * scale);
        gameContext.fill();
        gameContext.beginPath();
        gameContext.roundRect(-bodyWidth * .32, height * .1, bodyWidth * .64, height * .2, 5 * scale);
        gameContext.fill();

        gameContext.shadowBlur = player ? 12 : 5;
        gameContext.fillStyle = player ? '#e5faff' : '#ff7770';
        gameContext.fillRect(-bodyWidth * .38, -height * .45, bodyWidth * .25, 3 * scale);
        gameContext.fillRect(bodyWidth * .13, -height * .45, bodyWidth * .25, 3 * scale);
        gameContext.restore();
    }

    function drawDrive() {
        const { width, height, horizon, playerY, obstacles, distance, speed } = gameState;
        const sky = gameContext.createLinearGradient(0, 0, 0, height);
        sky.addColorStop(0, '#05070a');
        sky.addColorStop(.42, '#10151a');
        sky.addColorStop(1, '#080a0c');
        gameContext.fillStyle = sky;
        gameContext.fillRect(0, 0, width, height);

        gameContext.fillStyle = 'rgba(160,180,190,.08)';
        gameContext.fillRect(0, horizon - 2, width, 2);

        gameContext.beginPath();
        gameContext.moveTo(driveRoadCenter(horizon) - driveRoadHalfWidth(horizon), horizon);
        for (let y = horizon; y <= height; y += 12) {
            gameContext.lineTo(driveRoadCenter(y) + driveRoadHalfWidth(y), y);
        }
        gameContext.lineTo(driveRoadCenter(height) - driveRoadHalfWidth(height), height);
        for (let y = height; y >= horizon; y -= 12) {
            gameContext.lineTo(driveRoadCenter(y) - driveRoadHalfWidth(y), y);
        }
        gameContext.closePath();
        const road = gameContext.createLinearGradient(0, horizon, 0, height);
        road.addColorStop(0, '#181d21');
        road.addColorStop(1, '#252a2e');
        gameContext.fillStyle = road;
        gameContext.fill();

        for (const side of [-1, 1]) {
            gameContext.beginPath();
            gameContext.moveTo(driveRoadCenter(horizon) + side * driveRoadHalfWidth(horizon), horizon);
            gameContext.lineTo(driveRoadCenter(height) + side * driveRoadHalfWidth(height), height);
            gameContext.strokeStyle = 'rgba(235,240,240,.85)';
            gameContext.lineWidth = 2;
            gameContext.stroke();
        }

        const dashOffset = (distance * 8) % 46;
        for (let y = horizon + 16 - dashOffset; y < height; y += 46) {
            if (y <= horizon) continue;
            const depth = driveRoadDepth(y);
            const center = driveRoadCenter(y);
            const halfWidth = driveRoadHalfWidth(y);
            const dashHeight = Math.max(3, depth * 19);
            gameContext.fillStyle = `rgba(246,199,91,${.35 + depth * .6})`;
            gameContext.fillRect(center - 4 * depth, y, Math.max(1, 2.5 * depth), dashHeight);
            gameContext.fillRect(center + 2 * depth, y, Math.max(1, 2.5 * depth), dashHeight);
            gameContext.fillStyle = `rgba(235,240,240,${.2 + depth * .55})`;
            for (const lane of [-.3, .3]) {
                gameContext.fillRect(center + halfWidth * lane, y, Math.max(1, 1.5 * depth), dashHeight);
            }
        }

        for (const obstacle of obstacles) {
            const depth = driveRoadDepth(obstacle.y);
            const x = driveRoadCenter(obstacle.y) + obstacle.lane * driveRoadHalfWidth(obstacle.y) * .72;
            drawDriveCar(x, obstacle.y, .24 + depth * .76, obstacle.color, false);
        }

        const playerX = driveRoadCenter(playerY) + gameState.carPosition * driveRoadHalfWidth(playerY) * .72;
        drawDriveCar(playerX, playerY, .86, '#e8edf0', true);

        gameContext.fillStyle = 'rgba(5,8,11,.72)';
        gameContext.beginPath();
        gameContext.arc(54, 126, 23, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.strokeStyle = '#f05a5f';
        gameContext.lineWidth = 3;
        gameContext.beginPath();
        gameContext.arc(54, 126, 20, 0, Math.PI * 2);
        gameContext.stroke();
        gameContext.fillStyle = '#f5f6f7';
        gameContext.textAlign = 'center';
        gameContext.font = '600 15px Inter, sans-serif';
        gameContext.fillText('35', 54, 131);
        gameContext.textAlign = 'right';
        gameContext.fillStyle = 'rgba(255,255,255,.55)';
        gameContext.font = '10px Inter, sans-serif';
        gameContext.fillText('KM/H', width - 28, 38);
        gameContext.fillStyle = '#f5f7f8';
        gameContext.font = '400 54px "Barlow Condensed", sans-serif';
        gameContext.fillText(String(Math.round(speed)), width - 26, 91);
        gameContext.textAlign = 'left';
        gameContext.fillStyle = 'rgba(255,255,255,.42)';
        gameContext.font = '9px Inter, sans-serif';
        gameContext.fillText('NACHTFAHRT', 24, 28);
        gameContext.fillText(`${Math.floor(distance)} M`, 24, height - 19);
    }

    function videoDriveFailed(error) {
        console.error('Das Fahrvideo konnte nicht abgespielt werden:', error);
        stopGame();
        showGameOverlay('Video nicht verfügbar', 'Das Video konnte nicht abgespielt werden. Bitte versuche es erneut.', 'Erneut versuchen');
    }

    driveVideo.addEventListener('error', () => {
        if (activeGame === 'video-drive' && videoDriveMode === 'video' && gameRunning) {
            videoDriveFailed(driveVideo.error);
        }
    });

    function updateVideoDrive(delta) {
        const keySteering = Number(gameKeys.has('arrowright') || gameKeys.has('d'))
            - Number(gameKeys.has('arrowleft') || gameKeys.has('a'));
        const forward = gameKeys.has('arrowup') || gameKeys.has('w');
        const reverse = gameKeys.has('arrowdown') || gameKeys.has('s');
        const steering = videoSteeringPointer ? videoSteeringPointer.steering : keySteering;
        gameState.steering = lerp(gameState.steering, steering, 1 - Math.exp(-delta * 9));
        if (forward !== reverse) {
            const direction = forward ? 1 : -1;
            const changingDirection = gameState.speed * direction < 0;
            gameState.speed += direction * (changingDirection ? 80 : 42) * delta;
        } else {
            const drag = 6 * delta;
            gameState.speed = Math.abs(gameState.speed) <= drag
                ? 0
                : gameState.speed - Math.sign(gameState.speed) * drag;
        }
        gameState.speed = clamp(gameState.speed, -40, 120);
        gameState.distance += Math.abs(gameState.speed) * delta / 3.6;
        setScore(Math.floor(gameState.distance));

        const direction = gameState.speed < -.5 ? -1 : 1;
        driveVideo.style.transform = `translateX(${-gameState.steering * direction * 1.5}%)`;
        if (gameState.speed <= .5) {
            if (!videoPlayPending && !driveVideo.paused) driveVideo.pause();
            if (gameState.speed < -.5 && !videoPlayPending && Number.isFinite(driveVideo.duration)) {
                gameState.reverseTime += Math.max(.25, -gameState.speed / 60) * delta;
                if (!driveVideo.seeking && gameState.reverseTime >= .1) {
                    driveVideo.currentTime = (driveVideo.currentTime - gameState.reverseTime
                        + driveVideo.duration) % driveVideo.duration;
                    gameState.reverseTime = 0;
                }
            } else if (gameState.speed >= -.5) {
                gameState.reverseTime = 0;
            }
            return;
        }
        gameState.reverseTime = 0;
        driveVideo.playbackRate = clamp(gameState.speed / 60, .25, 2);
        if (driveVideo.paused && !videoPlayPending) {
            const session = gameSession;
            videoPlayPending = true;
            driveVideo.play().then(() => {
                if (session !== gameSession) return;
                videoPlayPending = false;
                if (gameState.speed < .5) driveVideo.pause();
            }).catch(error => {
                if (session !== gameSession) return;
                videoPlayPending = false;
                videoDriveFailed(error);
            });
        }
    }

    function videoWheelBounds() {
        if (driveVideo.readyState < 2 || driveVideo.currentTime > 43) return null;
        const positions = [
            { time: 0, x: .35, y: .75, rx: .16, ry: .27 },
            { time: 2.5, x: .39, y: .93, rx: .16, ry: .28 },
            { time: 5, x: .45, y: .87, rx: .15, ry: .27 },
            { time: 8, x: .46, y: .88, rx: .15, ry: .27 },
            { time: 10, x: .50, y: .89, rx: .14, ry: .25 },
            { time: 43, x: .50, y: .89, rx: .14, ry: .25 }
        ];
        let index = 1;
        while (index < positions.length - 1 && driveVideo.currentTime > positions[index].time) index += 1;
        const start = positions[index - 1];
        const end = positions[index];
        const amount = clamp((driveVideo.currentTime - start.time) / (end.time - start.time), 0, 1);
        const canvasBounds = gameCanvas.getBoundingClientRect();
        const videoBounds = driveVideo.getBoundingClientRect();
        const left = (videoBounds.left - canvasBounds.left) * gameCanvas.width / canvasBounds.width;
        const top = (videoBounds.top - canvasBounds.top) * gameCanvas.height / canvasBounds.height;
        const width = videoBounds.width * gameCanvas.width / canvasBounds.width;
        const height = videoBounds.height * gameCanvas.height / canvasBounds.height;
        return {
            left, top, width, height,
            x: left + width * lerp(start.x, end.x, amount),
            y: top + height * lerp(start.y, end.y, amount),
            rx: width * lerp(start.rx, end.rx, amount),
            ry: height * lerp(start.ry, end.ry, amount)
        };
    }

    function drawVideoDrive() {
        const width = gameCanvas.width;
        const height = gameCanvas.height;
        gameContext.clearRect(0, 0, width, height);
        const wheel = videoWheelBounds();
        if (wheel && Math.abs(gameState.steering) > .01) {
            gameContext.save();
            gameContext.beginPath();
            gameContext.ellipse(wheel.x, wheel.y, wheel.rx * .7, wheel.ry * .7, 0, 0, Math.PI * 2);
            gameContext.clip();
            gameContext.translate(wheel.x, wheel.y);
            gameContext.scale(wheel.rx, wheel.ry);
            gameContext.rotate(gameState.steering * .65);
            gameContext.scale(1 / wheel.rx, 1 / wheel.ry);
            gameContext.translate(-wheel.x, -wheel.y);
            gameContext.drawImage(driveVideo, wheel.left, wheel.top, wheel.width, wheel.height);
            gameContext.restore();
        }
        gameContext.fillStyle = 'rgba(0,0,0,.65)';
        gameContext.fillRect(width - 112, 12, 100, 45);
        gameContext.fillStyle = '#fff';
        gameContext.textAlign = 'right';
        gameContext.font = '28px Inter, sans-serif';
        gameContext.fillText(String(Math.round(Math.abs(gameState.speed))), width - 25, 41);
        gameContext.font = '9px Inter, sans-serif';
        gameContext.fillText(`${gameState.speed < -.5 ? 'R · ' : ''}KM/H`, width - 25, 53);
        gameContext.textAlign = 'left';
        gameContext.font = '11px Inter, sans-serif';
        gameContext.fillText(`${Math.floor(gameState.distance)} M`, 16, height - 14);
    }

    function placeStar() {
        let star;
        do {
            star = {
                x: 28 + Math.random() * (gameCanvas.width - 56),
                y: 28 + Math.random() * (gameCanvas.height - 56)
            };
        } while (Math.hypot(star.x - gameState.x, star.y - gameState.y) < 70);
        gameState.star = star;
    }

    function updateStars(delta) {
        const horizontal = Number(gameKeys.has('arrowright') || gameKeys.has('d'))
            - Number(gameKeys.has('arrowleft') || gameKeys.has('a'));
        const vertical = Number(gameKeys.has('arrowdown') || gameKeys.has('s'))
            - Number(gameKeys.has('arrowup') || gameKeys.has('w'));
        const length = Math.hypot(horizontal, vertical) || 1;
        gameState.x = clamp(gameState.x + horizontal / length * 260 * delta, 16, gameCanvas.width - 16);
        gameState.y = clamp(gameState.y + vertical / length * 260 * delta, 16, gameCanvas.height - 16);
        gameState.time = Math.max(0, gameState.time - delta);
        if (Math.hypot(gameState.x - gameState.star.x, gameState.y - gameState.star.y) < 26) {
            gameState.score += 10;
            setScore(gameState.score);
            playSoftTone(523.25, .3, .035);
            placeStar();
        }
        if (gameState.time === 0) {
            finishGame('Zeit abgelaufen', `Du hast ${gameState.score} Punkte gesammelt.`);
        }
    }

    function drawStars() {
        const gradient = gameContext.createLinearGradient(0, 0, gameCanvas.width, gameCanvas.height);
        gradient.addColorStop(0, '#1b263b');
        gradient.addColorStop(1, '#080d19');
        gameContext.fillStyle = gradient;
        gameContext.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
        gameContext.fillStyle = '#ffe397';
        gameContext.shadowColor = '#ffdb80';
        gameContext.shadowBlur = 20;
        gameContext.font = '38px sans-serif';
        gameContext.textAlign = 'center';
        gameContext.textBaseline = 'middle';
        gameContext.fillText('✦', gameState.star.x, gameState.star.y);
        gameContext.shadowColor = '#83e7ff';
        gameContext.fillStyle = '#b9f4ff';
        gameContext.beginPath();
        gameContext.arc(gameState.x, gameState.y, 13, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.shadowBlur = 0;
        gameContext.textAlign = 'left';
        gameContext.textBaseline = 'alphabetic';
        gameContext.fillStyle = 'rgba(255,255,255,.8)';
        gameContext.font = '16px Inter, sans-serif';
        gameContext.fillText(`ZEIT  ${Math.ceil(gameState.time)} s`, 20, 30);
    }

    function ticTacToeWinner(board) {
        const lines = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];
        for (const [a, b, c] of lines) {
            if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
        }
        return board.every(Boolean) ? 'draw' : '';
    }

    function drawTicTacToe() {
        const boardLeft = 210;
        const boardTop = 54;
        const size = 300;
        const cell = size / 3;
        gameState.boardLeft = boardLeft;
        gameState.boardTop = boardTop;
        gameState.cellSize = cell;
        const gradient = gameContext.createLinearGradient(0, 0, 0, gameCanvas.height);
        gradient.addColorStop(0, '#14242d');
        gradient.addColorStop(1, '#080c10');
        gameContext.fillStyle = gradient;
        gameContext.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
        gameContext.strokeStyle = 'rgba(145,223,241,.5)';
        gameContext.lineWidth = 4;
        for (let index = 1; index < 3; index += 1) {
            gameContext.beginPath();
            gameContext.moveTo(boardLeft + index * cell, boardTop);
            gameContext.lineTo(boardLeft + index * cell, boardTop + size);
            gameContext.moveTo(boardLeft, boardTop + index * cell);
            gameContext.lineTo(boardLeft + size, boardTop + index * cell);
            gameContext.stroke();
        }
        gameState.board.forEach((mark, index) => {
            if (!mark) return;
            const x = boardLeft + (index % 3 + .5) * cell;
            const y = boardTop + (Math.floor(index / 3) + .5) * cell;
            gameContext.strokeStyle = mark === 'X' ? '#90e8f9' : '#f2bb78';
            gameContext.lineWidth = 8;
            gameContext.lineCap = 'round';
            gameContext.beginPath();
            if (mark === 'X') {
                gameContext.moveTo(x - 25, y - 25);
                gameContext.lineTo(x + 25, y + 25);
                gameContext.moveTo(x + 25, y - 25);
                gameContext.lineTo(x - 25, y + 25);
            } else {
                gameContext.arc(x, y, 29, 0, Math.PI * 2);
            }
            gameContext.stroke();
        });
        gameContext.fillStyle = 'rgba(255,255,255,.65)';
        gameContext.font = '14px Inter, sans-serif';
        gameContext.textAlign = 'center';
        gameContext.fillText(gameState.turn === 'player' ? 'DU BIST AM ZUG · X' : 'COMPUTER ÜBERLEGT · O', gameCanvas.width / 2, 405);
        if (gameState.turn === 'player') {
            const seconds = Math.max(0, Math.ceil((gameState.deadline - performance.now()) / 1000));
            gameContext.fillStyle = seconds <= 1 ? '#ff9a8b' : '#91dff1';
            gameContext.font = '600 16px Inter, sans-serif';
            gameContext.fillText(`ZEIT: ${seconds} s`, gameCanvas.width / 2, 431);
            if (gameState.skippedTurn) {
                gameContext.fillStyle = 'rgba(255,255,255,.55)';
                gameContext.font = '11px Inter, sans-serif';
                gameContext.fillText('ZEIT ABGELAUFEN – DEIN ZUG WURDE ÜBERSPRUNGEN', gameCanvas.width / 2, 455);
            }
        }
        gameContext.textAlign = 'left';
    }

    function playTicTacToe(index) {
        if (!gameRunning || activeGame !== 'tic-tac-toe' || gameState.board[index]
            || gameState.turn !== 'player') return;
        if (performance.now() >= gameState.deadline) {
            computerTicTacToe(true);
            return;
        }
        gameState.skippedTurn = false;
        gameState.board[index] = 'X';
        const playerResult = ticTacToeWinner(gameState.board);
        if (playerResult) {
            drawTicTacToe();
            finishGame(playerResult === 'draw' ? 'Unentschieden' : 'Du hast gewonnen!', playerResult === 'draw'
                ? 'Diesmal hat keiner die dritte Reihe geschafft.'
                : 'Drei Kreuze in einer Reihe. Gut gespielt!');
            return;
        }
        computerTicTacToe(false);
    }

    function computerTicTacToe(skippedTurn) {
        gameState.turn = 'computer';
        gameState.skippedTurn = skippedTurn;
        gameState.deadline = performance.now() + 1000;
        drawTicTacToe();
    }

    function finishComputerTicTacToe() {
        const available = gameState.board.map((mark, cell) => mark ? -1 : cell).filter(cell => cell >= 0);
        const winningMove = available.find(cell => {
            const board = [...gameState.board];
            board[cell] = 'O';
            return ticTacToeWinner(board) === 'O';
        });
        const blockingMove = available.find(cell => {
            const board = [...gameState.board];
            board[cell] = 'X';
            return ticTacToeWinner(board) === 'X';
        });
        const randomMove = available[Math.floor(Math.random() * available.length)];
        const move = winningMove ?? (Math.random() < .4 ? blockingMove : undefined) ?? randomMove;
        gameState.board[move] = 'O';
        const computerResult = ticTacToeWinner(gameState.board);
        gameState.turn = 'player';
        gameState.deadline = performance.now() + 3000;
        drawTicTacToe();
        if (computerResult) {
            finishGame(computerResult === 'draw' ? 'Unentschieden' : 'Computer gewinnt', computerResult === 'draw'
                ? 'Alle Felder sind belegt.'
                : 'Der Computer hat drei Kreise in einer Reihe gesetzt.');
        }
    }

    function drawHangman() {
        const gradient = gameContext.createLinearGradient(0, 0, 0, gameCanvas.height);
        gradient.addColorStop(0, '#241b1d');
        gradient.addColorStop(1, '#090c10');
        gameContext.fillStyle = gradient;
        gameContext.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

        gameContext.strokeStyle = '#d5bca5';
        gameContext.lineWidth = 7;
        gameContext.lineCap = 'round';
        gameContext.beginPath();
        gameContext.moveTo(90, 285);
        gameContext.lineTo(250, 285);
        gameContext.moveTo(145, 285);
        gameContext.lineTo(145, 45);
        gameContext.lineTo(270, 45);
        gameContext.lineTo(270, 82);
        gameContext.stroke();

        const parts = [
            () => { gameContext.beginPath(); gameContext.arc(270, 112, 30, 0, Math.PI * 2); gameContext.stroke(); },
            () => { gameContext.beginPath(); gameContext.moveTo(270, 142); gameContext.lineTo(270, 225); gameContext.stroke(); },
            () => { gameContext.beginPath(); gameContext.moveTo(270, 160); gameContext.lineTo(225, 195); gameContext.stroke(); },
            () => { gameContext.beginPath(); gameContext.moveTo(270, 160); gameContext.lineTo(315, 195); gameContext.stroke(); },
            () => { gameContext.beginPath(); gameContext.moveTo(270, 225); gameContext.lineTo(235, 265); gameContext.stroke(); },
            () => { gameContext.beginPath(); gameContext.moveTo(270, 225); gameContext.lineTo(305, 265); gameContext.stroke(); }
        ];
        gameContext.strokeStyle = '#ef8a7d';
        gameContext.lineWidth = 6;
        for (let index = 0; index < gameState.mistakes; index += 1) parts[index]();

        const letters = [...gameState.word].map(letter => gameState.guessed.has(letter) ? letter : '_').join(' ');
        gameContext.fillStyle = '#f4f6f7';
        gameContext.font = '500 34px "Barlow Condensed", sans-serif';
        gameContext.textAlign = 'center';
        gameContext.fillText(letters, 500, 110);
        gameContext.fillStyle = 'rgba(255,255,255,.48)';
        gameContext.font = '10px Inter, sans-serif';
        gameContext.fillText(`FEHLER  ${gameState.mistakes} / 6`, 500, 145);

        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        gameState.keys = [];
        for (let index = 0; index < alphabet.length; index += 1) {
            const column = index % 9;
            const row = Math.floor(index / 9);
            const x = 360 + column * 35;
            const y = 190 + row * 43;
            const used = gameState.guessed.has(alphabet[index]);
            gameState.keys.push({ letter: alphabet[index], x, y });
            gameContext.fillStyle = used ? 'rgba(255,255,255,.07)' : 'rgba(145,223,241,.12)';
            gameContext.strokeStyle = used ? 'rgba(255,255,255,.08)' : 'rgba(145,223,241,.35)';
            gameContext.beginPath();
            gameContext.roundRect(x, y, 28, 31, 6);
            gameContext.fill();
            gameContext.stroke();
            gameContext.fillStyle = used
                ? (gameState.word.includes(alphabet[index]) ? '#83dca9' : '#b36f69')
                : '#e8f7fa';
            gameContext.font = '600 13px Inter, sans-serif';
            gameContext.fillText(alphabet[index], x + 14, y + 20);
        }
        gameContext.textAlign = 'left';
    }

    function guessHangmanLetter(letter) {
        letter = letter.toUpperCase();
        if (!gameRunning || activeGame !== 'hangman' || !/^[A-Z]$/.test(letter)
            || gameState.guessed.has(letter)) return;
        gameState.guessed.add(letter);
        if (!gameState.word.includes(letter)) {
            gameState.mistakes += 1;
            playSoftTone(196, .25, .035);
        } else {
            playSoftTone(523.25, .2, .025);
        }
        drawHangman();
        if ([...gameState.word].every(character => gameState.guessed.has(character))) {
            finishGame('Wort erraten!', `Das Wort war ${gameState.word}.`);
        } else if (gameState.mistakes >= 6) {
            finishGame('Zu viele Fehler', `Das gesuchte Wort war ${gameState.word}.`);
        }
    }

    function gameFrame(now) {
        if (!gameRunning || teslaScreen.hidden) {
            gameAnimationFrame = 0;
            return;
        }
        const elapsed = Math.max(0, (now - gameLastTime) / 1000);
        const delta = clamp(elapsed, 0, .05);
        gameLastTime = now;
        if (activeGame === 'race') {
            const steering = Number(gameKeys.has('arrowright') || gameKeys.has('d'))
                - Number(gameKeys.has('arrowleft') || gameKeys.has('a'));
            gameState.update(delta, gameKeys.has('arrowup') || gameKeys.has('w'),
                gameKeys.has('arrowdown') || gameKeys.has('s'), steering);
            raceShellAction.disabled = !gameState.hasShell || gameState.finished;
            setScore(`${gameState.position()} / 4`);
            gameState.draw(gameContext, gameCanvas, raceCockpitImages()[0], cybertruckWheel);
            if (gameState.finished) {
                finishGame('Ziel erreicht!', `Du bist auf Platz ${gameState.position()} von 4 ins Ziel gefahren!`);
            }
        } else if (activeGame === 'car-parking') {
            gameState.update(elapsed);
            setScore(`${gameState.level} / ${gameState.totalLevels}`);
            gameState.draw(gameContext);
            if (gameState.finished) {
                if (gameState.won) {
                    finishGame('Geschafft!', `Du hast das rote Auto aus allen ${gameState.totalLevels} Parkplätzen befreit!`);
                } else {
                    finishGame('Spiel vorbei', 'Deine Leben sind aufgebraucht. Versuche es noch einmal!');
                }
            }
        } else if (activeGame === '2048') {
            setScore(gameState.score);
            gameState.draw(gameContext);
            if (gameState.finished) {
                if (gameState.won) finishGame('2048 erreicht!', `Geschafft! Dein Punktestand ist ${gameState.score}.`);
                else finishGame('Keine Züge mehr', `Das Feld ist voll. Du hast ${gameState.score} Punkte erreicht.`);
            }
        } else if (activeGame === 'frog-jump') {
            gameState.update(delta);
            setScore(gameState.score);
            gameState.draw(gameContext);
            if (gameState.finished) {
                if (gameState.won) {
                    finishGame('Geschafft!', `Du hast alle ${gameState.totalLevels} Levels mit ${gameState.score} Punkten geschafft!`);
                } else {
                    finishGame('Spiel vorbei', `Du hast ${gameState.score} Punkte erreicht und Level ${gameState.level} erreicht.`);
                }
            }
        } else if (activeGame === 'fruit-knight') {
            gameState.update(delta);
            setScore(gameState.score);
            gameState.draw(gameContext);
            if (gameState.finished) {
                finishGame('Spiel vorbei', `Du hast ${gameState.score} Punkte erreicht.`);
            }
        } else if (activeGame === 'snake') {
            snakeAccumulator += delta * 1000;
            while (snakeAccumulator >= 125 && gameRunning) {
                tickSnake();
                snakeAccumulator -= 125;
            }
            drawSnake();
        } else if (activeGame === 'breakout') {
            updateBreakout(delta);
            drawBreakout();
        } else if (activeGame === 'drive') {
            updateDrive(delta);
            drawDrive();
        } else if (activeGame === 'video-drive') {
            if (videoDriveMode !== 'video') {
                const steering = videoSteeringPointer ? videoSteeringPointer.steering
                    : Number(gameKeys.has('arrowright') || gameKeys.has('d'))
                        - Number(gameKeys.has('arrowleft') || gameKeys.has('a'));
                gameState.update(
                    delta,
                    gameKeys.has('arrowup') || gameKeys.has('w'),
                    gameKeys.has('arrowdown') || gameKeys.has('s'),
                    steering
                );
                if (videoDriveMode === 'delivery') {
                    setScore(gameState.delivery.delivered * 10);
                    updateDeliveryHud();
                } else {
                    setScore(Math.floor(gameState.distance));
                }
                gameState.draw(gameContext, gameCanvas, driveCockpit, driveRoadTexture, driveGift, drivePlayerCar, drivePlayerCarAngle);
            } else {
                updateVideoDrive(delta);
                drawVideoDrive();
            }
        } else if (activeGame === 'stars') {
            updateStars(delta);
            drawStars();
        } else if (activeGame === 'tic-tac-toe') {
            if (performance.now() >= gameState.deadline) {
                if (gameState.turn === 'player') {
                    computerTicTacToe(true);
                } else {
                    finishComputerTicTacToe();
                }
            } else {
                drawTicTacToe();
            }
        }
        gameAnimationFrame = gameRunning ? requestAnimationFrame(gameFrame) : 0;
    }

    function finishGame(title, message) {
        stopGame();
        playSoftTone(title === 'Zusammenstoß' ? 196 : 329.63, .5, .035);
        showGameOverlay(title, message, 'Nochmal spielen');
    }

    canvas.addEventListener('pointerdown', event => {
        state.dragging = true;
        state.pointerX = event.clientX;
        state.pointerY = event.clientY;
        canvas.classList.add('dragging');
        reticle.classList.add('active');
        canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener('pointermove', event => {
        if (!state.dragging) return;
        state.targetYaw -= (event.clientX - state.pointerX) * 0.95;
        state.targetPitch -= (event.clientY - state.pointerY) * 0.9;
        state.targetYaw = clamp(state.targetYaw, -350, 350);
        state.targetPitch = clamp(state.targetPitch, -180, 180);
        state.pointerX = event.clientX;
        state.pointerY = event.clientY;
    });

    canvas.addEventListener('pointerup', event => {
        state.dragging = false;
        canvas.classList.remove('dragging');
        reticle.classList.remove('active');
        canvas.releasePointerCapture(event.pointerId);
    });

    canvas.addEventListener('wheel', event => {
        event.preventDefault();
        state.targetZoom = clamp(state.targetZoom - event.deltaY * .0007, 1, 1.65);
    }, { passive: false });

    window.addEventListener('keydown', event => {
        const key = event.key.toLowerCase();
        if (!vehiclePicker.hidden) return;
        if (!outside.hidden) {
            if (!event.repeat && (key === 'e' || key === 'escape')) enterCar();
            else if (!event.repeat && key === '1') showOutsideView('front');
            else if (!event.repeat && key === '2') showOutsideView('rear');
            else if (!event.repeat && key === 'o') toggleOutsideHatch();
            return;
        }
        if (!teslaScreen.hidden) {
            if (key === 'escape') {
                event.preventDefault();
                teslaScreen.hidden = true;
                stopGame();
            } else if (activeGame === '2048' && gameRunning) {
                const directions = {
                    arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
                    arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right'
                };
                if (directions[key]) {
                    event.preventDefault();
                    if (!event.repeat) gameState.move(directions[key]);
                }
            } else if (activeGame === 'frog-jump' && gameRunning) {
                const directions = {
                    arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
                    arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right'
                };
                if (directions[key]) {
                    event.preventDefault();
                    if (!event.repeat) gameState.hop(directions[key]);
                }
            } else if (activeGame === 'snake') {
                const directions = {
                    arrowup: { x: 0, y: -1 }, w: { x: 0, y: -1 },
                    arrowdown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
                    arrowleft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
                    arrowright: { x: 1, y: 0 }, d: { x: 1, y: 0 }
                };
                if (directions[key]) {
                    event.preventDefault();
                    changeSnakeDirection(directions[key]);
                }
            } else if (activeGame === 'breakout' && ['arrowleft', 'arrowright', 'a', 'd'].includes(key)) {
                event.preventDefault();
                gameKeys.add(key);
            } else if (activeGame === 'video-drive' && videoDriveMode === 'delivery' && key === 'e') {
                event.preventDefault();
                if (!event.repeat) interactDelivery();
            } else if (activeGame === 'race' && key === 'q') {
                event.preventDefault();
                if (!event.repeat) throwRaceShell();
            } else if (activeGame === 'car-parking' && gameRunning && key === 'q') {
                event.preventDefault();
                if (!event.repeat) gameState.selectNext();
            } else if (activeGame === 'car-parking' && gameRunning && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
                event.preventDefault();
                gameState.move(key.slice(5));
            } else if (['race', 'drive', 'video-drive', 'stars'].includes(activeGame) && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(key)) {
                event.preventDefault();
                gameKeys.add(key);
            } else if (activeGame === 'hangman' && /^[a-z]$/i.test(key)) {
                event.preventDefault();
                guessHangmanLetter(key);
            }
            return;
        }
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
            event.preventDefault();
            keys.add(key);
        }
        if (key === 'r' && !event.repeat) reset();
        if (key === 'f' && !event.repeat) toggleFullscreen();
        if (key === 'c' && !event.repeat) switchCamera();
        if (key === 'o' && !event.repeat) toggleDoor();
        if (key === 'x' && !event.repeat) toggleWipers();
        if (key === 'e' && !event.repeat) exitCar();
        if (key === 'h' && !event.repeat) playHorn();
    });

    window.addEventListener('keyup', event => {
        keys.delete(event.key.toLowerCase());
        gameKeys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
        keys.clear();
        gameKeys.clear();
        videoSteeringPointer = null;
        fruitSwipePointer = null;
        parkingPointer = null;
    });
    window.addEventListener('resize', resize);

    document.querySelectorAll('[data-key]').forEach(button => {
        const press = event => {
            event.preventDefault();
            keys.add(button.dataset.key.toLowerCase());
            button.setPointerCapture(event.pointerId);
        };
        const release = () => keys.delete(button.dataset.key.toLowerCase());
        button.addEventListener('pointerdown', press);
        button.addEventListener('pointerup', release);
        button.addEventListener('pointercancel', release);
    });

    document.getElementById('change-vehicle').addEventListener('click', () => {
        reset();
        viewer.inert = true;
        vehiclePicker.hidden = false;
        vehiclePicker.querySelector(`[data-vehicle="${activeVehicle}"]`).focus();
    });
    vehiclePicker.querySelectorAll('[data-vehicle]').forEach(button => {
        button.addEventListener('click', () => {
            hornAudio.pause();
            cybertruckHornAudio.pause();
            activeVehicle = button.dataset.vehicle;
            views = vehicleViews[activeVehicle];
            outsideOpen = outsideOpenByVehicle[activeVehicle];
            activeView = 0;
            viewer.dataset.vehicle = activeVehicle;
            document.getElementById('camera-label').textContent = views[0].name;
            reset();
            updateWiperButton();
            vehiclePicker.hidden = true;
            viewer.inert = false;
            document.getElementById('change-vehicle').focus();
        });
    });

    document.getElementById('reset').addEventListener('click', reset);
    document.getElementById('exit-car').addEventListener('click', exitCar);
    document.getElementById('enter-car').addEventListener('click', enterCar);
    outsideFront.addEventListener('click', () => showOutsideView('front'));
    outsideRear.addEventListener('click', () => showOutsideView('rear'));
    outsideAction.addEventListener('click', toggleOutsideHatch);
    outsideHotspot.addEventListener('click', toggleOutsideHatch);
    outsidePickup.addEventListener('click', () => {
        if (!deliveryOutside) return;
        if (gameState.depotPickup()) renderOutside();
        else outsideDeliveryStatus.textContent = 'Am Depot anhalten und zuerst das getragene Geschenk verstauen.';
    });
    outsideTransfer.addEventListener('click', () => {
        if (!deliveryOutside) return;
        if (gameState.transferGift(outsideView)) renderOutside();
        else outsideDeliveryStatus.textContent = 'Öffne die Klappe und prüfe, ob Platz oder ein Geschenk vorhanden ist.';
    });
    document.getElementById('outside-walk').addEventListener('click', closeDeliveryOutside);
    document.getElementById('screen-hotspot').addEventListener('click', () => {
        returnToGamePicker();
        teslaScreen.hidden = false;
    });
    document.getElementById('close-screen').addEventListener('click', () => {
        teslaScreen.hidden = true;
        stopGame();
    });
    document.querySelectorAll('[data-game]').forEach(button => {
        button.addEventListener('pointerenter', () => playGameHoverSound(button));
        button.addEventListener('focus', () => playGameHoverSound(button));
        const clearHoveredCard = () => {
            if (hoveredGameCard === button) hoveredGameCard = null;
        };
        button.addEventListener('pointerleave', clearHoveredCard);
        button.addEventListener('blur', clearHoveredCard);
        button.addEventListener('click', () => openGame(button.dataset.game));
    });
    document.getElementById('game-start').addEventListener('click', startGame);
    document.getElementById('frog-play').addEventListener('click', () => {
        if (activeGame !== 'frog-jump' || gameRunning) return;
        gameState.draw(gameContext);
        frogTitleScreen.hidden = true;
        frogInstructions.hidden = false;
        document.getElementById('frog-begin').focus({ preventScroll: true });
    });
    document.getElementById('frog-begin').addEventListener('click', startGame);
    document.getElementById('game-restart').addEventListener('click', startGame);
    deliveryAction.addEventListener('click', interactDelivery);
    document.getElementById('back-games').addEventListener('click', returnToGamePicker);
    driveModes.addEventListener('click', event => {
        const button = event.target.closest('button[data-drive-mode]');
        if (!button || button.dataset.driveMode === videoDriveMode) return;
        videoDriveMode = button.dataset.driveMode;
        openGame('video-drive');
    });
    gameCanvas.addEventListener('pointermove', event => {
        if (activeGame === 'breakout' && gameRunning) movePaddleTo(event.clientX);
        if (gameRunning && activeGame === 'car-parking' && parkingPointer
            && event.pointerId === parkingPointer.id && gameState.level === parkingPointer.level) {
            const bounds = gameCanvas.getBoundingClientRect();
            const car = gameState.cars[gameState.selected];
            const coordinate = car.axis === 'h' ? event.clientX : event.clientY;
            const scale = car.axis === 'h' ? gameCanvas.width / bounds.width : gameCanvas.height / bounds.height;
            const desired = parkingPointer.startPosition
                + Math.round((coordinate - parkingPointer.startCoordinate) * scale / window.CarParking.board.cell);
            let current = car.axis === 'h' ? car.x : car.y;
            while (current !== desired) {
                const direction = car.axis === 'h' ? (desired > current ? 'right' : 'left')
                    : (desired > current ? 'down' : 'up');
                if (!gameState.move(direction)) break;
                current = car.axis === 'h' ? car.x : car.y;
            }
        }
        if (gameRunning && activeGame === 'fruit-knight' && fruitSwipePointer
            && event.pointerId === fruitSwipePointer.id) {
            const bounds = gameCanvas.getBoundingClientRect();
            const x = (event.clientX - bounds.left) * gameCanvas.width / bounds.width;
            const y = (event.clientY - bounds.top) * gameCanvas.height / bounds.height;
            gameState.slice(fruitSwipePointer.x, fruitSwipePointer.y, x, y);
            fruitSwipePointer.x = x;
            fruitSwipePointer.y = y;
        }
        if (videoSteeringPointer && event.pointerId === videoSteeringPointer.id) {
            const bounds = gameCanvas.getBoundingClientRect();
            const distance = (event.clientX - videoSteeringPointer.startX) * gameCanvas.width / bounds.width;
            videoSteeringPointer.steering = clamp(distance / 70, -1, 1);
        }
    });
    gameCanvas.addEventListener('pointerdown', event => {
        if (!gameRunning) return;
        const bounds = gameCanvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) * gameCanvas.width / bounds.width;
        const y = (event.clientY - bounds.top) * gameCanvas.height / bounds.height;
        const wheel = activeGame === 'video-drive'
            ? videoDriveMode !== 'video' && (!gameState.delivery || !gameState.delivery.onFoot)
                ? gameState.wheelBounds(gameCanvas.height)
                : videoDriveMode === 'video' ? videoWheelBounds() : null
            : null;
        if (activeGame === '2048' && gameState.newGameAt(x, y)) {
            setScore(gameState.score);
            gameState.draw(gameContext);
            event.preventDefault();
        } else if (activeGame === '2048' && !game2048Pointer && event.isPrimary && event.button === 0) {
            game2048Pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
            gameCanvas.setPointerCapture(event.pointerId);
            event.preventDefault();
        } else if (activeGame === 'car-parking' && !parkingPointer && event.isPrimary && event.button === 0
            && gameState.selectAt(x, y)) {
            const car = gameState.cars[gameState.selected];
            parkingPointer = {
                id: event.pointerId, level: gameState.level,
                startCoordinate: car.axis === 'h' ? event.clientX : event.clientY,
                startPosition: car.axis === 'h' ? car.x : car.y
            };
            gameCanvas.setPointerCapture(event.pointerId);
            event.preventDefault();
        } else if (activeGame === 'fruit-knight' && !fruitSwipePointer && event.isPrimary && event.button === 0) {
            fruitSwipePointer = { id: event.pointerId, x, y };
            gameState.beginSwipe();
            gameCanvas.setPointerCapture(event.pointerId);
            event.preventDefault();
        } else if (activeGame === 'video-drive' && !videoSteeringPointer
            && wheel && Math.hypot((x - wheel.x) / wheel.rx, (y - wheel.y) / wheel.ry) <= 1) {
            videoSteeringPointer = { id: event.pointerId, startX: event.clientX, steering: 0 };
            gameCanvas.setPointerCapture(event.pointerId);
            event.preventDefault();
        } else if (activeGame === 'tic-tac-toe') {
            const column = Math.floor((x - gameState.boardLeft) / gameState.cellSize);
            const row = Math.floor((y - gameState.boardTop) / gameState.cellSize);
            if (column >= 0 && column < 3 && row >= 0 && row < 3) playTicTacToe(row * 3 + column);
        } else if (activeGame === 'hangman') {
            const key = gameState.keys.find(item =>
                x >= item.x && x <= item.x + 28 && y >= item.y && y <= item.y + 31
            );
            if (key) guessHangmanLetter(key.letter);
        }
    });
    const releaseVideoSteering = event => {
        if (game2048Pointer && event.pointerId === game2048Pointer.id) {
            const deltaX = event.clientX - game2048Pointer.x;
            const deltaY = event.clientY - game2048Pointer.y;
            if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= 24) {
                gameState.move(Math.abs(deltaX) > Math.abs(deltaY)
                    ? (deltaX > 0 ? 'right' : 'left')
                    : (deltaY > 0 ? 'down' : 'up'));
            }
            game2048Pointer = null;
        }
        if (videoSteeringPointer && event.pointerId === videoSteeringPointer.id) {
            videoSteeringPointer = null;
        }
        if (fruitSwipePointer && event.pointerId === fruitSwipePointer.id) fruitSwipePointer = null;
        if (parkingPointer && event.pointerId === parkingPointer.id) parkingPointer = null;
    };
    gameCanvas.addEventListener('pointerup', releaseVideoSteering);
    gameCanvas.addEventListener('pointercancel', releaseVideoSteering);
    gameCanvas.addEventListener('lostpointercapture', releaseVideoSteering);

    function stepNewGame(direction) {
        if (activeGame === 'race') {
            if (direction === 'left' || direction === 'right') {
                gameState.lane = clamp(gameState.lane + (direction === 'left' ? -.15 : .15), -1.3, 1.3);
            } else {
                gameState.speed = clamp(gameState.speed + (direction === 'up' ? 5 : -5), 0, 52);
            }
        } else if (activeGame === 'video-drive') {
            if (gameState.delivery && gameState.delivery.onFoot) return;
            if (direction === 'left' || direction === 'right') {
                gameState.steering = direction === 'left' ? -1 : 1;
            } else {
                gameState.speed = clamp(gameState.speed + (direction === 'up' ? 8 : -8), -40, 120);
            }
        } else if (activeGame === 'stars') {
            if (direction === 'left' || direction === 'right') {
                gameState.x = clamp(gameState.x + (direction === 'left' ? -20 : 20), 16, gameCanvas.width - 16);
            } else {
                gameState.y = clamp(gameState.y + (direction === 'up' ? -20 : 20), 16, gameCanvas.height - 16);
            }
        }
    }

    document.querySelectorAll('[data-direction]').forEach(button => {
        const directionKey = `arrow${button.dataset.direction}`;
        button.addEventListener('pointerdown', event => {
            if (!gameRunning || !['race', 'video-drive', 'stars'].includes(activeGame)) return;
            event.preventDefault();
            if (activeGame !== 'race') stepNewGame(button.dataset.direction);
            gameKeys.add(directionKey);
            button.setPointerCapture(event.pointerId);
        });
        const releaseDirection = () => gameKeys.delete(directionKey);
        button.addEventListener('pointerup', releaseDirection);
        button.addEventListener('pointercancel', releaseDirection);
        button.addEventListener('lostpointercapture', releaseDirection);
        button.addEventListener('click', event => {
            const direction = button.dataset.direction;
            if (activeGame === '2048' && gameRunning) gameState.move(direction);
            if (activeGame === 'frog-jump' && gameRunning) gameState.hop(direction);
            if (activeGame === 'car-parking' && gameRunning) gameState.move(direction);
            if (event.detail === 0 && gameRunning && ['race', 'video-drive', 'stars'].includes(activeGame)) {
                stepNewGame(direction);
            }
            const directions = {
                up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
                left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
            };
            if (activeGame === 'snake') changeSnakeDirection(directions[direction]);
            if (activeGame === 'breakout' && gameRunning) {
                gameState.paddle.x += direction === 'left' ? -56 : direction === 'right' ? 56 : 0;
                gameState.paddle.x = clamp(gameState.paddle.x, 0, gameState.width - gameState.paddle.width);
            }
            if (activeGame === 'drive' && gameRunning) {
                if (direction === 'left' || direction === 'right') {
                    gameState.carPosition += direction === 'left' ? -.2 : .2;
                    gameState.carPosition = clamp(gameState.carPosition, -.85, .85);
                } else if (direction === 'up') {
                    gameState.speed = clamp(gameState.speed + 12, 0, 160);
                } else if (direction === 'down') {
                    gameState.speed = clamp(gameState.speed - 12, 0, 160);
                }
            }
        });
    });
    document.querySelector('.brand').addEventListener('click', event => {
        event.preventDefault();
        reset();
    });
    document.getElementById('fullscreen').addEventListener('click', toggleFullscreen);
    document.getElementById('camera-view').addEventListener('click', switchCamera);
    raceShellAction.addEventListener('click', throwRaceShell);
    document.getElementById('door').addEventListener('click', toggleDoor);
    document.getElementById('wiper-toggle').addEventListener('click', toggleWipers);
    document.getElementById('passenger-door').addEventListener('click', () => animateCybertruckPart('passenger'));
    document.getElementById('rear-seat-toggle').addEventListener('click', () => animateCybertruckPart('seat'));
    soundButton.addEventListener('click', toggleSound);

    Object.values(vehicleViews).flat().forEach(view => view.image.addEventListener('error', () => {
        statusOutput.textContent = 'Bild konnte nicht geladen werden';
        console.error(`Das Kamerabild konnte nicht geladen werden: ${view.src}`);
    }));
    [cybertruckBackground, cybertruckWheel, cybertruckDoor, cybertruckPassengerDoor, cybertruckSeatUp].forEach(image => image.addEventListener('error', () => {
        statusOutput.textContent = 'Cybertruck-Bild konnte nicht geladen werden';
        console.error(`Das Cybertruck-Bild konnte nicht geladen werden: ${image.src}`);
    }));

    resize();
    updateWiperButton();
    vehiclePicker.querySelector('[data-vehicle]').focus();
    requestAnimationFrame(frame);
})();
