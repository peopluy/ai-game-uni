// js/WinScene.js

export class WinScene extends Phaser.Scene {
    constructor() {
        super({ key: 'WinScene' });
    }

    create() {
        const cameraWidth = this.cameras.main.width;
        const cameraHeight = this.cameras.main.height;

        // Зелений/Золотий фон перемоги
        this.add.rectangle(cameraWidth / 2, cameraHeight / 2, cameraWidth, cameraHeight, 0x000000, 0.9)
            .setScrollFactor(0);

        const titleStyle = { 
            fontSize: '84px', 
            fill: '#ffd700', // Золотий
            fontFamily: 'Arial Black',
            align: 'center'
        };

        const textStyle = { 
            fontSize: '32px', 
            fill: '#ffffff', 
            fontFamily: 'Arial',
            align: 'center'
        };

        this.add.text(cameraWidth / 2, cameraHeight / 2 - 100, 'VICTORY!', titleStyle)
            .setOrigin(0.5).setScrollFactor(0);

        this.add.text(cameraWidth / 2, cameraHeight / 2 + 50, 'The Hive is Safe.', textStyle)
            .setOrigin(0.5).setScrollFactor(0);

        this.add.text(cameraWidth / 2, cameraHeight / 2 + 100, 'Your sacrifice will be remembered.', textStyle)
            .setOrigin(0.5).setScrollFactor(0);

        const menuButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 200, 'Return to Menu', { ...textStyle, fill: '#0f0', fontSize: '48px' })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0);

        menuButton.on('pointerdown', () => {
            this.scene.start('MainMenuScene', { newGame: true });
        });
    }
}