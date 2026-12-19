import { readFileSync } from 'node:fs';

export default {
    build: {
        rollupOptions: { input: ['index.html', 'games.html'] }
    },
    plugins: [{
        name: 'arcade-drive',
        apply: 'build',
        // The game uses classic scripts with shared globals and relative URLs.
        buildStart() {
            for (const name of ['index.html', 'models.js', 'gt.js', 'game.js']) {
                const fileName = 'doukana/drive/' + name;
                this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) });
            }
        }
    }]
};
