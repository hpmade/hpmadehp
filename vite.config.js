import { readdirSync, readFileSync } from 'node:fs';

export default {
    build: {
        rollupOptions: { input: ['index.html', 'games.html'] }
    },
    plugins: [{
        name: 'arcade-games',
        apply: 'build',
        // The game uses classic scripts with shared globals and relative URLs.
        buildStart() {
            for (const name of ['ソラノハ・ひとり用.html', 'island.html', 'materials.css', 'materials.js']) {
                const fileName = 'mikura/' + name;
                this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) });
            }
            // Keep the embedded build atomic, including on hosts with long-lived JS caches.
            const city = 'doukana/sIOkAzE city.html';
            this.emitFile({ type: 'asset', fileName: city, source: readFileSync(city) });
            for (const name of readdirSync('doukana/drive').filter(name => name === 'index.html' || name.endsWith('.js'))) {
                const fileName = 'doukana/drive/' + name;
                this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) });
            }
        }
    }]
};
