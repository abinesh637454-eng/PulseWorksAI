import jwt from "jsonwebtoken";

const socketAuth = (socket, next) => {
    const token = socket.handshake.auth.token;
    if(!token) {
        //socket.emit("error", "Authentication required.");
        return next(new Error("Authentication required."));
}
socket.data.user = jwt.verify(token,'some-random-long-string');
next();
}

export default socketAuth;