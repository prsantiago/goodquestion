import { build } from 'esbuild';
await build({ entryPoints: ['src/web/client.tsx'], bundle: true, outfile: 'dist/web/client.js', platform: 'browser', format: 'iife', minify: true });
