const express = require('express');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
const PORT = 3001;
// A simple homepage so the server doesn't show an error when visited
app.get('/', (req, res) => {
    res.send("🟢 Course Tracker WebSocket Server is Live and Running!");
});

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Start HTTP Server
const server = app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

// Start WebSocket Server
const wss = new WebSocketServer({ server });

// Application State
let currentActiveUser = null; 

// Broadcast system state to all connected browser tabs
function broadcastState() {
    const payload = JSON.stringify({
        type: 'STATE_UPDATE',
        activeUser: currentActiveUser
    });
    
    wss.clients.forEach((client) => {
        if (client.readyState === client.OPEN) {
            client.send(payload);
        }
    });
}

wss.on('connection', (ws) => {
    // Send current state to newly connected client immediately
    ws.send(JSON.stringify({ type: 'STATE_UPDATE', activeUser: currentActiveUser }));

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            if (data.type === 'LOGIN') {
                // Enforce 1 user limit: Setting new active user automatically logs out the previous one
                currentActiveUser = data.user;
                console.log(`User logged in: ${currentActiveUser}`);
                broadcastState();
            } 
            
            else if (data.type === 'LOGOUT') {
                // Only clear the session if the user logging out is actually the active one
                if (currentActiveUser === data.user) {
                    console.log(`User logged out: ${currentActiveUser}`);
                    currentActiveUser = null;
                    broadcastState();
                }
            }
        } catch (err) {
            console.error('Error processing message:', err);
        }
    });

    ws.on('close', () => {
        // Optional: Implement a timeout disconnect here if tracking strict browser closure
    });
});
