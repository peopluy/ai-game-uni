// game.js

export const GDD_CONFIG = {
    MAX_MOVE_SPEED: 10 * 32,
    MAX_FALL_SPEED: 15 * 32,
    HORIZONTAL_DECELERATION: 1500,
    HORIZONTAL_ACCELERATION: 1000,
    FLIGHT_THRUST: 1200,
    WORLD_GRAVITY: 800,
    MAX_FLIGHT_SPEED: 8 * 32,
    aoeCooldown: 3000
};

GDD_CONFIG.width = 1920; 
GDD_CONFIG.height = 1080; 

window.GDD_CONFIG = GDD_CONFIG;

// --- ІМПОРТУЄМО СЦЕНИ ---
import { MainMenuScene } from './js/MainMenuScene.js';
import { OptionsScene } from './js/OptionsScene.js'; // <--- ДОДАНО
import { Level1Scene } from './js/Level1Scene.js';
import { Level2Scene } from './js/Level2Scene.js';
import { Level3Scene } from './js/Level3Scene.js';
import { Level4Scene } from './js/Level4Scene.js';
import { BossLevelScene } from './js/BossLevelScene.js';
import { PauseScene } from './js/PauseScene.js';
import { GameOverScene } from './js/GameOverScene.js';
import { WinScene } from './js/WinScene.js';

const config = {
    type: Phaser.AUTO,
    // Масштабування на весь екран
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: GDD_CONFIG.width,
        height: GDD_CONFIG.height
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false 
        }
    },
    // --- ДОДАНО OptionsScene ДО СПИСКУ ---
    scene: [MainMenuScene, OptionsScene, Level1Scene, Level2Scene, Level3Scene, Level4Scene, BossLevelScene, PauseScene, GameOverScene, WinScene] 
};

const game = new Phaser.Game(config);