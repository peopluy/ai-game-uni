// js/GameOverScene.js

export class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    init(data) {
        this.fromScene = data.fromScene || 'Level1Scene'; 
        console.log(`GameOverScene loaded from: ${this.fromScene}`);
    }

    create() {
        const cameraWidth = this.cameras.main.width;
        const cameraHeight = this.cameras.main.height;

        this.add.rectangle(cameraWidth / 2, cameraHeight / 2, cameraWidth, cameraHeight, 0x000000, 0.8)
            .setScrollFactor(0);

        const textStyle = { 
            fontSize: '64px', 
            fill: '#ff0000',
            fontFamily: 'Arial',
            align: 'center'
        };
        const buttonStyle = { 
            fontSize: '48px', 
            fill: '#ffffff',
            fontFamily: 'Arial',
            align: 'center'
        };

        this.add.text(cameraWidth / 2, cameraHeight / 2 - 150, 'GAME OVER', textStyle)
            .setOrigin(0.5)
            .setScrollFactor(0);

        // 1. "Retry (Checkpoint)" -> ПЕРЕЗАПУСКАЄ ПОТОЧНИЙ РІВЕНЬ З ОСТАННЬОГО ЧЕКПОЇНТА
        const retryButton = this.add.text(cameraWidth / 2, cameraHeight / 2, 'Retry (Checkpoint)', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        retryButton.on('pointerdown', () => {
            this.scene.stop(this.fromScene); 
            this.scene.stop();              
            this.scene.start(this.fromScene, { newGame: false }); // Перезапускаємо поточний рівень, не очищуючи чекпоїнт (він завантажиться з localStorage)
        });
        retryButton.on('pointerover', () => retryButton.setStyle({ fill: '#ffff00' }));
        retryButton.on('pointerout', () => retryButton.setStyle({ fill: '#ffffff' }));

        // 2. "Restart Game" -> ЗАВЖДИ ПОЧИНАЄ ГРУ З LEVEL 1
        const restartButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 80, 'Restart Game', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        restartButton.on('pointerdown', () => {
            this.scene.stop(this.fromScene); // Зупиняємо поточну сцену
            this.scene.stop();
            // --- ОНОВЛЕНО: ЗАВЖДИ ЗАПУСКАЄМО Level1Scene ---
            this.scene.start('Level1Scene', { newGame: true }); // Завжди починаємо з Level1Scene і очищуємо чекпоїнти
            // ------------------------------------------
        });
        restartButton.on('pointerover', () => restartButton.setStyle({ fill: '#ffff00' }));
        restartButton.on('pointerout', () => restartButton.setStyle({ fill: '#ffffff' }));

        // 3. "Quit to Menu" -> Вихід в головне меню (також очищує чекпоїнти)
        const quitButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 160, 'Quit to Menu', { ...buttonStyle, fontSize: '36px', fill: '#cccccc' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);
        quitButton.on('pointerdown', () => {
            this.scene.stop(this.fromScene);
            this.scene.stop();
            this.scene.start('MainMenuScene'); 
        });
        quitButton.on('pointerover', () => quitButton.setStyle({ fill: '#ffffff' }));
        quitButton.on('pointerout', () => quitButton.setStyle({ fill: '#cccccc' }));
    }
}