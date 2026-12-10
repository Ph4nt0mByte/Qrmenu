// PM2 process configuration for the QR Menu backend.
// Usage:
//   cd backend && npm run build
//   pm2 start ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'qr-menu-backend',
      cwd: './backend',
      script: 'dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '350M',
      env: {
        NODE_ENV: 'production',
        PORT: 4000,
      },
      out_file: './logs/qr-menu-out.log',
      error_file: './logs/qr-menu-error.log',
      merge_logs: true,
      time: true,
    },
  ],
};
