// js/BossHornet.js

import { EnemyProjectile } from './EnemyProjectile.js';

export class BossHornet extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, player) {
        super(scene, x, y, 'hornet_placeholder'); 
        this.scene = scene;
        this.player = player;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setCollideWorldBounds(true);
        this.body.setAllowGravity(false); 

        this.name = 'BOSS_HORNET'; 
        this.bossState = 'IDLE'; 
        this.facing = 1; 

        this.stats = {
            hp: 200, 
            maxHp: 200,
            damageMelee: 30, 
            damageRanged: 15, 
            moveSpeed: 100, 
            meleeAttackRange: 150, 
            rangedAttackRange: 400, 
            meleeCooldown: 2000, 
            rangedCooldown: 3000, 
            hurtDuration: 500, 
        };

        // --- ФАЗА 2 ---
        this.isPhase2 = false;
        this.phase2TriggerHp = this.stats.maxHp * 0.5; // 50% HP
        this.phase2MoveSpeed = 180; 
        this.phase2RangedCooldown = 1500; 
        this.phase2BurstCount = 5; 
        this.phase2BurstDelay = 150; 
        this.phase2MeleeDamage = 40; 
        this.phase2RangedDamage = 20;

        // --- ФАЗА 3 (ЖЕРТОВНА) ---
        this.isPhase3 = false;
        this.phase3TriggerHp = this.stats.maxHp * 0.25; // 25% HP
        this.phase3MoveSpeed = 80; 
        this.phase3RangedCooldown = 2500; 
        this.phase3SpecialAttackCooldown = 5000; 
        this.phase3SpecialAttackTimer = 0;
        this.isVulnerableToSpear = false; 
        this.vulnerabilityWindowDuration = 2000; // 2 секунди для удару
        // -----------------------------

        this.meleeCooldownTimer = 0;
        this.rangedCooldownTimer = 0;
        this.hurtTimer = 0;
        this.attackDelay = 500; 
        this.isDead = (this.stats.hp <= 0);

