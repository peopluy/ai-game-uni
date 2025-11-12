// js/ItemHoneyShard.js

export class ItemHoneyShard extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'healing_honey_shard');
        this.scene = scene;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false); 
        this.body.setImmovable(true);    
        this.body.setCollideWorldBounds(true); 

        // --- ВИПРАВЛЕНО: Зменшуємо розмір і підганяємо хітбокс ---
        const scaleFactor = 0.1; // Зменшуємо до 10% від оригінального розміру
        this.setScale(scaleFactor);

        // Отримуємо оригінальний розмір текстури
        const textureWidth = this.texture.source[0].width;
        // Рахуємо радіус для зменшеного об'єкта
        const scaledRadius = (textureWidth / 2) * scaleFactor;

        this.body.setCircle(scaledRadius);
        // --------------------------------------------------------

        this.setOrigin(0.5); 
        this.name = 'ITEM_HONEY_SHARD'; 

        this.stats = {
            healingAmount: 10
        };

        this.originalY = y;
        this.scene.tweens.add({
            targets: this,
            y: this.originalY + 10,
            duration: 1000,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });
    }

    update(time, delta) {
        // У цьому класі update не потрібен завдяки твінам
    }
}