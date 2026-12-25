import Phaser from 'phaser';
import { RaceScene } from './scenes/RaceScene';

function getContainerSize(): { width: number; height: number } {
  const container = document.getElementById('game-container');
  const rect = container?.getBoundingClientRect();
  const width = Math.max(320, Math.round(rect?.width || window.innerWidth || 1280));
  const height = Math.max(240, Math.round(rect?.height || window.innerHeight || 720));
  return { width, height };
}

function bootGame(): void {
  const { width, height } = getContainerSize();
  const isFileProtocol = window.location.protocol === 'file:';
  const config: Phaser.Types.Core.GameConfig = {
    type: isFileProtocol ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#2e7d32',
    ...(isFileProtocol
      ? {
          loader: {
            imageLoadType: 'HTMLImageElement',
          },
        }
      : {}),
    scale: {
      mode: Phaser.Scale.RESIZE,
      width,
      height,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    scene: [RaceScene],
  };

  const game = new Phaser.Game(config);

  const syncScaleToContainer = (): void => {
    if (!game || !game.isBooted || !game.canvas || !game.scale) return;
    const next = getContainerSize();
    if (game.scale.width !== next.width || game.scale.height !== next.height) {
      game.scale.resize(next.width, next.height);
    }
  };

  // Guard WebGL context loss gracefully and keep canvas synced to viewport
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
    syncScaleToContainer();
  });

  window.addEventListener('resize', syncScaleToContainer);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(syncScaleToContainer, 120);
  });

  const container = document.getElementById('game-container');
  if (container && typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => syncScaleToContainer());
    ro.observe(container);
  }
}

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(bootGame, bootGame);
} else {
  bootGame();
}
