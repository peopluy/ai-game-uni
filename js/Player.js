// js/Player.js

export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, initialHp = null) {
        super(scene, x, y, 'player_placeholder');
        this.scene = scene;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setMaxVelocity(window.GDD_CONFIG.MAX_MOVE_SPEED, window.GDD_CONFIG.MAX_FALL_SPEED);
        this.body.setDragX(window.GDD_CONFIG.HORIZONTAL_DECELERATION);
        this.setCollideWorldBounds(true);

        this.playerState = 'IDLE'; 
        this.facing = 1; 

        this.stats = {
            hp: (initialHp !== null) ? initialHp : 100, 
            maxHp: 100,
            invulnerableDuration: 500, 
            aoeCooldown: 3000 // (3 секунди, як ми встановили)
        };

        this.isDead = (this.stats.hp <= 0);
        if (this.isDead) this.stats.hp = 0;

        this.invulnerableTimer = 0; 
        
        this.spearDamage = 40; // Звичайний урон
        this.aoeDamage = 20;

        this.spearCooldown = 500; 
        this.nextSpearTime = 0; 
        this.aoeCooldownTimer = 0; 

        // Керування рухом
        this.flightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.moveLeftKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.moveRightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
        
        // --- КЛАВІША ТІЛЬКИ ДЛЯ ЖЕРТОВНОЇ АТАКИ ---
        this.finalStingKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C); 
        // ------------------------------------------

        // --- Хітбокс для звичайної атаки (Spear) ---
        this.spearHitbox = this.scene.physics.add.sprite(0, 0, 'spear_hitbox');
        this.spearHitbox.body.setAllowGravity(false).setEnable(false);
        this.spearHitbox.setVisible(false);
        this.spearHitbox.name = 'PLAYER_SPEAR_ATTACK'; // <--- ВАЖЛИВЕ ІМ'Я
        this.spearHitbox.parentPlayer = this;

        // --- Хітбокс для AOE ---
        this.aoeHitbox = this.scene.physics.add.sprite(0, 0, 'aoe_hitbox');
        this.aoeHitbox.body.setAllowGravity(false).setEnable(false);
        this.aoeHitbox.body.setCircle(64);
        this.aoeHitbox.setVisible(false);
        this.aoeHitbox.name = 'PLAYER_AOE_ATTACK'; // <--- ВАЖЛИВЕ ІМ'Я
        this.aoeHitbox.parentPlayer = this;

        // --- НОВИЙ ХІТБОКС ДЛЯ ЖЕРТОВНОЇ АТАКИ ---
        this.finalStingHitbox = this.scene.physics.add.sprite(0, 0, 'spear_hitbox'); 
        this.finalStingHitbox.body.setAllowGravity(false);
        this.finalStingHitbox.body.setSize(50, 50); 
        this.finalStingHitbox.setVisible(false);
        this.finalStingHitbox.body.setEnable(false);
        this.finalStingHitbox.name = 'PLAYER_FINAL_STING'; // <--- ВАЖЛИВЕ ІМ'Я
        this.finalStingHitbox.parentPlayer = this;
        // ------------------------------------------

        // --- ВЛАСТИВОСТІ ДЛЯ ЖЕРТОВНОЇ АТАКИ ---
        this.canPerformFinalSting = false; 
        this.finalStingDamage = 99999; 
        this.isPerformingFinalSting = false; 
        this.finalStingCooldown = 3000; 
        this.finalStingTimer = 0;
        // ---------------------------------------

        // Слухаємо події від боса (лише якщо сцена має 'events')
        if (this.scene.events) {
            this.scene.events.on('bossPhase3Started', this.enableFinalSting, this);
            this.scene.events.on('bossDefeatedByFinalSting', this.handleBossDefeatAfterFinalSting, this); 
            this.scene.events.on('gameOver', this.handleGameOver, this); // Слухаємо подію Game Over
        }
    }

    update(time, delta) {
        if (this.isDead) { 
            return;
        }

        this.nextSpearTime = Math.max(0, this.nextSpearTime - delta);
        this.aoeCooldownTimer = Math.max(0, this.aoeCooldownTimer - delta);
        this.finalStingTimer = Math.max(0, this.finalStingTimer - delta);

        this.handleFSM(delta); 
        this.handlePhysics();
        this.handleVelocityClamping();
        
        this.updateHitboxPositions();
    }

    handleFSM(delta) { 
        if (this.playerState === 'ATTACK_SPEAR' ||
            this.playerState === 'ATTACK_AOE' ||
            this.playerState === 'ATTACK_FINAL_STING') {
            return;
        }

        if (this.playerState === 'HURT') {
            this.invulnerableTimer = Math.max(0, this.invulnerableTimer - delta);
            this.setVisible(!this.visible);
            
            if (this.invulnerableTimer <= 0) {
                this.setVisible(true); 
                this.enterState('IDLE');
            }
            return; 
        }
        
        // --- ВИПРАВЛЕНО: Повертаємо керування мишею ---
        const pointer = this.scene.input.activePointer;
        const attackSpearInput = pointer.leftButtonDown();  // ЛКМ
        const attackAoeInput = pointer.rightButtonDown(); // ПКМ
        const attackFinalStingInput = this.finalStingKey.isDown; // Клавіша C
        // -------------------------------------------
        
        if (this.playerState !== 'HURT') {
            
            // Пріоритет Final Sting
            if (this.canPerformFinalSting && Phaser.Input.Keyboard.JustDown(this.finalStingKey) && this.finalStingTimer <= 0 && !this.isPerformingFinalSting) {
                this.enterState('ATTACK_FINAL_STING');
                return;
            }
            
            // Звичайна атака
            if (attackSpearInput && this.nextSpearTime <= 0) {
                this.enterState('ATTACK_SPEAR');
                return;
            }
            
            // AOE атака
            if (attackAoeInput && this.aoeCooldownTimer <= 0) {
                this.enterState('ATTACK_AOE');
                return;
            }
        }

        const horizontalInput = (this.moveLeftKey.isDown? -1 : (this.moveRightKey.isDown? 1 : 0));
        const flightInput = this.flightKey.isDown;
        const isMoving = (horizontalInput !== 0 || flightInput);

        if (this.playerState !== 'HURT') {
            switch (this.playerState) {
                case 'IDLE':
                    if (isMoving) {
                        this.enterState('FLY_MOVE');
                    }
                    break;
                case 'FLY_MOVE':
                    if (!isMoving) {
                        this.enterState('IDLE');
                    }
                    break;
                case 'DEAD':
                    break;
            }
        }
    }

    enterState(newState) {
        if (this.playerState === newState) return;

        if (this.playerState === 'ATTACK_SPEAR') {
            this.deactivateHitbox('spear');
        } else if (this.playerState === 'ATTACK_AOE') {
            this.deactivateHitbox('aoe');
        } else if (this.playerState === 'ATTACK_FINAL_STING') {
            this.deactivateHitbox('final_sting');
        }

        this.playerState = newState;

        switch (newState) {
            case 'ATTACK_SPEAR':
                this.nextSpearTime = this.spearCooldown;
                this.stopMovement();
                this.activateHitbox('spear');
                this.scene.time.delayedCall(200, () => this.enterState('IDLE'), [], this);
                break;

            case 'ATTACK_AOE':
                this.aoeCooldownTimer = this.stats.aoeCooldown;
                this.stopMovement();
                this.activateHitbox('aoe');
                this.scene.time.delayedCall(500, () => this.enterState('IDLE'), [], this);
                break;

            case 'ATTACK_FINAL_STING':
                this.finalStingTimer = this.finalStingCooldown;
                this.isPerformingFinalSting = true;
                console.log("Player performing Final Sting!");
                this.stopMovement(); 
                this.activateHitbox('final_sting'); 
                this.scene.time.delayedCall(300, () => {
                    this.deactivateHitbox('final_sting');
                    this.isPerformingFinalSting = false; 
                    if (!this.isDead) this.enterState('IDLE'); 
                }, [], this);
                break;

            case 'IDLE':
                this.setAcceleration(0);
                this.setVisible(true);
                break;
            
            case 'FLY_MOVE':
                break;
            
            case 'HURT':
                this.invulnerableTimer = this.stats.invulnerableDuration;
                break;

            case 'DEAD':
                this.isDead = true;
                this.body.setEnable(false);
                this.setVelocity(0);
                this.setAcceleration(0);
                this.setTint(0x555555);
                this.setVisible(false); 
                console.log("Player is dead!");
                // Переконуємося, що подія 'gameOver' надсилається, навіть якщо це не жертовна атака
                if (this.scene.events) {
                    this.scene.time.delayedCall(1000, () => {
                        this.scene.events.emit('gameOver');
                    }, [], this);
                }
                break;
        }
    }

    handlePhysics() {
        if (this.playerState === 'ATTACK_SPEAR' ||
            this.playerState === 'ATTACK_AOE' ||
            this.playerState === 'ATTACK_FINAL_STING' ||
            this.playerState === 'DEAD') {
            return;
        }

        const horizontalInput = (this.moveLeftKey.isDown? -1 : (this.moveRightKey.isDown? 1 : 0));
        const flightInput = this.flightKey.isDown;

        if (horizontalInput < 0) {
            this.setAccelerationX(-window.GDD_CONFIG.HORIZONTAL_ACCELERATION);
            this.facing = -1;
            this.setFlipX(true); 
        } else if (horizontalInput > 0) {
            this.setAccelerationX(window.GDD_CONFIG.HORIZONTAL_ACCELERATION);
            this.facing = 1;
            this.setFlipX(false); 
        } else {
            this.setAccelerationX(0);
        }

        if (flightInput) {
            this.setAccelerationY(-window.GDD_CONFIG.FLIGHT_THRUST); 
        } else {
            this.setAccelerationY(0);
        }
    }
    
    stopMovement() {
        this.setVelocity(0);
        this.setAcceleration(0);
    }

    activateHitbox(type) {
        this.updateHitboxPositions();
        if (type === 'spear') {
            this.spearHitbox.body.setEnable(true);
            this.spearHitbox.setVisible(false); // Залишаємо невидимим
        } else if (type === 'aoe') {
            this.aoeHitbox.body.setEnable(true);
            this.aoeHitbox.setVisible(false);
        } else if (type === 'final_sting') { 
            this.finalStingHitbox.body.setEnable(true);
            this.finalStingHitbox.setVisible(true); // Можна зробити видимим для ефекту
            this.finalStingHitbox.setTint(0xff0000); // Наприклад, червоним
        }
    }

    deactivateHitbox(type) {
        if (type === 'spear') {
            this.spearHitbox.body.setEnable(false);
            this.spearHitbox.setVisible(false);
        } else if (type === 'aoe') {
            this.aoeHitbox.body.setEnable(false);
            this.aoeHitbox.setVisible(false);
        } else if (type === 'final_sting') { 
            this.finalStingHitbox.body.setEnable(false);
            this.finalStingHitbox.setVisible(false);
            this.finalStingHitbox.clearTint();
        }
    }

    updateHitboxPositions() {
        const spearXOffset = this.facing === 1 ? (this.width / 2) + (this.spearHitbox.width / 2) : -(this.width / 2) - (this.spearHitbox.width / 2);
        this.spearHitbox.setPosition(this.x + spearXOffset, this.y);
        
        this.aoeHitbox.setPosition(this.x, this.y);

        const finalStingXOffset = this.facing === 1 ? (this.width / 2) + 10 : -(this.width / 2) - 10; 
        this.finalStingHitbox.setPosition(this.x + finalStingXOffset, this.y);
    }

    handleVelocityClamping() {
        if (this.body.velocity.y < -window.GDD_CONFIG.MAX_FLIGHT_SPEED) {
            this.body.setVelocityY(-window.GDD_CONFIG.MAX_FLIGHT_SPEED);
        }
    }

    takeDamage(amount) {
        if (this.isDead || this.playerState === 'HURT' || this.isPerformingFinalSting) { 
            return;
        }

        this.stats.hp -= amount;
        console.log(`Player took ${amount} damage, HP is now ${this.stats.hp}`);
        if (this.scene.events) this.scene.events.emit('playerHpChanged', this.stats.hp, this.stats.maxHp); 

        if (this.stats.hp <= 0) {
            this.stats.hp = 0;
            this.enterState('DEAD');
        } else {
            this.enterState('HURT');
        }
    }

    collectItem(item) {
        if (item.name === 'ITEM_HONEY_SHARD') {
            this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + item.stats.healingAmount);
            console.log(`Player collected Honey Shard, HP is now ${this.stats.hp}`);
            if (this.scene.events) this.scene.events.emit('playerHpChanged', this.stats.hp, this.stats.maxHp);
            item.destroy(); 
        }
    }

    // --- МЕТОДИ ДЛЯ ЖЕРТОВНОЇ АТАКИ ---
    enableFinalSting() {
        this.canPerformFinalSting = true;
        console.log("Final Sting attack is now available! Press 'C' to activate.");
        // ВИДАЛЕНО: this.scene.events.emit('finalStingAvailable', true);
        // Сцена тепер сама керуватиме відображенням підказки.
    }

    handleBossDefeatAfterFinalSting() {
        if (this.isPerformingFinalSting && !this.isDead) { 
            console.log("Boss defeated by Final Sting! Player also succumbs...");
            this.enterState('DEAD'); 
        }
    }
    // --- ----------------- ---
    
    // --- Обробник події Game Over ---
    handleGameOver() {
        // Цей метод може бути викликаний, коли гравець помирає
        // або коли сцена Game Over запускається
        console.log("Game Over event received by Player.");
    }
}