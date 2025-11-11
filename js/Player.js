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

        // --- ОНОВЛЕНО: Статистика гравця ---
        this.stats = {
            // Якщо initialHp передано (не null), використовуємо його. 
            // Інакше (нова гра або рестарт) - 100.
            hp: (initialHp !== null) ? initialHp : 100, 
            maxHp: 100,
            invulnerableDuration: 500, // GDD Таблиця 2.2: 0.5с
            aoeCooldown: 10000 // GDD 2.3: 10 секунд
        };
        // ------------------------------------

        this.isDead = (this.stats.hp <= 0); // Перевіряємо, чи не перейшов гравець мертвим
        if (this.isDead) this.stats.hp = 0;

        this.invulnerableTimer = 0; 
        
        this.spearCooldown = 500; 
        this.nextSpearTime = 0; 
        this.aoeCooldownTimer = 0; 

        this.flightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.moveLeftKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.moveRightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

        this.spearDamage = 10;
        this.aoeDamage = 20;

        this.spearHitbox = this.scene.physics.add.sprite(0, 0, 'spear_hitbox');
        this.spearHitbox.body.setAllowGravity(false).setEnable(false);
        this.spearHitbox.setVisible(false);
        this.spearHitbox.name = 'PLAYER_PROJECTILE';
        this.spearHitbox.parentPlayer = this;

        this.aoeHitbox = this.scene.physics.add.sprite(0, 0, 'aoe_hitbox');
        this.aoeHitbox.body.setAllowGravity(false).setEnable(false);
        this.aoeHitbox.body.setCircle(64);
        this.aoeHitbox.setVisible(false);
        this.aoeHitbox.name = 'PLAYER_PROJECTILE';
        this.aoeHitbox.parentPlayer = this;
    }

    update(time, delta) {
        if (this.isDead) { 
            return;
        }

        if (this.nextSpearTime > 0) {
            this.nextSpearTime -= delta;
        }
        if (this.aoeCooldownTimer > 0) {
            this.aoeCooldownTimer -= delta;
        }

        this.handleFSM(delta); 
        this.handlePhysics();
        this.handleVelocityClamping();
        
        this.updateHitboxPositions();
    }

    handleFSM(delta) { 
        if (this.playerState === 'ATTACK_SPEAR' ||
           this.playerState === 'ATTACK_AOE') {
            return;
        }

        if (this.playerState === 'HURT') {
            this.invulnerableTimer -= delta;
            this.setVisible(!this.visible);
            
            if (this.invulnerableTimer <= 0) {
                this.setVisible(true); 
                this.enterState('IDLE');
            }
        }

        const pointer = this.scene.input.activePointer;
        const attackSpearInput = pointer.leftButtonDown();
        const attackAoeInput = pointer.rightButtonDown();
        
        if (this.playerState !== 'HURT') {
            if (attackSpearInput && this.nextSpearTime <= 0) {
                this.enterState('ATTACK_SPEAR');
                return;
            }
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
                console.log("Player is dead!");
                break;
        }
    }

    handlePhysics() {
        if (this.playerState === 'ATTACK_SPEAR' ||
           this.playerState === 'ATTACK_AOE' ||
           this.playerState === 'DEAD') {
            return;
        }

        const horizontalInput = (this.moveLeftKey.isDown? -1 : (this.moveRightKey.isDown? 1 : 0));
        const flightInput = this.flightKey.isDown;

        if (horizontalInput < 0) {
            this.setAccelerationX(-window.GDD_CONFIG.HORIZONTAL_ACCELERATION);
            this.facing = -1;
        } else if (horizontalInput > 0) {
            this.setAccelerationX(window.GDD_CONFIG.HORIZONTAL_ACCELERATION);
            this.facing = 1;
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
        const spearXOffset = this.facing === 1 ? (this.width / 2) + (this.spearHitbox.width / 2) : -(this.width / 2) - (this.spearHitbox.width / 2);
        this.spearHitbox.setPosition(this.x + spearXOffset, this.y);
        this.aoeHitbox.setPosition(this.x, this.y);
    }

    handleVelocityClamping() {
        if (this.body.velocity.y < -window.GDD_CONFIG.MAX_FLIGHT_SPEED) {
            this.body.setVelocityY(-window.GDD_CONFIG.MAX_FLIGHT_SPEED);
        }
    }

    takeDamage(amount) {
        if (this.isDead || this.playerState === 'HURT') {
            return;
        }

        this.stats.hp -= amount;
        console.log(`Player took ${amount} damage, HP is now ${this.stats.hp}`);

        if (this.stats.hp <= 0) {
            this.stats.hp = 0;
            this.enterState('DEAD');
        } else {
            this.enterState('HURT');
        }
    }

    collectItem(item) {
        if (item.name === 'ITEM_HONEY_SHARD') {
            // --- ОНОВЛЕНО: Обмеження HP ---
            this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + item.stats.healingAmount);
            console.log(`Player collected Honey Shard, HP is now ${this.stats.hp}`);
            item.destroy(); 
        }
    }
}