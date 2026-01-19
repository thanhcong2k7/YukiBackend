const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get('/api/playlist', (req, res) => {
    const playlistId = req.query.id;
    if (!playlistId) {
        return res.status(400).json({ error: 'Missing playlist ID' });
    }

    // Basic validation to prevent arbitrary command injection
    // Allow alphanumeric, dashes, underscores
    if (!/^[a-zA-Z0-9_-]+$/.test(playlistId)) {
        return res.status(400).json({ error: 'Invalid playlist ID format' });
    }

    const playlistUrl = `https://www.youtube.com/playlist?list=${playlistId}`;
    
    // --flat-playlist: fast, doesn't download video info, just list
    // --dump-single-json: outputs one JSON object
    // --no-warnings: cleaner output
    const command = `yt-dlp --dump-single-json --flat-playlist --no-warnings "${playlistUrl}"`;

    console.log(`Fetching: ${playlistId}`);

    exec(command, { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
        if (error) {
            console.error(`exec error: ${error.message}`);
            console.error(`stderr: ${stderr}`);
            return res.status(500).json({ error: 'Failed to fetch playlist' });
        }

        try {
            const data = JSON.parse(stdout);
            
            // Map to a cleaner format for frontend
            const tracks = data.entries ? data.entries.map(entry => ({
                id: entry.id,
                title: entry.title,
                artist: entry.uploader || 'YouTube',
                duration: entry.duration || 0, // Seconds
                thumbnail: `https://i.ytimg.com/vi/${entry.id}/default.jpg` // Construct default thumb
            })) : [];

            res.json({
                title: data.title,
                id: data.id,
                trackCount: tracks.length,
                tracks: tracks
            });
        } catch (e) {
            console.error('JSON parse error', e);
            res.status(500).json({ error: 'Failed to parse playlist data' });
        }
    });
});

app.get('/health', (req, res) => {
    res.send('OK');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
