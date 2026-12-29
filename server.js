import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const app = express();
const server = createServer(app);
const io = new Server(server);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const allusers = Object.create(null);

app.use(express.static(join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(join(__dirname, 'index.html'));
});

io.on('connection', (socket) => {

    console.log('User connected:', socket.id);

    socket.on('join-user', (username) => {

        if (typeof username !== 'string') {
            socket.emit('join-error', 'Invalid username');
            return;
        }

        username = username.trim();

        if (!username) {
            socket.emit('join-error', 'Username is required');
            return;
        }

        if (Object.prototype.hasOwnProperty.call(allusers, username)) {
            socket.emit('join-error', 'Username already exists');
            return;
        }

        allusers[username] = {
            username,
            id: socket.id
        };

        console.log(username, 'joined');

        socket.emit('join-success', username);
        io.emit('joined', allusers);
    });

    socket.on('offer', ({ from, to, offer } = {}) => {

        if (
            !from ||
            !to ||
            !offer ||
            !allusers[from] ||
            allusers[from].id !== socket.id ||
            !allusers[to]
        ) {
            return;
        }

        io.to(allusers[to].id).emit('offer', {
            from,
            to,
            offer
        });
    });

    socket.on('answer', ({ from, to, answer } = {}) => {

        if (
            !from ||
            !to ||
            !answer ||
            !allusers[from] ||
            allusers[from].id !== socket.id ||
            !allusers[to]
        ) {
            return;
        }

        io.to(allusers[to].id).emit('answer', {
            from,
            to,
            answer
        });
    });

    socket.on('icecandidate', ({ from, to, candidate } = {}) => {

        if (
            !from ||
            !to ||
            !candidate ||
            !allusers[from] ||
            allusers[from].id !== socket.id ||
            !allusers[to]
        ) {
            return;
        }

        io.to(allusers[to].id).emit('icecandidate', {
            from,
            to,
            candidate
        });
    });

    socket.on('end-call', ({ from, to } = {}) => {

        if (
            !from ||
            !to ||
            !allusers[from] ||
            allusers[from].id !== socket.id ||
            !allusers[to]
        ) {
            return;
        }

        io.to(allusers[to].id).emit('end-call', {
            from,
            to
        });

        console.log(from, 'ended the call with', to);
    });

    socket.on('disconnect', () => {

        console.log('User disconnected:', socket.id);

        for (const username in allusers) {

            if (allusers[username].id === socket.id) {
                delete allusers[username];
                console.log(username, 'left');
                break;
            }
        }

        io.emit('joined', allusers);
    });

});

server.listen(9001, () => {
    console.log('Server listening on http://localhost:9001');
});