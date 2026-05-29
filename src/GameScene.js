class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        const colors = ['blue', 'green', 'pink', 'purple', 'red', 'yellow'];
        const shapes = ['circle', 'rhombus', 'square'];
        for (const color of colors) {
            for (const shape of shapes) {
                this.load.image(`${color}_${shape}`, `assets/${color}_body_${shape}.png`);
            }
        }
        this.load.image('smile', 'assets/face_smile_open_eye.png');
        this.load.image('frown', 'assets/face_frown_open_eye.png');
        this.load.image('frown_closed', 'assets/face_frown_closed_eye.png');
    }

    create() {
        this.COLORS = ['blue', 'green', 'pink', 'purple', 'red', 'yellow'];
        this.SHAPES = ['circle', 'rhombus', 'square'];
        this.FACES = ['smile', 'frown'];
        this.LEVELS = [
            null,
            { total: 9,  correct: 2, showTime: 3000, selectTime: 10 },
            { total: 12, correct: 2, showTime: 3000, selectTime: 9  },
            { total: 16, correct: 3, showTime: 2500, selectTime: 8  },
            { total: 20, correct: 3, showTime: 2500, selectTime: 7  },
            { total: 25, correct: 4, showTime: 2000, selectTime: 6.5},
            { total: 30, correct: 4, showTime: 2000, selectTime: 6  },
            { total: 35, correct: 5, showTime: 1500, selectTime: 5.5},
            { total: 40, correct: 5, showTime: 1500, selectTime: 5  },
            { total: 45, correct: 6, showTime: 1200, selectTime: 4.5},
            { total: 50, correct: 7, showTime: 1000, selectTime: 4  },
        ];
        this.level = 1;
        this.objects = [];
        this.characters = [];
        this.timerEvent = null;
        this.startLevel();
    }

    startLevel() {
        this.cfg = this.LEVELS[this.level];
        this.errors = 0;
        this.found = 0;
        this.maxErrors = Math.max(1, Math.floor(this.cfg.total / 10));
        this.phase = 'init';
        this.characters = [];
        this.objects = [];
        this.timerEvent = null;
        this.levelText = null;
        this.timerText = null;
        this.foundText = null;
        this.errorText = null;

        this.target = {
            color: Phaser.Utils.Array.GetRandom(this.COLORS),
            shape: Phaser.Utils.Array.GetRandom(this.SHAPES),
            face: Phaser.Utils.Array.GetRandom(this.FACES)
        };

        this.showTarget();
    }

    showTarget() {
        this.phase = 'show';
        const cx = 400, cy = 260;

        this.makeText(cx, 40, `Level ${this.level}`, 48, '#222', true);
        this.makeText(cx, 95, 'Remember this body!', 24, '#999');

        const bodyKey = `${this.target.color}_${this.target.shape}`;
        this.objects.push(this.add.image(cx, cy, bodyKey).setScale(0.85));
        this.objects.push(this.add.image(cx, cy, this.target.face).setScale(0.85));

        const desc = `${this.cap(this.target.color)} ${this.cap(this.target.shape)} ${this.cap(this.target.face)}`;
        this.makeText(cx, cy + 115, desc, 18, '#bbb');

        const bw = 320, bh = 14, by = 470;
        this.objects.push(this.add.rectangle(cx, by, bw + 4, bh + 4, 0xaaaaaa).setOrigin(0.5));
        const fill = this.add.rectangle(cx - bw / 2, by, bw, bh, 0x66bb6a).setOrigin(0, 0.5);
        this.objects.push(fill);

        this.tweens.add({
            targets: fill,
            width: 0,
            duration: this.cfg.showTime,
            ease: 'Linear'
        });

        this.time.delayedCall(this.cfg.showTime, () => {
            this.cleanup();
            this.showTransition();
        });
    }

    showTransition() {
        this.phase = 'transition';
        const cx = 400, cy = 300;
        const goText = this.add.text(cx, cy, 'FIND THEM!', {
            fontSize: '56px', fontFamily: 'Arial', color: '#ff6f00', fontStyle: 'bold'
        }).setOrigin(0.5);
        this.objects.push(goText);

        this.tweens.add({
            targets: goText,
            scaleX: 1.4, scaleY: 1.4, alpha: 0,
            duration: 700,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this.cleanup();
                this.startSelect();
            }
        });
    }

    startSelect() {
        this.phase = 'select';
        this.timeLeft = this.cfg.selectTime;

        this.createGrid();

        this.objects.push(this.add.rectangle(400, 28, 800, 54, 0xf0f0f0).setDepth(10));
        this.objects.push(this.add.rectangle(400, 55, 800, 2, 0xdddddd).setDepth(10));

        this.levelText = this.add.text(16, 14, `Level ${this.level}`, {
            fontSize: '22px', fontFamily: 'Arial', color: '#333', fontStyle: 'bold'
        }).setDepth(11);
        this.objects.push(this.levelText);

        this.timerText = this.add.text(400, 14, '', {
            fontSize: '24px', fontFamily: 'Arial', color: '#e53935', fontStyle: 'bold'
        }).setOrigin(0.5, 0).setDepth(11);
        this.objects.push(this.timerText);

        this.foundText = this.add.text(784, 8, '', {
            fontSize: '18px', fontFamily: 'Arial', color: '#43a047'
        }).setOrigin(1, 0).setDepth(11);
        this.objects.push(this.foundText);

        this.errorText = this.add.text(784, 32, '', {
            fontSize: '15px', fontFamily: 'Arial', color: '#e53935'
        }).setOrigin(1, 0).setDepth(11);
        this.objects.push(this.errorText);

        this.updateHUD();

        this.timerEvent = this.time.addEvent({
            delay: 100,
            loop: true,
            callback: () => {
                this.timeLeft -= 0.1;
                if (this.timeLeft <= 0) {
                    this.timeLeft = 0;
                    this.stopTimer();
                    this.endLevel(false, "Time's up!");
                    return;
                }
                this.updateHUD();
            }
        });
    }

    createGrid() {
        const total = this.cfg.total;
        const cols = Math.ceil(Math.sqrt(total * (780 / 520)));
        const rows = Math.ceil(total / cols);
        const marginTop = 65;
        const pad = 20;
        const areaW = 800 - pad * 2;
        const areaH = 600 - marginTop - pad;
        const cellW = areaW / cols;
        const cellH = areaH / rows;
        const scale = Math.min(cellW, cellH) / 140 * 0.82;

        const chars = [];

        for (let i = 0; i < this.cfg.correct; i++) {
            chars.push({
                color: this.target.color,
                shape: this.target.shape,
                face: this.target.face,
                isCorrect: true,
                found: false
            });
        }

        const nearMatchChance = Math.min(0.55, this.level * 0.055);
        for (let i = this.cfg.correct; i < total; i++) {
            let color, shape, face;
            if (Math.random() < nearMatchChance) {
                const strategy = Phaser.Utils.Array.GetRandom([0, 1, 2]);
                if (strategy === 0) {
                    color = this.target.color;
                    shape = this.target.shape;
                    face = this.other(this.FACES, this.target.face);
                } else if (strategy === 1) {
                    color = this.target.color;
                    shape = this.other(this.SHAPES, this.target.shape);
                    face = this.target.face;
                } else {
                    color = this.other(this.COLORS, this.target.color);
                    shape = this.target.shape;
                    face = this.target.face;
                }
            } else {
                do {
                    color = Phaser.Utils.Array.GetRandom(this.COLORS);
                    shape = Phaser.Utils.Array.GetRandom(this.SHAPES);
                    face = Phaser.Utils.Array.GetRandom(this.FACES);
                } while (color === this.target.color && shape === this.target.shape && face === this.target.face);
            }
            chars.push({ color, shape, face, isCorrect: false, found: false });
        }

        Phaser.Utils.Array.Shuffle(chars);

        for (let i = 0; i < chars.length; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = pad + col * cellW + cellW / 2;
            const y = marginTop + row * cellH + cellH / 2;

            const c = chars[i];
            const bodyKey = `${c.color}_${c.shape}`;

            const bodyImg = this.add.image(x, y, bodyKey).setScale(0).setAlpha(0).setInteractive({ useHandCursor: true });
            const faceImg = this.add.image(x, y, c.face).setScale(0).setAlpha(0);

            this.tweens.add({
                targets: [bodyImg, faceImg],
                alpha: 1, scaleX: scale, scaleY: scale,
                duration: 250, delay: i * 15, ease: 'Back.easeOut'
            });

            const onOver = () => {
                if (this.phase === 'select' && !c.found) {
                    this.tweens.add({ targets: [bodyImg, faceImg], scaleX: scale * 1.12, scaleY: scale * 1.12, duration: 80 });
                }
            };
            const onOut = () => {
                if (!c.found) {
                    this.tweens.add({ targets: [bodyImg, faceImg], scaleX: scale, scaleY: scale, duration: 80 });
                }
            };

            bodyImg.on('pointerover', onOver);
            bodyImg.on('pointerout', onOut);
            faceImg.setInteractive({ useHandCursor: true });
            faceImg.on('pointerover', onOver);
            faceImg.on('pointerout', onOut);

            bodyImg.on('pointerdown', () => this.handleClick(c, bodyImg, faceImg, scale));
            faceImg.on('pointerdown', () => this.handleClick(c, bodyImg, faceImg, scale));

            c.bodyImg = bodyImg;
            c.faceImg = faceImg;
            c.scale = scale;
            this.characters.push(c);
        }
    }

    handleClick(c, bodyImg, faceImg, scale) {
        if (this.phase !== 'select' || c.found) return;

        if (c.isCorrect) {
            c.found = true;
            this.found++;
            faceImg.setTexture('frown_closed');
            bodyImg.setTint(0x88ff88);
            this.time.delayedCall(250, () => { if (bodyImg.active) bodyImg.clearTint(); });
            this.tweens.add({ targets: [bodyImg, faceImg], scaleX: scale * 0.92, scaleY: scale * 0.92, duration: 150 });
            this.updateHUD();
            if (this.found >= this.cfg.correct) {
                this.stopTimer();
                this.time.delayedCall(400, () => this.endLevel(true));
            }
        } else {
            this.errors++;
            bodyImg.setTint(0xff5555);
            this.time.delayedCall(300, () => { if (bodyImg.active) bodyImg.clearTint(); });
            this.tweens.add({
                targets: [bodyImg, faceImg],
                x: '+=6', duration: 40, yoyo: true, repeat: 2
            });
            this.updateHUD();
            if (this.errors >= this.maxErrors) {
                this.stopTimer();
                this.time.delayedCall(350, () => this.endLevel(false, 'Too many errors!'));
            }
        }
    }

    updateHUD() {
        if (this.timerText) {
            const t = this.timeLeft;
            this.timerText.setText(`${t.toFixed(1)}s`);
            this.timerText.setColor(t <= 3 ? '#e53935' : '#ff8f00');
        }
        if (this.foundText) this.foundText.setText(`Found: ${this.found}/${this.cfg.correct}`);
        if (this.errorText) {
            this.errorText.setText(`Errors: ${this.errors}/${this.maxErrors}`);
            this.errorText.setColor(this.errors >= this.maxErrors - 1 ? '#e53935' : '#ff8f00');
        }
    }

    endLevel(success, message) {
        this.phase = 'result';
        this.cleanup();

        const cx = 400, cy = 300;

        if (success) {
            const isLast = this.level >= 10;
            this.makeText(cx, cy - 90, isLast ? 'You Won!' : `Level ${this.level} Complete!`, 46, '#43a047', true);

            const stars = this.errors === 0 ? '\u2605 \u2605 \u2605' : (this.errors <= this.maxErrors / 2 ? '\u2605 \u2605 \u2606' : '\u2605 \u2606 \u2606');
            this.makeText(cx, cy - 30, stars, 40, '#ffc107');

            this.makeText(cx, cy + 15, `Errors: ${this.errors} / ${this.maxErrors}`, 18, '#aaa');

            const label = isLast ? 'Play Again' : 'Next Level';
            const btn = this.add.text(cx, cy + 80, label, {
                fontSize: '28px', fontFamily: 'Arial', color: '#fff',
                backgroundColor: '#43a047', padding: { x: 28, y: 14 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });
            this.objects.push(btn);

            btn.on('pointerover', () => btn.setBackgroundColor('#2e7d32'));
            btn.on('pointerout', () => btn.setBackgroundColor('#43a047'));
            btn.on('pointerdown', () => {
                this.level = isLast ? 1 : this.level + 1;
                this.cleanup();
                this.startLevel();
            });
        } else {
            this.makeText(cx, cy - 80, `Level ${this.level} Failed`, 46, '#e53935', true);
            if (message) this.makeText(cx, cy - 20, message, 22, '#999');
            this.makeText(cx, cy + 20, `Found: ${this.found}/${this.cfg.correct}   Errors: ${this.errors}/${this.maxErrors}`, 18, '#bbb');

            const btn = this.add.text(cx, cy + 80, 'Retry', {
                fontSize: '28px', fontFamily: 'Arial', color: '#fff',
                backgroundColor: '#e53935', padding: { x: 28, y: 14 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });
            this.objects.push(btn);

            btn.on('pointerover', () => btn.setBackgroundColor('#c62828'));
            btn.on('pointerout', () => btn.setBackgroundColor('#e53935'));
            btn.on('pointerdown', () => {
                this.cleanup();
                this.startLevel();
            });
        }
    }

    stopTimer() {
        if (this.timerEvent) {
            this.timerEvent.remove();
            this.timerEvent = null;
        }
    }

    cleanup() {
        this.stopTimer();
        for (const obj of this.objects) {
            if (obj && obj.active) obj.destroy();
        }
        this.objects = [];
        for (const c of this.characters) {
            if (c.bodyImg && c.bodyImg.active) c.bodyImg.destroy();
            if (c.faceImg && c.faceImg.active) c.faceImg.destroy();
        }
        this.characters = [];
        this.levelText = null;
        this.timerText = null;
        this.foundText = null;
        this.errorText = null;
    }

    makeText(x, y, text, size, color, bold) {
        const t = this.add.text(x, y, text, {
            fontSize: `${size}px`, fontFamily: 'Arial', color,
            fontStyle: bold ? 'bold' : 'normal'
        }).setOrigin(0.5);
        this.objects.push(t);
        return t;
    }

    cap(s) {
        return s.charAt(0).toUpperCase() + s.slice(1);
    }

    other(arr, val) {
        return Phaser.Utils.Array.GetRandom(arr.filter(v => v !== val));
    }
}
