## personal-api (HNG 14 DevOPs track exersise 1)
A personal API, with the following endpoints: 
  1. GET/: returning JSON response exactly;        {"message": "API is running"}, 
  2. GET/health {"message": "healthy"}, 
  3. GET/me returns; 
      {"name": "Adeya David", 
       "email": "hngdevops@hotmail.com", 
        "github": "https://github.com/HngDevops"
        }. 
 All endpoints must return Content-type: application/json, a http status code of 200 within 500ms by running;
    - npm run dev


## Deployment on VPS
1. Provision VPS (Digital occean, Linode, or Vultr)
    - Connect to your VPS (Ubuntu 22.04), and Update system via cli:         
          ssh root@YOUR_VPS_IP
          apt update && apt upgrade -y
2. Create Non-root user, and deploy;
          adduser deploy
          usermod -aG sudo deploy
          su - deploy
3. Install Node.js and PM2;
          curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
          sudo apt install -y nodejs
          sudo npm install -g pm2
          node --version
          npm --version
          pm2 --version   
4. Deploy the API;
          mkdir -p ~/personal-api
          cd ~/personal-api
          touch app.js server.js ecosystem.config .env
          npm init -y
          npm install 
          pm2 start ecosystem.config.js
          pm2 save
          pm2 startup 
5. Install and Configure Nginx;
          sudo apt install -y nginx
          sudo nano /etc/nginx/sites-available/personal-api

# /etc/nginx/sites-available/personal-api
upstream personal_api {
    server 127.0.0.1:3000;
    keepalive 64;
}

server {
    listen 80;
    listen [::]:80;
    server_name YOUR_VPS_IP;  # Replace with your IP or domain

    # Access logs
    access_log /var/log/nginx/personal-api-access.log;
    error_log /var/log/nginx/personal-api-error.log;

    # Increase max body size
    client_max_body_size 10M;

    # Root endpoint
    location / {
        proxy_pass http://personal_api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://personal_api/health;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Me endpoint
    location /me {
        proxy_pass http://personal_api/me;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

- Enable the site
sudo ln -s /etc/nginx/sites-available/personal-api /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default  # Remove default site

- Test Nginx configuration
sudo nginx -t

- Restart Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx

- Configure UFW
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS (if using SSL)
sudo ufw --force enable

- Verify UFW status
sudo ufw status verbose

# Install Certbot from Let's encrypt for SSL Certificate (replace with your domain)
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com

- Auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# /etc/nginx/sites-available/personal-api (with SSL)
server {
    listen 80;
    server_name api.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;
    ssl_session_timeout 1d;
    ssl_session_cache shared:SSL:50m;
    ssl_session_tickets off;

    # Modern configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers off;

    # HSTS
    add_header Strict-Transport-Security "max-age=63072000" always;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /health {
        proxy_pass http://127.0.0.1:3000/health;
    }

    location /me {
        proxy_pass http://127.0.0.1:3000/me;
    }
}

# Create health check script
sudo nano /usr/local/bin/api-monitor.sh
#!/bin/bash
# API Health Monitor

API_URL="http://localhost/health"
LOG_FILE="/var/log/api-monitor.log"

timestamp() {
    date '+%Y-%m-%d %H:%M:%S'
}

response=$(curl -s -o /dev/null -w "%{http_code}" $API_URL)

if [ "$response" = "200" ]; then
    echo "$(timestamp) - API is healthy" >> $LOG_FILE
else
    echo "$(timestamp) - API is DOWN! Status: $response" >> $LOG_FILE
    
    # Attempt to restart if down
    if [ "$response" != "200" ]; then
        echo "$(timestamp) - Attempting to restart API" >> $LOG_FILE
        cd /home/deploy/personal-api && pm2 restart personal-api
    fi
fi

# Make executable
sudo chmod +x /usr/local/bin/api-monitor.sh

# Add to crontab (runs every 5 minutes)
(crontab -l 2>/dev/null; echo "*/5 * * * * /usr/local/bin/api-monitor.sh") | crontab -

# Test locally on VPS
curl http://localhost/
curl http://localhost/health
curl http://localhost/me

# Check response times
time curl -s http://localhost/ > /dev/null

# Check PM2 status
pm2 status
pm2 logs personal-api --lines 20

# Check Nginx status
sudo systemctl status nginx

# From your local machine, test public endpoints
curl http://YOUR_VPS_IP/
curl http://YOUR_VPS_IP/health
curl http://YOUR_VPS_IP/me

# Test with response time measurement
curl -w "\nTime: %{time_total}s\n" http://YOUR_VPS_IP/me

# Test content type
curl -I http://YOUR_VPS_IP/me


// public-test.js
const https = require('http');

const API_URL = 'http://YOUR_VPS_IP'; // Replace with your VPS IP or domain

async function testEndpoint(endpoint, expectedStatus, expectedBody) {
    const startTime = Date.now();
    
    return new Promise((resolve) => {
        const req = http.get(`${API_URL}${endpoint}`, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const responseTime = Date.now() - startTime;
                const contentType = res.headers['content-type'];
                
                let body;
                try {
                    body = JSON.parse(data);
                } catch (e) {
                    body = data;
                }
                
                const statusMatch = res.statusCode === expectedStatus;
                const contentTypeMatch = contentType && contentType.includes('application/json');
                const timeMatch = responseTime < 500;
                
                let bodyMatch = true;
                if (expectedBody) {
                    for (const [key, value] of Object.entries(expectedBody)) {
                        if (body[key] !== value) {
                            bodyMatch = false;
                            break;
                        }
                    }
                }
                
                resolve({
                    endpoint,
                    status: res.statusCode,
                    expectedStatus,
                    statusMatch,
                    contentTypeMatch,
                    timeMatch,
                    responseTime,
                    bodyMatch,
                    body
                });
            });
        });
        
        req.on('error', (error) => {
            resolve({
                endpoint,
                error: error.message,
                statusMatch: false,
                contentTypeMatch: false,
                timeMatch: false,
                bodyMatch: false
            });
        });
        
        req.end();
    });
}

