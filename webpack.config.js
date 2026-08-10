const path = require('path');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const { ProvidePlugin } = require('webpack');
const CopyPlugin = require('copy-webpack-plugin');

const DIST = path.resolve(__dirname, 'dist');

module.exports = {
  resolve: {
    fallback: {
      assert: require.resolve('assert/'),
      process: require.resolve('process/browser.js'),
      stream: require.resolve('stream-browserify'),
      http: false,
      https: false,
      zlib: false,
      url: false,
    },
    alias: {
      'process/browser': require.resolve('process/browser.js'),
    },
  },
  module: {
    rules: [
      {
        // AppKit / WalletConnect ship ESM; allow extension-less package subpaths.
        test: /\.m?js$/u,
        resolve: {
          fullySpecified: false,
        },
      },
    ],
  },
  devtool: 'eval-source-map',
  mode: 'development',
  entry: {
    main: './src/index.js',
    request: './src/request.js',
  },
  output: {
    path: DIST,
    // Must be a URL path, not a filesystem path. Absolute paths like
    // `/opt/build/repo/dist` break async chunk loading on Netlify/CDN.
    // `auto` resolves from the script that loaded the bundle (works for
    // site root and subdirectory deploys like GitHub Pages).
    publicPath: 'auto',
  },
  devServer: {
    client: {
      // This disables the error / warning overlay, which is distracting during
      // local development of the test dapp.
      overlay: false,
    },
    devMiddleware: {
      writeToDisk: true,
    },
    port: 9011,
    static: {
      directory: DIST,
    },
  },
  plugins: [
    new ProvidePlugin({
      Buffer: ['buffer', 'Buffer'],
      process: ['process/browser.js'],
    }),
    new CleanWebpackPlugin({ cleanStaleWebpackAssets: false }),

    // for build scripts
    new CopyPlugin({
      patterns: [
        {
          from: './src/*',
          globOptions: {
            ignore: ['**/*.js'],
          },
          to: '[name][ext]',
        },
      ],
    }),
  ],
};
