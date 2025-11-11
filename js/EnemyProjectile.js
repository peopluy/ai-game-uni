// js/EnemyProjectile.js

export class EnemyProjectile extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        // Конструктор тепер приймає лише базові параметри
        super(scene, x, y, 'enemy_projectile_placeholder');
        
        this.scene = scene;
        this.name = 'ENEMY_PROJECTILE';
        this.damage = 0;  // Урон буде встановлено при пострілі
        this.speed = 300; // Швидкість снаряда
        
        // Додаємо до сцени та фізики
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);
        this.body.setCircle(this.width / 2); // Круглий хітбокс
        this.body.setCollideWorldBounds(true);
        this.body.onWorldBounds = true; // Для знищення за межами екрану

        // Обробник виходу за межі світу
        this.scene.physics.world.on('worldbounds', (body) => {
            if (body.gameObject === this) {
                this.destroy();
            }
        });
    }

    /**
     * Запускає снаряд у бік цілі та встановлює його урон.
     * @param {number} targetX - X-координата цілі
     * @param {number} targetY - Y-координата цілі
     * @param {number} damage - Кількість урону
     */
    fire(targetX, targetY, damage) {
        this.damage = damage; // Встановлюємо урон
        const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
        // Встановлюємо швидкість ПІСЛЯ того, як об'єкт додано до фізики/групи
        this.scene.physics.velocityFromRotation(angle, this.speed, this.body.velocity);
    }
}