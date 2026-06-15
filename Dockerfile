FROM mcr.microsoft.com/playwright:v1.40.0-jammy

# Install FFmpeg, Xvfb, PulseAudio, and process utilities
RUN apt-get update && \
    apt-get install -y ffmpeg xvfb pulseaudio dbus-x11 procps iproute2 && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first for layer caching
COPY package*.json ./
RUN npm install

# Copy application code
COPY . .
RUN npm run build

# Setup start script
COPY start.sh /start.sh
RUN chmod +x /start.sh

# Run the app
CMD ["/start.sh"]
