// js/Player.js

export class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, initialHp = null) {
        super(scene, x, y, 'player_sheet');
        this.scene = scene;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        // --- ОНОВЛЕНО: Корекція фізичного тіла гравця ---
        const playerBodyWidth = 32;  // Ширина фізичного тіла (було 40)
        const playerBodyHeight = 32; // Висота фізичного тіла (було 40)
        
        // Оскільки спрайт 64x64, а тіло 32x32, то зміщення (64-32)/2 = 16
        const playerOffsetX = 16; 
        const playerOffsetY = 16;
        
        this.body.setSize(playerBodyWidth, playerBodyHeight); // Встановлюємо розмір тіла
        this.body.setOffset(playerOffsetX, playerOffsetY);   // Встановлюємо зміщення тіла
        // -------------------------------------------------------------------------

        this.body.setMaxVelocity(window.GDD_CONFIG.MAX_MOVE_SPEED, window.GDD_CONFIG.MAX_FALL_SPEED);
        this.body.setDragX(window.GDD_CONFIG.HORIZONTAL_DECELERATION);
        this.setCollideWorldBounds(true);

        this.playerState = 'IDLE'; 
        this.facing = 1; 

        this.stats = {
            hp: (initialHp !== null) ? initialHp : 100, 
            maxHp: 100,
            invulnerableDuration: 500, 
            aoeCooldown: 3000
        };

        this.isDead = (this.stats.hp <= 0);
        if (this.isDead) this.stats.hp = 0;

        this.invulnerableTimer = 0; 
        
        this.spearDamage = 10; 
        this.aoeDamage = 20;

        this.spearCooldown = 500; 
        this.nextSpearTime = 0; 
        this.aoeCooldownTimer = 0; 

