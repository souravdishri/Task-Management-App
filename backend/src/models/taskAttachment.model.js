// src/models/taskAttachment.model.js

import mongoose, { Schema } from "mongoose";

const fileSchema = new Schema(
    {
        url: {
            type: String,
            trim: true,
            match: /^https?:\/\/.+/
        },
        public_id: {
            type: String,
            trim: true
        },
        mimeType: {
            type: String,
            trim: true
        },
        size: {
            // bytes 
            type: Number
        },
        originalName: {
            type: String,
            trim: true,
            maxlength: 255
        },
    },
    { _id: false }
);

const taskAttachmentSchema = new Schema(
    {
        // Relations
        task: {
            type: Schema.Types.ObjectId,
            ref: "Task",
            required: true,
            index: true
        },

        workspace: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
            index: true
        },

        uploadedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        // Type of attachment: file upload vs link
        type: {
            type: String,
            enum: ["file", "link"],
            required: true
        },

        // For file attachments (Cloudinary, S3, etc.)
        file: {
            type: fileSchema,
        },

        // For link-based attachments (Google Docs, Figma, etc.)
        link: {
            type: String,
            trim: true,
            default: null,
            match: /^https?:\/\/.+/
        },

        // Lifecycle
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

        // AUDIT
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: "User"
        },
    },
    {
        timestamps: true
    }
);

/* =======================
INDEXES (Performance)
======================= */

taskAttachmentSchema.index({ task: 1, isDeleted: 1 });

taskAttachmentSchema.index({ workspace: 1, isDeleted: 1 });

taskAttachmentSchema.index({ uploadedBy: 1, isDeleted: 1 });

// Middleware

taskAttachmentSchema.pre("save", function () {
    if (this.isModified("isArchived") && this.isArchived) {
        this.archivedAt = new Date();
    } if (this.isModified("isDeleted") && this.isDeleted) {
        this.deletedAt = new Date();
    }
    // next();
});

export const TaskAttachment = mongoose.model(
    "TaskAttachment",
    taskAttachmentSchema
);

