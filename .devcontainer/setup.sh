#!/bin/bash
set -e

echo "🔧 Installing system dependencies..."
apt-get update
apt-get install -y \
  mysql-server \
  mariadb-server \
  mariadb-client \
  nginx \
  curl \
  wget \
  git \
  zip \
  unzip \
  imagemagick \
  libmagickwand-dev
echo "✅ System dependencies installed"

# Install PHP extensions
echo "📦 Installing PHP extensions..."
docker-php-ext-install \
  mysqli \
  pdo_mysql \
  gd \
  curl \
  json \
  mbstring \
  xml \
  zip

# Enable PHP extensions
docker-php-ext-enable mysqli pdo_mysql
echo "✅ PHP extensions installed"