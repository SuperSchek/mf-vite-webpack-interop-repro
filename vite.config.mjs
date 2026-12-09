import { defineConfig } from 'vite';
import { federation } from '@module-federation/vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  root: 'remote',
  base: 'https://remote.test/',
  plugins: [
    vue(),
    federation({
      name: 'vite_remote',
      filename: 'mfEntry.js',
      varFilename: 'remoteEntry.js',
      exposes: { './Probe': new URL('./remote/probe.js', import.meta.url).pathname },
      remotes: process.env.SKIP_HOST ? {} : {
        plain_host: {
          type: 'var',
          name: 'plain_host',
          entryGlobalName: 'plain_host',
          entry: 'https://host.test/remoteEntry.js',
        },
      },
      shared: {
        vue: { singleton: true, requiredVersion: false },
        [process.env.PREFIX ? 'toy-elements/' : 'toy-elements/widget']: {
          singleton: true, requiredVersion: false,
        },
      },
      ...(process.env.STRATEGY ? { shareStrategy: process.env.STRATEGY } : {}),
      dts: false,
    }),
  ],
  build: { outDir: '../dist-remote', emptyOutDir: true, minify: false },
});
