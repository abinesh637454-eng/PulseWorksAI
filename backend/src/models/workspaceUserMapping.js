import mongoose from 'mongoose';

const workspaceUserMappingSchema = new mongoose.Schema({
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Workspace',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
})

const WorkspaceUserMapping = mongoose.model('WorkspaceUserMapping', workspaceUserMappingSchema, 'workspace_user_mappings');

export default WorkspaceUserMapping;
