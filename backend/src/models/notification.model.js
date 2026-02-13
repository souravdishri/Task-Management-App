// src/models/notification.model.js

import mongoose, { Schema } from "mongoose";

const entitySchema = new Schema(
    {
        type: {
            type: String,
            enum: ["Task", "Comment", "Workspace", "Attachment"],
            required: true,
        },
        id: { type: Schema.Types.ObjectId, required: true },
    },
    { _id: false }
);

const notificationSchema = new Schema(
    {
        // Relations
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

        // Type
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
            type: entitySchema,
            required: true
        },

        // Content
        message: {
            type: String,
            trim: true
        },

        // flexible previews
        metadata: {
            type: Schema.Types.Mixed
        },

        // Lifecycle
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
            default: false,
            index: true
        },

        archivedAt: {
            type: Date
        },

        isDeleted: {
            type: Boolean,
            default: false,
            index: true
        },

        deletedAt: {
            type: Date
        },

        // Audit
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: "User"
        },
    },
    {
        timestamps: true,
        versionKey: false   //
    }
);

/* =======================
INDEXES (Performance)
======================= */

// Fetch unread notifications fast
notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ recipient: 1, workspace: 1, isRead: 1 });

// Middleware
notificationSchema.pre("save", function () {
    if (this.isModified("isArchived") && this.isArchived) {
        this.archivedAt = new Date();
    }
    if (this.isModified("isDeleted") && this.isDeleted) {
        this.deletedAt = new Date();
    }
    // next();
});

export const Notification = mongoose.model(
    "Notification",
    notificationSchema
);

