// js/MainMenuScene.js

export class MainMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenuScene' });
    }

    preload() {
        // --- Завантаження музики ---
        this.load.audio('bgm', 'assets/Whispering_Wings.mp3');
        this.load.image('background_lvl1', 'assets/lvl1.png'); // Завантажимо фон для меню теж
    }

    create() {
        // --- Логіка музики ---
        // Перевіряємо, чи музика вже грає, щоб не запускати її двічі при поверненні в меню
        if (!this.sound.get('bgm')) {
            const music = this.sound.add('bgm', { 
                volume: 0.5, // Початкова гучність 50%
                loop: true   // Зациклити
            });
            music.play();
        }
        // ---------------------

        const cameraWidth = this.cameras.main.width;
        const cameraHeight = this.cameras.main.height;

        // Зупиняємо інші сцени, якщо ми повернулися з гри
        if (this.scene.isActive('Level1Scene')) this.scene.stop('Level1Scene');
        if (this.scene.isActive('Level2Scene')) this.scene.stop('Level2Scene');
        if (this.scene.isActive('Level3Scene')) this.scene.stop('Level3Scene');
        if (this.scene.isActive('Level4Scene')) this.scene.stop('Level4Scene');
        if (this.scene.isActive('BossLevelScene')) this.scene.stop('BossLevelScene');
        if (this.scene.isActive('PauseScene')) this.scene.stop('PauseScene');
        if (this.scene.isActive('GameOverScene')) this.scene.stop('GameOverScene');
        if (this.scene.isActive('WinScene')) this.scene.stop('WinScene');

        // Фон
        this.add.image(cameraWidth / 2, cameraHeight / 2, 'background_lvl1')
            .setDisplaySize(cameraWidth, cameraHeight);
        
        // Затемнення фону для кращої читабельності тексту
        this.add.rectangle(cameraWidth / 2, cameraHeight / 2, cameraWidth, cameraHeight, 0x000000, 0.6);

        const titleStyle = { 
            fontSize: '96px', 
            fill: '#ffd700', 
            fontFamily: 'Arial Black',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 8
        };

        const buttonStyle = { 
            fontSize: '48px', 
            fill: '#ffffff', 
            fontFamily: 'Arial',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 4
        };

        this.add.text(cameraWidth / 2, cameraHeight / 2 - 200, 'Queen\'s Sting', titleStyle)
            .setOrigin(0.5);

        const startGameButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 50, 'Start Game', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        startGameButton.on('pointerdown', () => {
            // Завжди скидаємо чекпойнт при старті з меню
            localStorage.removeItem('lastCheckpointX');
            localStorage.removeItem('lastCheckpointY');
            this.scene.start('Level1Scene');
        });
        startGameButton.on('pointerover', () => startGameButton.setStyle({ fill: '#ffff00' }));
        startGameButton.on('pointerout', () => startGameButton.setStyle({ fill: '#ffffff' }));

        // --- Кнопка налаштувань ---
        const optionsButton = this.add.text(cameraWidth / 2, cameraHeight / 2 + 150, 'Options', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        optionsButton.on('pointerdown', () => {
            this.scene.start('OptionsScene'); // Перехід до налаштувань
        });
        optionsButton.on('pointerover', () => optionsButton.setStyle({ fill: '#ffff00' }));
        optionsButton.on('pointerout', () => optionsButton.setStyle({ fill: '#ffffff' }));
        // --------------------------

        this.add.text(cameraWidth / 2, cameraHeight - 50, 'v0.2.0', { fontSize: '18px', fill: '#cccccc' })
            .setOrigin(0.5);
    }
}