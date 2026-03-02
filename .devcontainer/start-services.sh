#!/bin/bash
set -e

echo "🚀 Starting services..."

# Start MySQL
echo "🗄️ Starting MySQL..."
service mysql start || true

# Start PHP built-in server or nginx
echo "🌐 Starting web server..."
if [ ! -d "/etc/nginx/sites-enabled/default" ]; then
  # Use PHP built-in server as fallback
  cd /workspace/wordpress
  php -S localhost:80 &
else
  service nginx start || true
fi

echo "✅ Services started!"
echo "🌐 WordPress available at: http://localhost"