        // Хітбокс ближньої атаки
        this.meleeAttackHitbox = this.scene.physics.add.sprite(0, 0, 'spear_hitbox'); 
        this.meleeAttackHitbox.body.setAllowGravity(false).setEnable(false);
        this.meleeAttackHitbox.setVisible(false);
        this.meleeAttackHitbox.name = 'BOSS_MELEE_ATTACK'; 
        this.meleeAttackHitbox.parentEnemy = this; 
        this.meleeAttackHitbox.damage = this.stats.damageMelee; 
    }

    update(time, delta) {
        if (this.isDead || !this.active || (this.player && this.player.isDead)) {
            this.body.setVelocity(0,0);
            return;
        }

        this.meleeCooldownTimer = Math.max(0, this.meleeCooldownTimer - delta);
        this.rangedCooldownTimer = Math.max(0, this.rangedCooldownTimer - delta);
        this.hurtTimer = Math.max(0, this.hurtTimer - delta);
        
        if (this.isPhase3 && this.bossState !== 'SPECIAL_ATTACK') {
            this.phase3SpecialAttackTimer = Math.max(0, this.phase3SpecialAttackTimer - delta);
            if (this.phase3SpecialAttackTimer <= 0) {
                this.performPhase3SpecialAttack();
            }
        }

        this.handleFSM(delta);
        this.updateAttackHitboxPositions();
    }

    handleFSM(delta) {
        if (this.bossState === 'HURT') {
            this.setVisible(!this.visible);
            if (this.hurtTimer <= 0) {
                this.setVisible(true);
                this.enterState('IDLE');
            }
            return;
        }
        
        if (this.bossState === 'ATTACK_MELEE' || this.bossState === 'ATTACK_RANGED' || this.bossState === 'SPECIAL_ATTACK') {
            return;
        }

        if (!this.player || !this.player.body || !this.player.active) {
            this.enterState('IDLE');
            return;
        }

        const distanceToPlayer = Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y);

        if (this.player.x < this.x) {
            this.facing = -1;
            this.setFlipX(true);
        } else {
            this.facing = 1;
            this.setFlipX(false);
        }

        if (this.isPhase3) {
            if (this.phase3SpecialAttackTimer <= 0) { 
                this.enterState('SPECIAL_ATTACK'); 
            } else if (distanceToPlayer <= this.stats.meleeAttackRange && this.meleeCooldownTimer <= 0) {
                this.enterState('ATTACK_MELEE'); 
            } else if (distanceToPlayer <= this.stats.rangedAttackRange && this.rangedCooldownTimer <= 0) {
                this.enterState('ATTACK_RANGED');
            } else {
                this.enterState('MOVE');
            }
        } else { 
            if (distanceToPlayer <= this.stats.meleeAttackRange && this.meleeCooldownTimer <= 0) {
                this.enterState('ATTACK_MELEE');
            } else if (distanceToPlayer <= this.stats.rangedAttackRange && this.rangedCooldownTimer <= 0) {
                this.enterState('ATTACK_RANGED');
            } else {
                this.enterState('MOVE');
            }
        }
    }

    enterState(newState) {
        if (this.bossState === newState) return;

        switch (this.bossState) {
            case 'ATTACK_MELEE':
                this.deactivateHitbox('melee');
                break;
            case 'SPECIAL_ATTACK':
                this.isVulnerableToSpear = false;
                if (!this.isDead && newState !== 'HURT') {
                    if (this.isPhase3) this.setTint(0x00ffff);
                    else if (this.isPhase2) this.setTint(0xff0000);
                    else this.clearTint();
                }
                break;
        }
        this.setVelocity(0); 

        this.bossState = newState;
        switch (newState) {
            case 'IDLE':
                this.setVelocity(0);
                break;
            case 'MOVE':
                if (this.player.active && !this.player.isDead) {
                    const currentMoveSpeed = this.isPhase3 ? this.phase3MoveSpeed : (this.isPhase2 ? this.phase2MoveSpeed : this.stats.moveSpeed);
                    this.scene.physics.moveToObject(this, this.player, currentMoveSpeed);
                } else {
                    this.setVelocity(0,0);
                }
                break;
            case 'ATTACK_MELEE':
                this.meleeCooldownTimer = this.isPhase3 ? this.stats.meleeCooldown * 1.5 : (this.isPhase2 ? this.stats.meleeCooldown * 0.75 : this.stats.meleeCooldown);
                this.scene.time.delayedCall(this.attackDelay, this.performMeleeAttack, [], this);
                this.scene.time.delayedCall(this.attackDelay + 200, () => this.enterState('IDLE'), [], this); 
                break;
            case 'ATTACK_RANGED':
                this.rangedCooldownTimer = this.isPhase3 ? this.phase3RangedCooldown : (this.isPhase2 ? this.phase2RangedCooldown : this.stats.rangedCooldown);
                this.scene.time.delayedCall(this.attackDelay, this.performRangedAttack, [], this);
                this.scene.time.delayedCall(this.attackDelay + 200, () => this.enterState('IDLE'), [], this); 
                break;
            case 'SPECIAL_ATTACK':
                console.log("Boss entered SPECIAL_ATTACK state. Vulnerable to Final Sting!");
                this.phase3SpecialAttackTimer = this.phase3SpecialAttackCooldown; 
                this.isVulnerableToSpear = true; 
                this.setTint(0x00ff00); // Яскраво-зелений для вразливості
                this.setVelocity(0); 

                this.scene.time.delayedCall(this.vulnerabilityWindowDuration, () => {
                    if (this.bossState === 'SPECIAL_ATTACK' && this.active && !this.isDead) {
                        console.log("Boss exited SPECIAL_ATTACK state without being hit.");
                        this.enterState('IDLE');
                    }
                }, [], this);
                break;
            case 'HURT':
                this.hurtTimer = this.stats.hurtDuration;
                this.setVelocity(0); 
                this.scene.tweens.add({
                    targets: this, alpha: { from: 1, to: 0.5 }, ease: 'Sine.easeInOut',
                    duration: 100, repeat: 1, yoyo: true,
                    onComplete: () => { 
                        this.alpha = 1; 
                        if (!this.isDead) {
                            if (this.isPhase3) this.setTint(0x00ffff);
                            else if (this.isPhase2) this.setTint(0xff0000);
                            else this.clearTint();
                        }
                    }
                });
                break;
            case 'DEAD':
                this.isDead = true;
                this.body.setEnable(false);
                this.setVelocity(0);
                this.setAcceleration(0); 
                this.setTint(0x333333); 
                this.setActive(false); 
                console.log("Boss is dead!");
                this.scene.events.emit('bossDead'); 
                break;
        }
    }

    performMeleeAttack() {
        if (this.isDead || !this.active || (this.isPhase3 && this.bossState === 'SPECIAL_ATTACK')) return; 
        this.activateHitbox('melee');
        this.scene.time.delayedCall(100, () => this.deactivateHitbox('melee'), [], this);
    }
    
    performPhase3SpecialAttack() {
        if (this.isDead || !this.active || (this.player && this.player.isDead) || !this.isPhase3) return;
        this.enterState('SPECIAL_ATTACK');
    }

    performRangedAttack() {
        if (this.isDead || !this.active || (this.player && this.player.isDead) || (this.isPhase3 && this.bossState === 'SPECIAL_ATTACK')) return;
        
        const rangedDamage = this.isPhase3 ? this.phase3RangedDamage : (this.isPhase2 ? this.phase2RangedDamage : this.stats.damageRanged);

        if (this.isPhase3) {
            this.shootSingleProjectile(rangedDamage); 
        } else if (this.isPhase2) {
            let currentBurstCount = 0;
            const shootBurst = () => {
                if (this.isDead || !this.active || currentBurstCount >= this.phase2BurstCount) {
                    return;
                }
                const angleOffset = (currentBurstCount - (this.phase2BurstCount -1)/2) * 10;
                this.shootSingleProjectile(rangedDamage, angleOffset);
                currentBurstCount++;
                this.scene.time.delayedCall(this.phase2BurstDelay, shootBurst, [], this);
            };
            shootBurst();

        } else { // Фаза 1
            for (let i = -1; i <= 1; i++) {
                const angleOffset = i * 15; 
                this.shootSingleProjectile(rangedDamage, angleOffset);
            }
        }
    }

    shootSingleProjectile(damage, angleOffset = 0) {
        // Створюємо снаряд, використовуючи конструктор з вашого файлу
        const projectile = new EnemyProjectile(this.scene, this.x, this.y);
        if (projectile) {
            this.scene.enemyProjectiles.add(projectile);
            
            const targetAngle = Phaser.Math.Angle.Between(this.x, this.y, this.player.x, this.player.y) + Phaser.Math.DEG_TO_RAD * angleOffset;
            // Використовуємо координати замість об'єкта, щоб уникнути проблем
            const targetX = this.x + Math.cos(targetAngle) * 500; 
            const targetY = this.y + Math.sin(targetAngle) * 500; 

            projectile.fire(targetX, targetY, damage); // Використовуємо 'fire'
        }
    }

    activateHitbox(type) {
        if (type === 'melee') {
            const hitboxOffset = this.facing === 1 ? (this.width / 2 + 30) : -(this.width / 2 + 30);
            this.meleeAttackHitbox.setPosition(this.x + hitboxOffset, this.y);
            this.meleeAttackHitbox.body.setCircle(this.width / 2); 
            this.meleeAttackHitbox.body.setEnable(true);
            this.meleeAttackHitbox.setVisible(false); 
            // Встановлюємо урон на хітбокс
            this.meleeAttackHitbox.damage = this.isPhase3 ? this.phase2MeleeDamage : (this.isPhase2 ? this.phase2MeleeDamage : this.stats.damageMelee);
        }
    }

    deactivateHitbox(type) {
        if (type === 'melee') {
            this.meleeAttackHitbox.body.setEnable(false);
        }
    }

    updateAttackHitboxPositions() {
        const hitboxOffset = this.facing === 1 ? (this.width / 2 + 30) : -(this.width / 2 + 30);
        this.meleeAttackHitbox.setPosition(this.x + hitboxOffset, this.y);
    }

    // --- ОНОВЛЕНО: takeDamage ---
    takeDamage(amount, fromSpear = false, isFinalSting = false) { 
        if (this.isDead || this.bossState === 'HURT') {
            return;
        }

        // --- Логіка Фази 3 (ВИПРАВЛЕНО) ---
        if (this.isPhase3) {
            // Якщо це Final Sting І бос вразливий -> Миттєва смерть
            if (isFinalSting && this.isVulnerableToSpear) {
                this.stats.hp = 0; 
                console.log("Boss received FINAL STING! Boss defeated!");
                this.enterState('DEAD');
                this.scene.events.emit('bossDefeatedByFinalSting'); 
                return; 
            } 
            // Якщо це НЕ Final Sting (тобто Spear або AOE)
            else if (!isFinalSting) {
                // І бос НЕ вразливий
                if (!this.isVulnerableToSpear) {
                    console.log("Boss is in Phase 3 and invulnerable to this attack!");
                    this.scene.tweens.add({ // Відгук "блок"
                        targets: this, tint: 0xffa500, duration: 100, yoyo: true,
                        onComplete: () => { 
                            if (!this.isDead) this.setTint(0x00ffff); // Повертаємо відтінок фази
                        }
                    });
                    return; // БЛОКУЄМО УРОН
                }
                // (Якщо це Spear/AOE, і бос вразливий, урон пройде нижче)
            }
        }
        // --------------------

        // Застосовуємо урон (для Фаз 1, 2, або для вразливої Фази 3)
        this.stats.hp -= amount;
        console.log(`Boss took ${amount} damage, HP is now ${this.stats.hp}`);
        this.scene.events.emit('bossHpChanged', this.stats.hp, this.stats.maxHp); 

        // Логіка переходу між фазами
        if (!this.isPhase2 && this.stats.hp <= this.phase2TriggerHp) {
            this.isPhase2 = true;
            console.log("Boss entered Phase 2!");
            this.setTint(0xff0000); 
            this.scene.events.emit('bossPhase2Started');
            this.meleeCooldownTimer = 0;
            this.rangedCooldownTimer = 0;
            this.enterState('IDLE');
        } else if (!this.isPhase3 && this.stats.hp <= this.phase3TriggerHp) {
            this.isPhase3 = true;
            console.log("Boss entered Phase 3!");
            this.setTint(0x00ffff); // Блакитний відтінок
            this.scene.events.emit('bossPhase3Started');
            this.meleeCooldownTimer = 0;
            this.rangedCooldownTimer = 0;
            this.phase3SpecialAttackTimer = 0; 
            this.enterState('IDLE');
        }

        // Перевірка смерті (якщо урон не був летальною жертовною атакою)
        if (this.stats.hp <= 0) {
            this.stats.hp = 0;
            this.enterState('DEAD');
        } else {
            // У Фазі 3 бос не отримує стан 'HURT' від звичайних атак,
            // щоб не переривати його вразливість
            if (!this.isPhase3) {
                 this.enterState('HURT');
            }
        }
    }
}