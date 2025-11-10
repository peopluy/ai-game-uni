// game.js

import { MainScene } from './js/MainScene.js';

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
    scene: MainScene
};

const game = new Phaser.Game(config);