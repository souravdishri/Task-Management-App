// src/models/taskAttachment.model.js

import mongoose, { Schema } from "mongoose";

const taskAttachmentSchema = new Schema(
    {
        task: {
            type: Schema.Types.ObjectId,
            ref: "Task",
            required: true
        },

        workspace: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true
        },

        uploadedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        type: {
            type: String,
            enum: ["file", "link"],
            required: true
        },

        // For file attachments (Cloudinary, S3, etc.)
        file: {
            url: {
                type: String
            },
            public_id: {
                type: String
            },
            mimeType: {
                type: String
            },
            size: {
                type: Number // bytes
            },
            originalName: {
                type: String
            }
        },

        // For link-based attachments (Google Docs, Figma, etc.)
        link: {
            type: String,
            trim: true
        },

        isDeleted: {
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

// Fetch attachments for a task
taskAttachmentSchema.index({ task: 1 });

// Workspace isolation
taskAttachmentSchema.index({ workspace: 1 });

// Cleanup & audit
taskAttachmentSchema.index({ uploadedBy: 1 });

// Fast deletion / archival queries
taskAttachmentSchema.index({ isDeleted: 1 });

export const TaskAttachment = mongoose.model(
    "TaskAttachment",
    taskAttachmentSchema
);

