// js/Player.js

class Player extends Phaser.Physics.Arcade.Sprite {

    // Оновлюємо конструктор, щоб він приймав об'єкти хітбоксів, створені у сцені
    constructor(scene, x, y, spearHitbox, aoeHitbox) {
        super(scene, x, y, 'player_placeholder');
        this.scene = scene;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        // --- Реалізація Таблиці 2.1: Параметри фізики --- [1]
        this.body.setMaxVelocity(GDD_CONFIG.MAX_MOVE_SPEED, GDD_CONFIG.MAX_FALL_SPEED);
        this.body.setDragX(GDD_CONFIG.HORIZONTAL_DECELERATION);
        this.setCollideWorldBounds(true);

        // --- Реалізація Таблиці 2.2: Кінцевий автомат (FSM) --- [1]
        this.playerState = 'IDLE'; // Початковий стан
        this.facing = 1; // 1 = вправо, -1 = вліво

        // --- Налаштування керування (ОНОВЛЕНО) ---
        // GDD 2.1: 'Керований політ' -> W [1]
        this.flightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        
        // GDD 2.1: Горизонтальний рух -> A/D [1]
        this.moveLeftKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.moveRightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D); // Оновлено з S на D

        // Керування атаками тепер обробляється через мишу (див. handleFSM)

        // --- Реалізація Таблиці 2.3: Кулдауни --- [1]
        this.spearCooldown = 500; // 0.5s [1]
        this.aoeCooldown = 10000; // 10.0s [1]
        
        this.nextSpearTime = 0; // Час, коли атака буде готова
        this.nextAoeTime = 0;

