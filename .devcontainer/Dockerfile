FROM mcr.microsoft.com/devcontainers/php:8.1

# Install WordPress CLI
RUN curl -O https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar && \
    chmod +x wp-cli.phar && \
    mv wp-cli.phar /usr/local/bin/wp

# Install additional tools
RUN apt-get update && apt-get install -y \
    mysql-server \
    mariadb-client \
    nginx \
    curl \
    wget \
    && rm -rf /var/lib/apt/lists/*