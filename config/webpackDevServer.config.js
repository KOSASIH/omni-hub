'use strict'

const errorOverlayMiddleware = require('react-dev-utils/errorOverlayMiddleware')
const noopServiceWorkerMiddleware = require('react-dev-utils/noopServiceWorkerMiddleware')
const config = require('./webpack.config.dev')
const paths = require('./paths')

const protocol = process.env.HTTPS === 'true' ? 'https' : 'http'
const host = process.env.HOST || '0.0.0.0'

module.exports = function (proxy, port) {
  return {
    allowedHosts: 'all',
    compress: true,
    static: {
      directory: paths.appPublic,
      publicPath: ['/'],
      watch: {
        ignored: /node_modules/
      }
    },
    devMiddleware: {
      publicPath: config.output.publicPath
    },
    hot: true,
    client: {
      logging: 'none',
      overlay: false
    },
    server: protocol,
    host,
    port,
    historyApiFallback: {
      disableDotRule: true
    },
    proxy,
    setupMiddlewares: (middlewares, devServer) => {
      if (!devServer) {
        throw new Error('webpack-dev-server is not defined')
      }
      middlewares.unshift(errorOverlayMiddleware())
      middlewares.push(noopServiceWorkerMiddleware('/'))
      return middlewares
    }
  }
}
