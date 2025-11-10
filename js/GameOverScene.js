// js/GameOverScene.js

export class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    create() {
        // Темний фон
        this.add.rectangle(400, 300, 800, 600, 0x000000, 0.9);
        this.add.text(400, 250, 'GAME OVER', { fontSize: '48px', fill: '#f00' }).setOrigin(0.5);

        // Поки що додамо лише кнопку повернення в меню
        // GDD Таблиця 6.1: GAME_OVER -> (Input.RetryGame) -> MAIN_MENU [cite: 313]
        const menuButton = this.add.text(400, 400, 'Back to Menu', { fontSize: '32px', fill: '#ffffff' })
            .setOrigin(0.5)
            .setInteractive();
            
        menuButton.on('pointerdown', () => {
            this.scene.stop('MainScene'); // Повністю зупиняємо ігрову сцену
            this.scene.start('MainMenuScene');
        });
        
        // Наступним кроком ми додамо сюди логіку "Retry Level" (Розділ 6.2)
    }
}