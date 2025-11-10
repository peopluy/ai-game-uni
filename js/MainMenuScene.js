// js/MainMenuScene.js

export class MainMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenuScene' });
    }

    create() {
        // Забезпечуємо, що жодна інша сцена GAMEPLAY не активна
        // Це важливо, щоб MainScene не перехоплювала ввід
        if (this.scene.isActive('MainScene')) {
            this.scene.stop('MainScene');
        }
        if (this.scene.isActive('PauseScene')) {
            this.scene.stop('PauseScene');
        }
        if (this.scene.isActive('GameOverScene')) {
            this.scene.stop('GameOverScene');
        }

        this.add.text(400, 250, 'Queen\'s Sting', { fontSize: '48px', fill: '#ffffff' }).setOrigin(0.5);
        
        const startButton = this.add.text(400, 350, 'Start Game', { fontSize: '32px', fill: '#0f0' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true }); // Додаємо курсор, щоб візуально підтвердити інтерактивність
        
        // Обробник натискання кнопки
        startButton.on('pointerdown', () => {
            console.log("Start Game button clicked!"); // Логуємо для дебагу
            this.scene.start('MainScene'); // Запускаємо нашу головну ігрову сцену
        });
        
        // Додамо невелику візуальну підказку при наведенні
        startButton.on('pointerover', () => {
            startButton.setStyle({ fill: '#ff0' }); // Змінюємо колір при наведенні
        });

        startButton.on('pointerout', () => {
            startButton.setStyle({ fill: '#0f0' }); // Повертаємо початковий колір
        });
    }
}