        this.flightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.moveLeftKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.moveRightKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
        this.finalStingKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C); 

        // --- ОНОВЛЕНО: Корекція розмірів та зміщень для хітбоксів атак ---
        this.spearHitbox = this.scene.physics.add.sprite(0, 0, 'spear_hitbox');
        this.spearHitbox.body.setSize(40, 20); // Коректуємо розмір хітбоксу списа
        this.spearHitbox.body.setOffset(0, 0); 
        this.spearHitbox.body.setAllowGravity(false).setEnable(false);
        this.spearHitbox.setVisible(false);
        this.spearHitbox.name = 'PLAYER_SPEAR_ATTACK'; 
        this.spearHitbox.parentPlayer = this;

        this.aoeHitbox = this.scene.physics.add.sprite(0, 0, 'aoe_hitbox');
        this.aoeHitbox.body.setCircle(30); // Коректуємо радіус AOE хітбоксу
        this.aoeHitbox.body.setOffset(this.aoeHitbox.width / 2 - 30, this.aoeHitbox.height / 2 - 30); // Центруємо коло всередині 64x64 спрайта
        this.aoeHitbox.body.setAllowGravity(false).setEnable(false);
        this.aoeHitbox.setVisible(false);
        this.aoeHitbox.name = 'PLAYER_AOE_ATTACK'; 
        this.aoeHitbox.parentPlayer = this;

        this.finalStingHitbox = this.scene.physics.add.sprite(0, 0, 'spear_hitbox'); 
        this.finalStingHitbox.body.setSize(40, 40); // Коректуємо розмір хітбоксу Final Sting
        this.finalStingHitbox.body.setOffset(0, 0);
        this.finalStingHitbox.body.setAllowGravity(false);
        this.finalStingHitbox.setVisible(false);
        this.finalStingHitbox.body.setEnable(false);
        this.finalStingHitbox.name = 'PLAYER_FINAL_STING'; 
        this.finalStingHitbox.parentPlayer = this;
        // -----------------------------------------------------------------

        this.canPerformFinalSting = false; 
        this.finalStingDamage = 99999; 
        this.isPerformingFinalSting = false; 
        this.finalStingCooldown = 3000; 
        this.finalStingTimer = 0;

        if (this.scene.events) {
            this.scene.events.on('bossPhase3Started', this.enableFinalSting, this);
            this.scene.events.on('bossDefeatedByFinalSting', this.handleBossDefeatAfterFinalSting, this); 
            this.scene.events.on('gameOver', this.handleGameOver, this); 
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
        
        const pointer = this.scene.input.activePointer;
        const attackSpearInput = pointer.leftButtonDown(); 
        const attackAoeInput = pointer.rightButtonDown();
        const attackFinalStingInput = this.finalStingKey.isDown;
        
        if (this.playerState !== 'HURT') {
            if (this.canPerformFinalSting && Phaser.Input.Keyboard.JustDown(this.finalStingKey) && this.finalStingTimer <= 0 && !this.isPerformingFinalSting) {
                this.enterState('ATTACK_FINAL_STING');
                return;
            }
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
        } else if (this.playerState === 'ATTACK_FINAL_STING') {
            this.deactivateHitbox('final_sting');
        }

        this.playerState = newState;

        switch (newState) {
            case 'ATTACK_SPEAR':
                this.nextSpearTime = this.spearCooldown;
                this.stopMovement();
                this.activateHitbox('spear');
                this.anims.play('player_spear', true); 
                this.scene.time.delayedCall(200, () => this.enterState('IDLE'), [], this);
                break;

            case 'ATTACK_AOE':
                this.aoeCooldownTimer = this.stats.aoeCooldown;
                this.stopMovement();
                this.activateHitbox('aoe');
                this.anims.play('player_aoe', true); 
                this.scene.time.delayedCall(500, () => this.enterState('IDLE'), [], this);
                break;

            case 'ATTACK_FINAL_STING':
                this.finalStingTimer = this.finalStingCooldown;
                this.isPerformingFinalSting = true;
                console.log("Player performing Final Sting!");
                this.stopMovement(); 
                this.activateHitbox('final_sting'); 
                this.anims.play('player_spear', true); 
                
                this.scene.time.delayedCall(300, () => {
                    this.deactivateHitbox('final_sting');
                    this.isPerformingFinalSting = false; 
                    if (!this.isDead) this.enterState('IDLE'); 
                }, [], this);
                break;

            case 'IDLE':
                this.setAcceleration(0);
                this.setVisible(true);
                this.anims.play('player_fly', true); 
                break;
            
            case 'FLY_MOVE':
                this.anims.play('player_fly', true); 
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
            this.spearHitbox.setVisible(false); 
        } else if (type === 'aoe') {
            this.aoeHitbox.body.setEnable(true);
            this.aoeHitbox.setVisible(false);
        } else if (type === 'final_sting') { 
            this.finalStingHitbox.body.setEnable(true);
            this.finalStingHitbox.setVisible(true); 
            this.finalStingHitbox.setTint(0xff0000); 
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
        const playerBodyWidth = this.body.width; 
        const playerBodyHeight = this.body.height;
        const playerOffsetX = this.body.offset.x;
        const playerOffsetY = this.body.offset.y;

        // Позиціонуємо spearHitbox відносно фізичного тіла гравця
        // Тепер spearHitbox знаходиться ближче до тіла гравця
        const spearXOffset = this.facing === 1 
            ? playerBodyWidth / 2 + this.spearHitbox.body.width / 2 + playerOffsetX - 5 
            : -(playerBodyWidth / 2 + this.spearHitbox.body.width / 2 + playerOffsetX - 5);
        this.spearHitbox.setPosition(this.x + spearXOffset, this.y + playerOffsetY + 5); // Невелике зміщення по Y
        
        // AOE Hitbox по центру гравця (спрайта)
        this.aoeHitbox.setPosition(this.x, this.y);

        // Final Sting Hitbox аналогічно спису
        const finalStingXOffset = this.facing === 1 
            ? playerBodyWidth / 2 + this.finalStingHitbox.body.width / 2 + playerOffsetX - 5
            : -(playerBodyWidth / 2 + this.finalStingHitbox.body.width / 2 + playerOffsetX - 5);
        this.finalStingHitbox.setPosition(this.x + finalStingXOffset, this.y + playerOffsetY + 5); // Невелике зміщення по Y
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

    enableFinalSting() {
        this.canPerformFinalSting = true;
        console.log("Final Sting attack is now available! Press 'C' to activate.");
        if (this.scene.events) this.scene.events.emit('finalStingAvailable', true); 
    }

    handleBossDefeatAfterFinalSting() {
        if (this.isPerformingFinalSting && !this.isDead) { 
            console.log("Boss defeated by Final Sting! Player also succumbs...");
            this.enterState('DEAD'); 
        }
    }
    
    handleGameOver() {
        console.log("Game Over event received by Player.");
    }
}