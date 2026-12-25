// `phaser` is loaded from the CDN as a global (see index.html).
// Re-export it as an ES module default so `import Phaser from 'phaser'` keeps working.
export default globalThis.Phaser;
