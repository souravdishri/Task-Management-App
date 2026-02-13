// src/models/taskActivity.model.js

import mongoose, { Schema } from "mongoose";

/**
 * Task Activity Schema
 * Tracks every important action performed on a task
 */
const taskActivitySchema = new Schema(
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

        actor: {
            type: Schema.Types.ObjectId,
            ref: "User",
            index: true,
        },
        /**
         * actor can be null for system-generated actions
         * e.g. automation, cron jobs, integrations
         */

        // =========================
        // ACTIVITY METADATA
        // =========================
        type: {
            type: String,
            required: true,
            enum: [
                "TASK_CREATED",
                "TASK_UPDATED",
                "TASK_DELETED",
                "TASK_ARCHIVED",
                "TASK_RESTORED",

                "STATUS_CHANGED",
                "PRIORITY_CHANGED",
                "DUE_DATE_CHANGED",

                "ASSIGNEE_ADDED",
                "ASSIGNEE_REMOVED",

                "LABEL_ADDED",
                "LABEL_REMOVED",

                "COMMENT_ADDED",
                "COMMENT_EDITED",
                "COMMENT_DELETED",
            ],
            index: true,
        },

        /**
         * Human-readable summary
         * Example: "Priority changed from Medium to High"
         */
        message: {
            type: String,
            trim: true,
        },

        // =========================
        // CHANGE SNAPSHOT
        // =========================
        /**
         * Stores before/after values
         * Used for audit logs & UI diffs
         */
        changes: {
            before: {
                type: Schema.Types.Mixed,
            },
            after: {
                type: Schema.Types.Mixed,
            },
        },

        // =========================
        // CONTEXT
        // =========================
        /**
         * Optional references
         * e.g. commentId, labelId, assigneeId
         */
        meta: {
            type: Schema.Types.Mixed,
        },

        // =========================
        // SYSTEM FLAGS
        // =========================
        isSystem: {
            type: Boolean,
            default: false,
            index: true,
        },

        // Read-tracking per user. Keeps a small array of users who have read this activity.
        readers: [
            {
                user: { type: Schema.Types.ObjectId, ref: "User" },
                readAt: { type: Date }
            }
        ],
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

// =========================
// INDEXES
// =========================

// Load timeline fast
taskActivitySchema.index({ task: 1, createdAt: -1 });

// Filter activities by type
taskActivitySchema.index({ type: 1, createdAt: -1 });

// =========================
// MODEL EXPORT
// =========================
export const TaskActivity = mongoose.model(
    "TaskActivity",
    taskActivitySchema
);

