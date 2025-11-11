// js/EnemyProjectile.js

export class EnemyProjectile extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'enemy_projectile_placeholder');
        
        this.scene = scene;
        this.name = 'ENEMY_PROJECTILE';
        this.damage = 0; 
        
        // --- ДОДАНО: Об'єкт stats для уніфікації зі швидкістю інших ворогів ---
        this.stats = {
            moveSpeed: 300, // Швидкість снаряда, раніше була this.speed
        };

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);
        this.body.setCircle(this.width / 2); // Круглий хітбокс
        this.body.setCollideWorldBounds(true);
        this.body.onWorldBounds = true; // Для знищення за межами екрану

        this.scene.physics.world.on('worldbounds', (body) => {
            if (body.gameObject === this) {
                // Використовуємо disableBody для повернення в пул, а не destroy
                this.disableBody(true, true); 
            }
        });
    }

    /**
     * Запускає снаряд у бік цілі та встановлює його урон.
     * Активує снаряд та задає початкову швидкість.
     * @param {number} targetX - X-координата цілі
     * @param {number} targetY - Y-координата цілі
     * @param {number} damage - Кількість урону
     */
    fire(targetX, targetY, damage) {
        this.damage = damage; // Встановлюємо урон

        this.enableBody(true, this.x, this.y, true, true); // Активуємо снаряд

        const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
        // --- ВИПРАВЛЕНО: Використовуємо this.stats.moveSpeed ---
        this.scene.physics.velocityFromRotation(angle, this.stats.moveSpeed, this.body.velocity);
    }

    // Метод update може бути порожнім, якщо вся логіка руху в fire
    update(time, delta) {
        // Якщо потрібно відстежувати щось під час польоту, додайте сюди
    }
}