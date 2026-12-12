import { env } from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handlePayment } from './api/payment.js'

function localPayments() {
  return {
    name: 'local-payments',
    apply: 'serve',
    configureServer(server) {
      const paymentEnv = loadEnv(server.config.mode, server.config.envDir, 'RAZORPAY_')
      if (env.RAZORPAY_KEY_ID) paymentEnv.RAZORPAY_KEY_ID = env.RAZORPAY_KEY_ID
      if (env.RAZORPAY_KEY_SECRET) paymentEnv.RAZORPAY_KEY_SECRET = env.RAZORPAY_KEY_SECRET

      server.middlewares.use(async (req, res, next) => {
        if (req.url.split('?')[0] !== '/api/payment') return next()

        res.status = (code) => {
          res.statusCode = code
          return res
        }
        res.json = (data) => {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(data))
        }

        if (req.method === 'POST') {
          try {
            req.setEncoding('utf8')
            let body = ''
            for await (const chunk of req.iterator({ destroyOnReturn: false })) {
              body += chunk
              if (body.length > 4096) {
                req.resume()
                return res.status(413).json({ error: 'Payment request is too large.' })
              }
            }
            req.body = JSON.parse(body)
          } catch {
            return res.status(400).json({ error: 'Invalid payment request.' })
          }
        }

        return handlePayment(req, res, paymentEnv)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localPayments()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  base: '/',
  server: {
    historyApiFallback: true,
  },
})
