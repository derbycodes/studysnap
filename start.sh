#!/bin/bash
set -e

echo "Initializing system audio and displays..."

# Initialize D-Bus and PulseAudio to run in the background
mkdir -p /var/run/dbus
dbus-daemon --system --fork
pulseaudio -D --exit-idle-time=-1

echo "Starting Node server..."
# Start the Node.js application
exec npm start
