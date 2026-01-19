# Use Node.js Alpine image for small footprint
FROM node:18-alpine

# Install Python3, pip, and ffmpeg (often useful for yt-dlp)
RUN apk add --no-cache python3 py3-pip ffmpeg

# Create a virtual environment for Python to avoid breaking system packages
# (Alpine 3.19+ / Python 3.11+ restricts global pip installs)
RUN python3 -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Install yt-dlp in the virtual environment
RUN pip install --no-cache-dir yt-dlp

# Verify yt-dlp installation
RUN yt-dlp --version

WORKDIR /app

# Install Node dependencies
COPY package*.json ./
RUN npm install

# Copy app source
COPY . .

EXPOSE 3000

CMD ["node", "index.js"]
