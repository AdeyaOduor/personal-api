// ecosystem.config.js
module.exports = {
    apps: [{
        name: 'personal-api',
        script: './src/server.js',
        instances: 1,
        exec_mode: 'fork',
        watch: false,
        max_memory_restart: '500M',
        env: {
            NODE_ENV: 'production',
            PORT: 3000
        },
        error_file: './logs/err.log',
        out_file: './logs/out.log',
        log_file: './logs/combined.log',
        time: true,
        autorestart: true,
        restart_delay: 4000,
        max_restarts: 10,
        min_uptime: 10000
    }]
};