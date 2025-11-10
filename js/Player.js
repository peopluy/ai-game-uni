// js/Player.js

export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'player_placeholder');
        this.scene = scene;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setMaxVelocity(GDD_CONFIG.MAX_MOVE_SPEED, GDD_CONFIG.MAX_FALL_SPEED);
        this.body.setDragX(GDD_CONFIG.HORIZONTAL_DECELERATION);
        this.setCollideWorldBounds(true);

        this.playerState = 'IDLE';
        this.facing = 1;

        this.stats = {
            hp: 100, 
            maxHp: 100,
            invulnerableDuration: 500
        };
        this.isDead = false;
        this.invulnerableTimer = 0;

        this.flightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.moveLeftKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.moveRightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

        this.spearCooldown = 500;
        this.aoeCooldown = 10000;
        
        this.nextSpearTime = 0;
        this.nextAoeTime = 0;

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

        if (this.invulnerableTimer > 0) {
            this.invulnerableTimer -= delta;
            this.setVisible(!this.visible);
        } else {
            this.setVisible(true);
        }

        this.handleFSM();
        this.handlePhysics();
        this.handleVelocityClamping();
        
        this.updateHitboxPositions();
    }

    handleFSM() {
        if (this.playerState === 'ATTACK_SPEAR' ||
           this.playerState === 'ATTACK_AOE') {
            return; 
        }

        const pointer = this.scene.input.activePointer;
        const attackSpearInput = pointer.leftButtonDown();
        const attackAoeInput = pointer.rightButtonDown();
        const currentTime = this.scene.time.now;

        if (attackSpearInput && currentTime > this.nextSpearTime) {
            this.enterState('ATTACK_SPEAR');
            return;
        }

        if (attackAoeInput && currentTime > this.nextAoeTime) {
            this.enterState('ATTACK_AOE');
            return;
        }

        const horizontalInput = (this.moveLeftKey.isDown? -1 : (this.moveRightKey.isDown? 1 : 0));
        const flightInput = this.flightKey.isDown;

        switch (this.playerState) {
            case 'IDLE':
                if (horizontalInput !== 0 ||
                    flightInput) {
                    this.enterState('FLY_MOVE');
                }
                break;
            
            case 'FLY_MOVE':
                if (horizontalInput === 0 && !flightInput) {
                    this.enterState('IDLE');
                }
                break;
            case 'DEAD':
                break;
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
        const currentTime = this.scene.time.now;

        switch (newState) {
            case 'ATTACK_SPEAR':
                this.nextSpearTime = currentTime + this.spearCooldown;
                this.stopMovement();
                this.activateHitbox('spear');

                this.scene.time.delayedCall(200, () => {
                    this.enterState('IDLE');
                }, [], this);
                break;

            case 'ATTACK_AOE':
                this.nextAoeTime = currentTime + this.aoeCooldown;
                this.stopMovement();
                this.activateHitbox('aoe');

                this.scene.time.delayedCall(500, () => {
                    this.enterState('IDLE');
                }, [], this);
                break;

            case 'IDLE':
                this.setAcceleration(0);
                break;
            
            case 'FLY_MOVE':
                break;

            case 'DEAD':
                this.isDead = true;
                this.body.setEnable(false);
                this.setVelocity(0);
                this.setAcceleration(0);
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

        if (this.playerState === 'FLY_MOVE') {
            if (horizontalInput < 0) {
                this.setAccelerationX(-GDD_CONFIG.HORIZONTAL_ACCELERATION);
                this.facing = -1;
            } else if (horizontalInput > 0) {
                this.setAccelerationX(GDD_CONFIG.HORIZONTAL_ACCELERATION);
                this.facing = 1;
            } else {
                this.setAccelerationX(0);
            }

            if (flightInput) {
                this.setAccelerationY(-GDD_CONFIG.FLIGHT_THRUST); 
            } else {
                this.setAccelerationY(0);
            }
        } else {
            this.setAccelerationX(0);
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
        if (this.body.velocity.y < -GDD_CONFIG.MAX_FLIGHT_SPEED) {
            this.body.setVelocityY(-GDD_CONFIG.MAX_FLIGHT_SPEED);
        }
    }

    takeDamage(amount) {
        if (this.isDead || this.invulnerableTimer > 0) {
            return;
        }

        this.stats.hp -= amount;
        console.log(`Player took ${amount} damage, HP is now ${this.stats.hp}`);

        if (this.stats.hp <= 0) {
            this.stats.hp = 0;
            this.enterState('DEAD');
        } else {
            this.invulnerableTimer = this.stats.invulnerableDuration;
        }
    }

    // --- ДОДАНО: Метод для збору предметів ---
    collectItem(item) {
        if (item.name === 'ITEM_HONEY_SHARD') {
            this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + item.stats.healingAmount);
            console.log(`Player collected Honey Shard, HP is now ${this.stats.hp}`);
            // Після збору предмет має бути знищений
            item.destroy(); 
        }
        // Тут можна додати логіку для інших типів предметів
    }
    // ----------------------------------------
}