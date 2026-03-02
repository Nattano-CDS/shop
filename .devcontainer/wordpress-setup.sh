#!/bin/bash
set -e

echo "🚀 Setting up WordPress..."

# Create WordPress directory
WORDPRESS_DIR="/workspace/wordpress"
mkdir -p "$WORDPRESS_DIR"

# Download WordPress
echo "📥 Downloading WordPress..."
cd "$WORDPRESS_DIR"
wp core download --allow-root || true

# Create wp-config.php
echo "⚙️ Creating wp-config.php..."
wp config create \  
  --dbname=wordpress \  
  --dbuser=root \  
  --dbpass=root \  
  --dbhost=localhost \  
  --allow-root \  
  --force || true

# Start MySQL service
echo "🗄️ Starting MySQL..."
service mysql start || true
sleep 2

# Create database
echo "📊 Creating database..."
mysql -u root -proot -e "CREATE DATABASE IF NOT EXISTS wordpress;" || true

# Install WordPress
echo "🔧 Installing WordPress..."
wp core install \  
  --url="http://localhost" \  
  --title="WordPress Development" \  
  --admin_user="admin" \  
  --admin_password="admin123" \  
  --admin_email="admin@example.com" \  
  --allow-root \  
  --skip-plugins \  
  --skip-themes || true

echo "✅ WordPress setup complete!"
echo "🔐 Admin user: admin"
echo "🔐 Admin password: admin123"