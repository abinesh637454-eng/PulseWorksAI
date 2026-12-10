const socketHandler = (io) => {
    io.on("connection", (socket) => {

        const userId=socket.data.user.userId;
        socket.join(`user_${userId}`);
        console.log("A user connected:", socket.id);

        socket.on("send_message", (data) => {
            console.log("Message received:", data);
            socket.emit("receive_message",{
                response: "Message received successfully",data
            })
        });

        socket.on("disconnect", () => {
            console.log("A user disconnected:", socket.id);
        })
    });
};

export default socketHandler;