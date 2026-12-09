const path = require('node:path');
const { container } = require('webpack');

module.exports = {
  mode: 'development',
  entry: './host/entry.js',
  output: {
    path: path.resolve(__dirname, 'dist-host'),
    publicPath: 'https://host.test/',
    uniqueName: 'plain_host',
    clean: true,
  },
  plugins: [
    new container.ModuleFederationPlugin({
      name: 'plain_host',
      filename: 'remoteEntry.js',
      library: { type: 'var', name: 'plain_host' },
      remoteType: 'script',
      exposes: { './Registration': './host/registration.js' },
      remotes: { vite_remote: 'vite_remote@https://remote.test/remoteEntry.js' },
      shared: {
        vue: { singleton: true, requiredVersion: false },
        'toy-elements/widget': { singleton: true, requiredVersion: false },
      },
    }),
  ],
};