        // --- Реалізація Таблиці 2.3: Hitbox-и --- [1]
        this.spearHitbox = spearHitbox;
        this.aoeHitbox = aoeHitbox;
    }

    update() {
        // Порядок важливий: FSM вирішує стан, фізика діє на основі стану
        this.handleFSM();
        this.handlePhysics();
        this.handleVelocityClamping();
        
        // Хітбокси повинні слідувати за гравцем, навіть коли вимкнені
        this.updateHitboxPositions();
    }

    handleFSM() {
        // Не дозволяємо нові дії, поки не завершиться атака [1]
        if (this.playerState === 'ATTACK_SPEAR' ||
           this.playerState === 'ATTACK_AOE') {
            return; 
        }

        // --- Перевірка Атак (ОНОВЛЕНО: Керування мишею) ---
        const pointer = this.scene.input.activePointer;
        // GDD 2.3: Звичайна атака -> ЛКМ [1]
        const attackSpearInput = pointer.leftButtonDown();   // Оновлено з rightButtonDown()
        // GDD 2.3: АОЕ атака -> ПКМ [1]
        const attackAoeInput = pointer.rightButtonDown(); // Оновлено з leftButtonDown()
        const currentTime = this.scene.time.now;

        // GDD 2.2: Умова: Input.AttackSpear == pressed... [1]
        if (attackSpearInput && currentTime > this.nextSpearTime) {
            this.enterState('ATTACK_SPEAR');
            return; // Вийти з FSM
        }

        // GDD 2.2: Умова: Input.AttackAOE == pressed... [1]
        if (attackAoeInput && currentTime > this.nextAoeTime) {
            this.enterState('ATTACK_AOE');
            return; // Вийти з FSM
        }

        // --- Логіка Руху (ОНОВЛЕНО: W/A/D) ---
        const horizontalInput = (this.moveLeftKey.isDown? -1 : (this.moveRightKey.isDown? 1 : 0)); // A/D
        const flightInput = this.flightKey.isDown; // W

        switch (this.playerState) {
            case 'IDLE':
                // GDD 2.2: Перехід IDLE -> FLY_MOVE [1]
                if (horizontalInput!== 0 ||
                   flightInput) {
                    this.enterState('FLY_MOVE');
                }
                break;
            
            case 'FLY_MOVE':
                // GDD 2.2: Перехід FLY_MOVE -> IDLE [1]
                if (horizontalInput === 0 &&!flightInput) {
                    this.enterState('IDLE');
                }
                break;
        }
    }

    // Нова функція для керування входом у стани
    enterState(newState) {
        this.playerState = newState;
        const currentTime = this.scene.time.now;

        switch (newState) {
            case 'ATTACK_SPEAR':
                // GDD 2.3: Cooldown 0.5s, ActiveDuration 0.2s [1]
                this.nextSpearTime = currentTime + this.spearCooldown;
                this.stopMovement(); // Атака блокує рух [1]
                this.activateHitbox('spear');

                // GDD 2.2: Event.AnimationFinished -> IDLE (імітуємо таймером) [1]
                this.scene.time.delayedCall(200, () => { // 0.2s = 200ms
                    this.enterState('IDLE');
                    this.deactivateHitbox('spear');
                }, this);
                break;

            case 'ATTACK_AOE':
                // GDD 2.3: Cooldown 10.0s, ActiveDuration 0.5s [1]
                this.nextAoeTime = currentTime + this.aoeCooldown;
                this.stopMovement(); // Атака блокує рух [1]
                this.activateHitbox('aoe');

                // GDD 2.2: Event.AnimationFinished -> IDLE (імітуємо таймером) [1]
                this.scene.time.delayedCall(500, () => { // 0.5s = 500ms
                    this.enterState('IDLE');
                    this.deactivateHitbox('aoe');
                }, this);
                break;

            case 'IDLE':
                this.stopMovement();
                break;
            
            case 'FLY_MOVE':
                // Немає спеціальної логіки
                break;
        }
    }

    handlePhysics() {
        // Не обробляємо фізику руху, якщо гравець атакує
        if (this.playerState === 'ATTACK_SPEAR' ||
           this.playerState === 'ATTACK_AOE') {
            return;
        }

        // --- ОНОВЛЕНО: W/A/D ---
        const horizontalInput = (this.moveLeftKey.isDown? -1 : (this.moveRightKey.isDown? 1 : 0)); // A/D
        const flightInput = this.flightKey.isDown; // W

        if (this.playerState === 'FLY_MOVE') {
            if (horizontalInput < 0) { // A
                this.setAccelerationX(-GDD_CONFIG.HORIZONTAL_ACCELERATION);
                this.facing = -1; // Оновлюємо напрямок
            } else if (horizontalInput > 0) { // D (Оновлено)
                this.setAccelerationX(GDD_CONFIG.HORIZONTAL_ACCELERATION);
                this.facing = 1; // Оновлюємо напрямок
            } else {
                this.setAccelerationX(0);
            }

            if (flightInput) { // W
                // GDD 2.1: FlightThrust [1]
                this.setAccelerationY(-GDD_CONFIG.FLIGHT_THRUST - GDD_CONFIG.WORLD_GRAVITY);
            } else {
                this.setAccelerationY(0);
            }
        }
    }
    
    stopMovement() {
        this.setAcceleration(0, 0);
    }

    activateHitbox(type) {
        this.updateHitboxPositions(); // Оновити позицію перед ввімкненням
        if (type === 'spear') {
            this.spearHitbox.body.setEnable(true);
            this.spearHitbox.setVisible(true);
        } else if (type === 'aoe') {
            this.aoeHitbox.body.setEnable(true);
            this.aoeHitbox.setVisible(true);
        }
    }

    deactivateHitbox(type) {
        if (type === 'spear') {
            this.spearHitbox.body.setEnable(false);
            this.spearHitbox.setVisible(false);
        } else if (type === 'aoe') {
            this.aoeHitbox.body.setEnable(false);
            this.aoeHitbox.setVisible(false);
        }
    }

    updateHitboxPositions() {
        // GDD 2.3: Spear Offset 1.0, Size 1.5. [1]
        const spearX = this.x + (this.facing * 48);
        this.spearHitbox.setPosition(spearX, this.y);

        // GDD 2.3: AOE Radius 2.0. [1]
        this.aoeHitbox.setPosition(this.x, this.y);
    }

    handleVelocityClamping() {
        // GDD 2.1: MaxFlightSpeed: 8.0 [1]
        if (this.body.velocity.y < -GDD_CONFIG.MAX_FLIGHT_SPEED) {
            this.body.setVelocityY(-GDD_CONFIG.MAX_FLIGHT_SPEED);
        }
    }
}