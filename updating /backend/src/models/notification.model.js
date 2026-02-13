// src/models/notification.model.js

import mongoose, { Schema } from "mongoose";

const notificationSchema = new Schema(
    {
        recipient: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        actor: {
            type: Schema.Types.ObjectId,
            ref: "User"
        },

        workspace: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
            index: true
        },

        type: {
            type: String,
            enum: [
                "TASK_ASSIGNED",
                "TASK_UNASSIGNED",
                "TASK_UPDATED",
                "TASK_COMPLETED",
                "COMMENT_ADDED",
                "MENTION",
                "ATTACHMENT_ADDED",
                "WORKSPACE_INVITE",
                "SYSTEM"
            ],
            required: true,
            index: true
        },

        // Generic reference system (future-proof)
        entity: {
            type: {
                type: String,
                enum: ["Task", "Comment", "Workspace", "Attachment"],
                required: true
            },
            id: {
                type: Schema.Types.ObjectId,
                required: true
            }
        },

        message: {
            type: String,
            trim: true
        },

        metadata: {
            type: Schema.Types.Mixed
            // Example:
            // { taskTitle, commentPreview, attachmentName }
        },

        isRead: {
            type: Boolean,
            default: false,
            index: true
        },

        readAt: {
            type: Date
        },

        isArchived: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

/* =======================
INDEXES (Performance)
======================= */

// Fetch unread notifications fast
notificationSchema.index({ recipient: 1, isRead: 1 });

// Workspace isolation (handled by field-level `index: true` on `workspace`) — avoid duplicate single-field index
// (removed explicit single-field schema index to prevent Mongoose duplicate-index warnings)

// Cleanup / archival queries
notificationSchema.index({ isArchived: 1 });

export const Notification = mongoose.model(
    "Notification",
    notificationSchema
);

