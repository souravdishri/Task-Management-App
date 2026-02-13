// src/models/taskComment.model.js

import mongoose, { Schema } from "mongoose";
const reactionSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User", required: true
        },
        type: {
            type: String,
            trim: true,
            maxlength: 20
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
    },
    { _id: false }
);
/**
 * Task Comment Schema
 * Represents comments added to tasks
 */
const taskCommentSchema = new Schema(
    {
        // =========================
        // RELATIONS
        // =========================
        task: {
            type: Schema.Types.ObjectId,
            ref: "Task",
            required: true,
            index: true,
        },

        author: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        // =========================
        // CONTENT
        // =========================
        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: 2000,
        },

        /**
         * Mentioned users in the comment
         * Useful for notifications later
         */
        mentions: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
            },
        ],

        // Pinning support
        pinned: {
            type: Boolean,
            default: false,
            index: true,
        },

        pinnedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },

        pinnedAt: {
            type: Date,
        },

        // Reactions: simple array of { user, emoji, createdAt }
        reactions: {
            type: [reactionSchema],
            default: []
        },

        // =========================
        // EDIT / DELETE CONTROL
        // =========================
        isEdited: {
            type: Boolean,
            default: false,
        },

        editedAt: {
            type: Date,
        },

        isDeleted: {
            type: Boolean,
            default: false,
            index: true,
        },

        deletedAt: {
            type: Date,
        },
        isArchived: {
            type: Boolean,
            default: false,
            index: true
        },
        archivedAt: {
            type: Date
        },

        // ========================= // AUDIT // ========================= 
        updatedBy: {
            type: Schema.Types.ObjectId,
            ref: "User"
        }, // who last edited }
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

// =========================
// INDEXES
// =========================

// Faster comment loading per task
taskCommentSchema.index({ task: 1, createdAt: -1 });

// =========================
// MIDDLEWARE
// =========================
taskCommentSchema.pre("save", function () {
    if (this.isModified("isEdited") && this.isEdited) {
        this.editedAt = new Date();
    }

    if (this.isModified("isDeleted") && this.isDeleted) {
        this.deletedAt = new Date();
    }

    if (this.isModified("isArchived") && this.isArchived) {
        this.archivedAt = new Date();
    }
    // next();
});

// =========================
// MODEL EXPORT
// =========================
export const TaskComment = mongoose.model(
    "TaskComment",
    taskCommentSchema
);