async function runPublicTests() {
    console.log('🌐 Testing Public API\n');
    console.log(`📍 API URL: ${API_URL}\n`);
    
    const tests = [
        { endpoint: '/', expectedStatus: 200, expectedBody: { message: "API is running" } },
        { endpoint: '/health', expectedStatus: 200, expectedBody: { message: "healthy" } },
        { endpoint: '/me', expectedStatus: 200, expectedBody: { 
            name: "Adeya David", 
            email: "hngdevops@hotmail.com", 
            github: "https://github.com/HngDevops" 
        }},
        { endpoint: '/invalid', expectedStatus: 404, expectedBody: { message: "Endpoint not found" } }
    ];
    
    let allPassed = true;
    
    for (const test of tests) {
        const result = await testEndpoint(test.endpoint, test.expectedStatus, test.expectedBody);
        
        if (result.error) {
            console.log(`❌ ${test.endpoint}`);
            console.log(`   Error: ${result.error}`);
            allPassed = false;
        } else {
            const passed = result.statusMatch && result.contentTypeMatch && result.timeMatch && result.bodyMatch;
            
            console.log(`${passed ? '✅' : '❌'} ${test.endpoint}`);
            console.log(`   Status: ${result.status} (expected ${test.expectedStatus}) ${result.statusMatch ? '✓' : '✗'}`);
            console.log(`   Content-Type: ${result.contentTypeMatch ? '✓' : '✗'} (application/json required)`);
            console.log(`   Response Time: ${result.responseTime}ms ${result.timeMatch ? '✓' : '✗'} (must be <500ms)`);
            console.log(`   Body: ${JSON.stringify(result.body)} ${result.bodyMatch ? '✓' : '✗'}`);
            console.log('');
            
            if (!passed) allPassed = false;
        }
    }
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(allPassed ? '🎉 All tests passed!' : '⚠️ Some tests failed');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

runPublicTests();

# Run these commands to verify everything is working

1. Check API is running
curl -s http://localhost/ | jq .

2. Check health endpoint
curl -s http://localhost/health | jq .

3. Check me endpoint
curl -s http://localhost/me | jq .

4. Check response time
time curl -s http://localhost/me > /dev/null

5. Check content type
curl -I http://localhost/me | grep content-type

6. Check PM2 persistence to show personal-api as online
pm2 list 

7. Check Nginx reverse proxy
curl -s http://localhost/ | jq .

8. Check from external (run on local machine)
curl http://YOUR_VPS_IP/me

- If API is not responding:
pm2 restart personal-api
pm2 logs personal-api

- If Nginx is not working:
sudo nginx -t
sudo systemctl status nginx
sudo journalctl -xe -u nginx

- If port 3000 is not listening:
netstat -tulpn | grep 3000
lsof -i :3000

- Check firewall:
sudo ufw status verbose

- Check API logs:
tail -f /home/deploy/personal-api/logs/out.log
tail -f /var/log/nginx/personal-api-access.log

