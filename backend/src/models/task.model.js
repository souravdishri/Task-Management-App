// src/models/task.model.js

import mongoose, { Schema } from "mongoose";

/**
 * Task Schema
 * Core unit of work in the system
 */
const taskSchema = new Schema(
    {
        // =========================
        // BASIC INFO
        // =========================
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200,
        },

        description: {
            type: String,
            trim: true,
            maxlength: 5000,
        },

        // =========================
        // OWNERSHIP & ASSIGNMENT
        // =========================
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        assignees: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
                index: true,
            },
        ],

        // =========================
        // WORKFLOW
        // =========================
        status: {
            type: String,
            enum: ["todo", "in_progress", "blocked", "done"],
            default: "todo",
            index: true,
        },

        priority: {
            type: String,
            enum: ["low", "medium", "high", "urgent"],
            default: "medium",
            index: true,
        },

        // =========================
        // LABELS (REFERENCE BASED)
        // =========================
        labels: [
            {
                type: Schema.Types.ObjectId,
                ref: "Label",
                index: true,
            },
        ],

        // =========================
        // VISIBILITY & ACCESS
        // =========================
        // private → Task is visible only to the owner (creator).
        // shared → Task is visible to specific assignees or collaborators.
        // workspace → Task is visible to all members of the workspace.
        visibility: {
            type: String,
            enum: ["private", "shared", "workspace"],
            default: "private",
            index: true,
        },

        workspace: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
        },

        // =========================
        // SCHEDULING
        // =========================
        dueDate: {
            type: Date,
            index: true,
        },

        completedAt: {
            type: Date,
        },

        // =========================
        // ORDERING (KANBAN / DND)
        // =========================
        order: {
            type: Number,
            default: 0,
            index: true,
        },

        // =========================
        // LIFECYCLE
        // =========================
        isArchived: {
            type: Boolean,
            default: false,
            index: true,
        },

        archivedAt: {
            type: Date,
        },

        isDeleted: { 
            type: Boolean, 
            default: false, 
            index: true 
        },
        // ========================= 
        // AUDIT // 
        // ========================= 
        createdBy: { 
            type: Schema.Types.ObjectId, 
            ref: "User" 
        }, 
        updatedBy: { 
            type: Schema.Types.ObjectId, 
            ref: "User" 
        },
        // =========================
        // FUTURE EXTENSIONS
        // =========================
        commentsCount: {
            type: Number,
            default: 0,
        },
        activityCount: {
            type: Number,
            default: 0,
        },
        attachmentsCount: { 
            type: Number, 
            default: 0 
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

// =========================
// INDEXES (PERFORMANCE)
// =========================
taskSchema.index({ owner: 1, isArchived: 1 });  // Fast lookup of active tasks per user
taskSchema.index({ status: 1, priority: 1 });   // Filter by status & priority
taskSchema.index({ owner: 1, status: 1, order: 1 });    // Compound index for Kanban views
// Avoid duplicate single-field indexes: fields already declare `index: true` above.
// Keep compound indexes for common queries.
// taskSchema.index({ dueDate: 1 });                       // Due date queries (declared on field)
// taskSchema.index({ workspace: 1 });             // Workspace scoped tasks (declared on field)
// taskSchema.index({ assignees: 1 });            // Tasks assigned to a user (declared on field)
taskSchema.index({ workspace: 1, status: 1 }); // Workspace + status filtering
taskSchema.index({ workspace: 1, isArchived: 1 }); // Fast lookup of active tasks per workspace
taskSchema.index({ workspace: 1, isDeleted: 1 }); // Fast lookup of active tasks per workspace

// =========================
// MIDDLEWARE
// =========================
taskSchema.pre("save", function () {
    if (this.isModified("status") && this.status === "done") {
        this.completedAt = new Date();
    }
    // next();
});


// =========================
// MODEL EXPORT
// =========================
export const Task = mongoose.model("Task", taskSchema);




// import mongoose, { Schema } from "mongoose";

// const taskSchema = new Schema(
//     {
//         title: {
//             type: String,
//             required: true,
//             trim: true,
//             maxlength: 120,
//         },

//         description: {
//             type: String,
//             trim: true,
//             maxlength: 1000,
//         },

//         status: {       // Kanban status
//             type: String,
//             enum: ["todo", "in-progress", "done"],
//             default: "todo",
//             index: true,        // To optimize queries filtering by status (Faster queries, Better scalability)
//         },

//         priority: {     // Task priority
//             type: String,
//             enum: ["low", "medium", "high", "urgent"],
//             default: "medium",
//             index: true,
//         },

//         dueDate: {
//             type: Date,
//         },

//         order: {
//             type: Number,
//             default: 0,
//             index: true,
//         },

//         labels: [
//             {
//                 type: String,
//                 trim: true,
//                 lowercase: true,
//                 index: true,
//                 maxlength: 30,
//             },
//         ],

//         owner: {        // Reference to User model
//             type: Schema.Types.ObjectId,
//             ref: "User",
//             required: true,
//             index: true,
//         },

//         // holds/returns multiple user IDs
//         assignees: [    // Support multiple assignees
//             {
//                 type: Schema.Types.ObjectId,
//                 ref: "User",
//                 index: true,
//             },
//         ],

//         isArchived: {   // Soft delete implementation
//             type: Boolean,
//             default: false,
//             index: true,
//         },
//     },
//     {
//         timestamps: true,
//     }
// );

// /**
//  * Compound index
//  * - Optimizes Kanban queries
//  * - owner + status + order is the most common access pattern
//  */
// taskSchema.index({ owner: 1, status: 1, order: 1 });

// export const Task = mongoose.model("Task", taskSchema);

