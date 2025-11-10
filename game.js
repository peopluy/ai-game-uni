// game.js

import { MainMenuScene } from './js/MainMenuScene.js'; // НОВИЙ ІМПОРТ
import { MainScene } from './js/MainScene.js';
import { PauseScene } from './js/PauseScene.js';     // НОВИЙ ІМПОРТ
import { GameOverScene } from './js/GameOverScene.js'; // НОВИЙ ІМПОРТ

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            debug: true
        }
    },
    // ОНОВЛЕНО: Додаємо всі сцени сюди. Перша сцена у списку запускається автоматично.
    scene: [MainMenuScene, MainScene, PauseScene, GameOverScene]
};

const game = new Phaser.Game(config);