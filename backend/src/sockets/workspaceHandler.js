import Map from "../models/workspaceUserMapping.js";

const workspaceHandler =()=>{


joinRoom= async (userId,workspaceId)=>{
    const isValid = await Map.findOne({ userId, workspaceId });
    if(!isValid){
        return new Error("User is not part of the workspace");
    }
    io.in(`user_${userId}`).socketsJoin(`workspace_${workspaceId}`);

}


leaveRoom= async (userId,workspaceId)=>{
    const isValid = await Map.findOne({ userId, workspaceId });
    if(!isValid){
        return new Error("User is mapped to the workspace,remove them to remove them from the room");
    }
    io.in(`user_${userId}`).socketsLeave(`workspace_${workspaceId}`);
}


broadCastEvent = (workspaceId,eventType,metaData)=>{
    io.to(`workspace_${workspaceId}`).emit(eventType,metaData);
}


return {
    joinRoom,
    leaveRoom,
    broadCastEvent
}

}
export default workspaceHandler;