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

import { MainMenuScene } from './js/MainMenuScene.js';
import { Level1Scene } from './js/Level1Scene.js';
import { Level2Scene } from './js/Level2Scene.js';
import { Level3Scene } from './js/Level3Scene.js';
import { Level4Scene } from './js/Level4Scene.js';
import { BossLevelScene } from './js/BossLevelScene.js';
import { PauseScene } from './js/PauseScene.js';
import { GameOverScene } from './js/GameOverScene.js';
import { WinScene } from './js/WinScene.js'; // <--- ДОДАНО

const config = {
    type: Phaser.AUTO,
    width: GDD_CONFIG.width, 
    height: GDD_CONFIG.height, 
    parent: 'game-container', 
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: true
        }
    },
    // --- ДОДАНО WinScene В КІНЕЦЬ СПИСКУ ---
    scene: [MainMenuScene, Level1Scene, Level2Scene, Level3Scene, Level4Scene, BossLevelScene, PauseScene, GameOverScene, WinScene] 
};

const game = new Phaser.Game(config);