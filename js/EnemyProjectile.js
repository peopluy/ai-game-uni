// js/EnemyProjectile.js

export class EnemyProjectile extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'ranged_attack_texture');
        
        this.scene = scene;
        this.name = 'ENEMY_PROJECTILE';
        this.damage = 0; 
        
        this.stats = {
            moveSpeed: 300, 
        };

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);

        // --- ОСНОВНЕ ВИПРАВЛЕННЯ: ПОВЕРТАЄМО МАСШТАБУВАННЯ ---

        // 1. Встановлюємо бажаний масштаб (0.1 = 10% від оригіналу)
        const scaleFactor = 0.1; 
        this.setScale(scaleFactor);

        // 2. Встановлюємо хітбокс, який відповідає НОВОМУ (зменшеному) розміру
        // Отримуємо оригінальну ширину текстури (ДО масштабування)
        const originalTextureWidth = this.texture.source[0].width; 
        
        // Розраховуємо радіус хітбоксу на основі масштабованого розміру
        const scaledHitboxRadius = (originalTextureWidth / 2) * scaleFactor;
        
        this.body.setCircle(scaledHitboxRadius); 
        // -----------------------------------------------------

        this.body.setCollideWorldBounds(true);
        this.body.onWorldBounds = true; 

        this.scene.physics.world.on('worldbounds', (body) => {
            if (body.gameObject === this) {
                this.disableBody(true, true); 
            }
        });
    }

    /**
     * Запускає снаряд у бік цілі та встановлює його урон.
     */
    fire(targetX, targetY, damage) {
        this.damage = damage; 

        this.enableBody(true, this.x, this.y, true, true); 

        const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
        this.rotation = angle; // Повертаємо спрайт у напрямку польоту
        this.scene.physics.velocityFromRotation(angle, this.stats.moveSpeed, this.body.velocity);
    }

    update(time, delta) {
        // (порожньо)
    }
}