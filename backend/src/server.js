import http from "http";
import { Server } from "socket.io";

import app from "./app.js";
import { port, reactUrl, keycloakUrl, keycloakRealm } from "./config/env.js"; 
import { getLatestRecap } from "./store/recapStore.js";

import { createRemoteJWKSet, jwtVerify } from 'jose';

const httpServer = http.createServer(app);
const io = new Server(httpServer, {  
    cors: {    
        origin: reactUrl
    },
});

app.set("io", io);

io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
        return next(new Error("Authentication error, no token provided."));
    }
    
    const JWKS = createRemoteJWKSet(new URL(`${keycloakUrl}/realms/${keycloakRealm}/protocol/openid-connect/certs`));
    jwtVerify(token, JWKS)
        .then(() => next())
        .catch((err) => next(new Error("Authentication error, invalid token. " + err.message)));
});

io.on("connection", (socket) => {  
    console.log("Socket client connected:", socket.id);

    const cachedRecap = getLatestRecap();
    if (cachedRecap) {
        socket.emit("botRecap", cachedRecap);
        console.log("Sent cached 4H recap to frontend.");
    }

    socket.on("disconnect", () => {  
    console.log("Socket client disconnected:", socket.id);
    });
});



httpServer.listen(port, () => {  console.log(`Server running on http://localhost:${port}`);});