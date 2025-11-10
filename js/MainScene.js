// js/MainScene.js

class MainScene extends Phaser.Scene {

    constructor() {
        super({ key: 'MainScene' });
    }

    preload() {
        let graphics = this.make.graphics();

        // 1. Гравець (Зелений квадрат)
        graphics.fillStyle(0x00ff00);
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('player_placeholder', 64, 64);

        // 2. Стіни (Сірий квадрат)
        graphics.fillStyle(0x808080);
        graphics.fillRect(0, 0, 64, 64);
        graphics.generateTexture('wall_placeholder', 64, 64);
        
        // 3. Хітбокс Списа (Червоний прямокутник, напівпрозорий)
        // GDD 2.3: Size (W, H) (1.5, 0.5). -> 96x32 [1]
        graphics.fillStyle(0xff0000, 0.5);
        graphics.fillRect(0, 0, 96, 32);
        graphics.generateTexture('spear_hitbox', 96, 32);

        // 4. Хітбокс AOE (Синій круг, напівпрозорий)
        // GDD 2.3: HitboxRadius 2.0. -> 64px радіус [1]
        graphics.fillStyle(0x0000ff, 0.5);
        graphics.fillCircle(64, 64, 64); // Радіус 64px
        graphics.generateTexture('aoe_hitbox', 128, 128);
        
        graphics.destroy();
    }

    create() {
        // --- ОНОВЛЕНО: Забороняємо контекстне меню (ПКМ) ---
        this.input.mouse.disableContextMenu();

        // --- Створення WORLD_SOLID (з Етапу 1) ---
        this.worldSolid = this.physics.add.staticGroup();
        this.worldSolid.create(400, 580, 'wall_placeholder').setScale(12.5, 1).refreshBody();
        this.worldSolid.create(10, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(790, 300, 'wall_placeholder').setScale(1, 9).refreshBody();
        this.worldSolid.create(400, 10, 'wall_placeholder').setScale(12.5, 1).refreshBody();

        // --- Створення Hitbox-ів (для Етапу 2) ---
        // 1. Хітбокс Списа
        this.playerSpearHitbox = this.physics.add.sprite(0, 0, 'spear_hitbox');
        this.playerSpearHitbox.body.setAllowGravity(false).setEnable(false);
        this.playerSpearHitbox.setVisible(false);

        // 2. Хітбокс AOE
        this.playerAoeHitbox = this.physics.add.sprite(0, 0, 'aoe_hitbox');
        this.playerAoeHitbox.body.setAllowGravity(false).setEnable(false);
        // GDD 2.3: Shape: Circle. [1]
        this.playerAoeHitbox.body.setCircle(64);
        this.playerAoeHitbox.setVisible(false);

        // --- Створення Гравця ---
        this.player = new Player(this, 400, 300, this.playerSpearHitbox, this.playerAoeHitbox);

        // --- Реалізація Матриці Зіткнень (GDD 7.1) ---
        this.physics.add.collider(this.player, this.worldSolid); [1]
        
        // --- Налаштування UI (ОНОВЛЕНО) ---
        const uiTextStyle = { fontSize: '18px', fill: '#ffffff' };
        this.add.text(580, 20, 'Керування:', uiTextStyle);
        this.add.text(580, 40, 'W / A / S: Рух', uiTextStyle);
        this.add.text(580, 60, 'ЛКМ: Атака AOE', uiTextStyle);
        this.add.text(580, 80, 'ПКМ: Атака Списом', uiTextStyle);

        this.stateText = this.add.text(20, 20, 'State: IDLE', uiTextStyle);
        this.spearCdText = this.add.text(20, 50, 'Spear: READY', uiTextStyle);
        this.aoeCdText = this.add.text(20, 80, 'AOE: READY', uiTextStyle);
    }

    update(time, delta) {
        // Викликаємо update гравця в кожному кадрі
        this.player.update();

        // Оновлюємо UI для налагодження
        this.stateText.setText('State: ' + this.player.playerState);
        this.updateCooldownText(this.spearCdText, 'Spear', this.player.nextSpearTime);
        this.updateCooldownText(this.aoeCdText, 'AOE', this.player.nextAoeTime);
    }

    updateCooldownText(textElement, attackName, nextReadyTime) {
        const currentTime = this.time.now;
        if (currentTime < nextReadyTime) {
            const remaining = ((nextReadyTime - currentTime) / 1000).toFixed(1);
            textElement.setText(`${attackName} CD: ${remaining}s`);
            textElement.setFill('#ff0000'); // Червоний
        } else {
            textElement.setText(`${attackName}: READY`);
            textElement.setFill('#00ff00'); // Зелений
        }
    }
}