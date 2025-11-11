// js/Checkpoint.js

export class Checkpoint extends Phaser.GameObjects.Sprite {
    constructor(scene, x, y, id) {
        super(scene, x, y, 'checkpoint_placeholder');
        scene.add.existing(this);
        
        // Додаємо до фізики як СТАТИЧНИЙ об'єкт (true)
        scene.physics.add.existing(this, true); 

        // --- ВИДАЛЕНО РЯДКИ, ЩО ВИКЛИКАЛИ ПОМИЛКУ ---
        // this.body.setAllowGravity(false); // Статичні тіла не мають цієї функції
        // this.body.setImmovable(true);    // Статичні тіла вже нерухомі
        // ------------------------------------------

        // Встановлюємо розмір для зони тригера
        this.body.setSize(64, 128);       
        this.body.setOffset(0, -32);      

        this.id = id;                     
        this.activated = false;           
        this.name = 'CHECKPOINT';         

        this.setAlpha(0.5); // Напівпрозорий
    }

    activate() {
        if (!this.activated) {
            this.activated = true;
            this.setAlpha(1); // Стає непрозорим
            this.scene.events.emit('checkpointActivated', this.id, this.x, this.y); 
            console.log(`Checkpoint ${this.id} activated at (${this.x}, ${this.y})`);
        }
    }
}