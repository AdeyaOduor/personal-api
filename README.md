### to run personal-api
    - npm ren dev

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
5. Install and Configure Nginx;
          