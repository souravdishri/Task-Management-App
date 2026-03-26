// src/controllers/task.controller.js

import { Task } from "../models/task.model.js";
import { Workspace } from "../models/workspace.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    validateObjectId,
    validateRequired,
    validateArray
} from "../utils/validators.js";
import * as taskService from "../services/task.service.js";
import { bulkCreateNotifications } from "../services/notification.service.js";
import { createTaskActivity } from "../services/activity.service.js";
import { User } from "../models/user.model.js";

/**
 * Create a new task
 * @route POST /api/v1/tasks
 * @access MEMBER+
 */
const createTask = asyncHandler(async (req, res) => {
    const {
        title,
        description,
        labels = [],
        assignees = [],
        priority,
        dueDate,
        workspace
    } = req.body;

    validateRequired(title, "Title");

    // default assign to self if no assignees provided
    const finalAssignees = assignees.length ? assignees : [req.user._id];

    const task = await Task.create({
        title,
        description,
        labels,
        assignees: finalAssignees,
        priority,
        dueDate,
        owner: req.user._id,
        workspace
    });

    if (finalAssignees.length > 0) {
        const notificationItems = finalAssignees.map((userId) => ({
            recipient: userId,
            actor: req.user._id,
            workspace: workspace,
            type: "TASK_ASSIGNED",
            entity: { type: "Task", id: task._id },
            message: `${req.user.fullName} created and assigned a new task to you: ${task.title}`,
            metadata: { taskId: task._id, priority: task.priority }
        }));

        // The service will automatically filter out the 'actor' (req.user._id)
        await bulkCreateNotifications(notificationItems);
    }

    // START: ACTIVITY LOGGING
    // ==========================================
    // Record the birth of the task
    createTaskActivity({
        taskId: task._id,
        actor: req.user._id,
        type: "TASK_CREATED",
        message: `Task created by ${req.user.fullName}`,
        changes: {
            after: {
                title: task.title,
                priority: task.priority,
                status: task.status
            }
        },
        isSystem: false
    });
    // ==========================================
    // END: ACTIVITY LOGGING

    return res.status(201).json(new ApiResponse(201, { task }, "Task created successfully"));

});

/**
 * Get all tasks for a workspace (filters, pagination)
 * @route GET /api/v1/tasks
 * @access MEMBER+
 */
const getTasks = asyncHandler(async (req, res) => {
    const { workspaceId, status, priority, isArchived = "false", page = 1, limit = 25 } = req.query;

    const filter = { isArchived: isArchived === "true" };

    if (workspaceId) {
        validateObjectId(workspaceId, "Workspace ID");
        filter.workspace = workspaceId;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    // Basic access: tasks in workspace or owned by user
    // For now return tasks matching filter
    const tasks = await Task.find(filter).sort({ order: 1, createdAt: -1 }).limit(parseInt(limit)).skip((parseInt(page) - 1) * parseInt(limit));

    return res.status(200).json(new ApiResponse(200, { tasks }, "Tasks fetched successfully"));

});

/**
 * Get a single task by ID
 * @route GET /api/v1/tasks/:taskId
 * @access MEMBER+
 */
const getTaskById = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const task = await Task.findById(taskId);

    if (!task || task.isArchived) throw new ApiError(404, "Task not found");

    return res.status(200).json(new ApiResponse(200, { task }, "Task fetched successfully"));

});

/**
 * Update task details
 * @route PATCH /api/v1/tasks/:taskId
 * @access MEMBER (own) / ADMIN / OWNER
 */
const updateTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const task = await Task.findById(taskId);
    if (!task || task.isArchived) throw new ApiError(404, "Task not found");

    const allowedUpdates = [
        "title",
        "description",
        "status",
        "priority",
        "dueDate",
        "labels",
        "assignees",
        "order",
    ];

    const updates = Object.keys(req.body);

    updates.forEach((field) => {
        if (allowedUpdates.includes(field)) {
            task[field] = req.body[field];
        }
    });

    await task.save();

    return res.status(200).json(new ApiResponse(200, { task }, "Task updated successfully"));

});

/**
 * Archive task (soft delete)
 * @route DELETE /api/v1/tasks/:taskId
 * @access MEMBER (own) / ADMIN / OWNER
 */
const archiveTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const archivedTask = await Task.findOneAndUpdate({ _id: taskId }, { isArchived: true }, { new: true });

    if (!archivedTask) throw new ApiError(404, "Task not found");

    return res.status(200).json(new ApiResponse(200, { task: archivedTask }, "Task archived successfully"));

});

/**
 * Unarchive task
 * @route PATCH /api/v1/tasks/:taskId/unarchive
 * @access MEMBER (own) / ADMIN / OWNER
 */
const unarchiveTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const task = await Task.findOneAndUpdate(
        { _id: taskId },
        { $set: { isArchived: false } },
        { new: true }
    );

    if (!task) throw new ApiError(404, "Task not found");

    return res.status(200).json(
        new ApiResponse(200, { task }, "Task unarchived successfully")
    );
});

/**
 * Permanently delete task
 * @route DELETE /api/v1/tasks/:taskId/permanent
 * @access OWNER
 */
const deleteTaskPermanently = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const deleted = await Task.findByIdAndDelete(taskId);
    if (!deleted) throw new ApiError(404, "Task not found");

    return res.status(200).json(new ApiResponse(200, { task: deleted }, "Task deleted permanently"));

});

/**
 * Assign user(s) to task
 * @route POST /api/v1/tasks/:taskId/assignees
 * @access ADMIN / OWNER
 */
const assignUsersToTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { userIds } = req.body; // array

    validateObjectId(taskId, "Task ID");

    if (!Array.isArray(userIds) || userIds.length === 0) throw new ApiError(400, "userIds array required");

    // Optional: validate users exist
    const usersCount = await User.countDocuments({ _id: { $in: userIds } });
    if (usersCount !== userIds.length) throw new ApiError(400, "One or more users invalid");

    const task = await Task.findByIdAndUpdate(taskId, { $addToSet: { assignees: { $each: userIds } } }, { new: true });
    if (!task) throw new ApiError(404, "Task not found");

    // ==========================================
    // START: NOTIFICATION LOGIC
    // ==========================================
    // Prepare an array of notification objects for each user
    const notificationItems = userIds.map((userId) => ({
        recipient: userId,
        actor: req.user._id, // The person who assigned them
        workspace: task.workspace,
        type: "TASK_ASSIGNED",
        entity: { type: "Task", id: task._id },
        message: `${req.user.fullName} assigned you to the task: ${task.title}`,
        metadata: { taskId: task._id, taskTitle: task.title }
    }));

    // Fire and forget (or await if you want to be 100% sure before responding)
    await bulkCreateNotifications(notificationItems);
    // ==========================================
    // END: NOTIFICATION LOGIC
    // ==========================================

    // ACTIVITY LOGGING (New addition)
    // Log it as a single event for the task timeline
    createTaskActivity({
        taskId: task._id,
        actor: req.user._id,
        type: "ASSIGNEE_ADDED",
        message: `Added ${userIds.length} new assignees to the task`,
        changes: {
            after: userIds // Storing the list of IDs added
        },
        meta: {
            // You could store the first added user's ID for easy reference
            assignee: userIds[0]
        }
    });

    return res.status(200).json(new ApiResponse(200, { task }, "Users assigned to task"));

});

/**
 * Unassign user from task
 * @route DELETE /api/v1/tasks/:taskId/assignees/:userId
 * @access ADMIN / OWNER
 */
const unassignUserFromTask = asyncHandler(async (req, res) => {
    const { taskId, userId } = req.params;

    validateObjectId(taskId, "Task ID");
    validateObjectId(userId, "User ID");

    const task = await Task.findByIdAndUpdate(taskId, { $pull: { assignees: userId } }, { new: true });
    if (!task) throw new ApiError(404, "Task not found");

    return res.status(200).json(new ApiResponse(200, { task }, "User unassigned from task"));

});

/**
 * Assign task to self
 * @route POST /api/v1/tasks/:taskId/assign-self
 * @access MEMBER+
 */
const assignTaskToSelf = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const task = await Task.findByIdAndUpdate(taskId, { $addToSet: { assignees: req.user._id } }, { new: true });
    if (!task) throw new ApiError(404, "Task not found");

    return res.status(200).json(new ApiResponse(200, { task }, "Assigned to self"));

});

/**
 * Update task status (kanban / workflow)
 * @route PATCH /api/v1/tasks/:taskId/status
 * @access MEMBER+
 */
const updateTaskStatus = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { status } = req.body;

    validateObjectId(taskId, "Task ID");
    validateRequired(status, "Status");

    const task = await Task.findById(taskId);
    if (!task) throw new ApiError(404, "Task not found");

    // Capture old status if you want to show "from X to Y" in notifications later
    const oldStatus = task.status;

    task.status = status;
    await task.save(); // Triggers your pre-save hooks (like completedAt)

    // ==========================================
    // START: NOTIFICATION LOGIC
    // ==========================================
    //Note: new Set() is the constructor used to create a Set object. 
    // (can be used in two primary ways:) 
    // 1. To create an empty Set: const mySet = new Set();
    // 2. To create a Set from an iterable (like an array): const mySet = new Set([1, 2, 3]);

    // 1. Collect all unique users involved (Owner + All Assignees)
    const involvedUsers = new Set([
        task.owner.toString(),
        ...task.assignees.map(id => id.toString())
    ]);

    // 2. Prepare bulk items (Service will auto-filter the 'actor' internally)
    const notificationItems = Array.from(involvedUsers).map(userId => ({
        recipient: userId,
        actor: req.user._id,
        workspace: task.workspace,
        type: "TASK_UPDATED",
        entity: { type: "Task", id: task._id },
        message: `${req.user.fullName} updated the status of "${task.title}" to ${status.toUpperCase().replace('_', ' ')}`,
        metadata: {
            taskId: task._id,
            newStatus: status,
            oldStatus: oldStatus
        }
    }));

    // Fire the bulk update
    await bulkCreateNotifications(notificationItems);
    // ==========================================
    // END: NOTIFICATION LOGIC
    // ==========================================


    // ==========================================
    // START: ACTIVITY LOGGING
    // ==========================================
    // We don't 'await' this so the user gets the response faster (Fire & Forget)
// Only log if the status actually changed
if (oldStatus !== status) {
    createTaskActivity({
        taskId: task._id,
        actor: req.user._id,
        type: "STATUS_CHANGED",
        message: `Changed status from ${oldStatus} to ${status}`,
        changes: { before: oldStatus, after: status }
    });
}
    // ==========================================
    // END: ACTIVITY LOGGING
    // ==========================================

    return res.status(200).json(new ApiResponse(200, { task }, "Task status updated"));

});

/**
 * Reorder tasks (drag & drop)
 * @route PATCH /api/v1/tasks/reorder
 * @access MEMBER+
 * Note:
 */
// const reorderTasks = asyncHandler(async (req, res) => {
//     console.log(req.user)
//     const { orders } = req.body; // [{ taskId, order }]
//     console.log(orders);

//     if (!Array.isArray(orders) || orders.length === 0) {
//         throw new ApiError(400, "orders array required");
//     }

//     for (const o of orders) {
//         if (!o.taskId) continue;
//         validateObjectId(o.taskId, "Task ID");
//         await Task.findByIdAndUpdate(o.taskId, { order: o.order });
//     }

//     return res.status(200).json(new ApiResponse(200, {}, "Tasks reordered"));

// });

/**
 * Reorder tasks within a workspace (drag & drop)
 * @route PATCH /api/v1/tasks/reorder/:workspaceId
 * @access MEMBER+ (must belong to the workspace)
 * @body { orders: [ { taskId: string, order: number }]}
 * Note: In RESTful API design, PATCH requests usually target a specific resource identified in the URL (the params).
 */
const reorderTasks = asyncHandler(async (req, res) => {
    // 1. Get workspaceId from URL, orders from Body
    const { workspaceId } = req.params;
    const { orders } = req.body;

    // 2. Validate inputs
    validateObjectId(workspaceId, "Workspace ID");
    validateArray(orders, "Orders");

    const updatedTasks = [];

    // 3. Use for...of (NOT forEach) to ensure 'await' works correctly
    for (const o of orders) {
        validateObjectId(o.taskId, "Task ID");

        const updated = await Task.findOneAndUpdate(
            { _id: o.taskId, workspace: workspaceId },
            { $set: { order: o.order } },
            { new: true, runValidators: true, context: 'query' }
        );

        if (updated) {
            updatedTasks.push(updated);
        }
    }

    return res.status(200).json(
        new ApiResponse(200, updatedTasks, "Tasks reordered successfully")
    );
});

/**
 * Bulk update tasks
 * @route PATCH /api/v1/tasks/bulk-update
 * @access ADMIN / OWNER
 */
// const bulkUpdateTasks = asyncHandler(async (req, res) => {
//     const { items } = req.body; // [{ taskId, updates }]

//     if (!Array.isArray(items) || items.length === 0) {
//         throw new ApiError(400, "items array required");
//     }

//     const results = [];
//     for (const it of items) {
//         validateObjectId(it.taskId, "Task ID");
//         const task = await Task.findById(it.taskId);
//         if (!task) continue;
//         Object.keys(it.updates || {}).forEach(k => { task[k] = it.updates[k]; });
//         await task.save();
//         results.push(task);
//     }

//     return res.status(200).json(
//         new ApiResponse(200, { tasks: results }, "Bulk update completed")
//     );

// });

/**
 * Bulk update tasks with role-based ownership checks
 * @route PATCH /api/v1/tasks/bulk-update/:workspaceId
 * @access ADMIN / OWNER (can update any task), MEMBER (can only update own tasks)
 * @body { items: [ { taskId: string, updates: { field: value } } ] }
 * Note: 
 * OWNER/ADMIN can update anything.
 * MEMBER can only update tasks they own.
 */
const bulkUpdateTasks = asyncHandler(async (req, res) => {
    const { items } = req.body; // Expects: [{ taskId: "...", updates: {...} }]
    const { workspaceId } = req.params;
    const userPermissions = req.userWorkspacePermissions; // Set by authorize middleware

    // 1. Core Validations
    validateObjectId(workspaceId, "Workspace ID");
    validateArray(items, "Items");

    const canEditAll = userPermissions.includes("TASK_EDIT");
    const canEditOwn = userPermissions.includes("TASK_EDIT_OWN");

    const updatedTasks = [];
    const skippedTasks = [];

    // 2. Fields that NO ONE is allowed to change via bulk update
    const restrictedFields = ["_id", "workspace", "owner", "createdBy", "createdAt"];

    // 3. Process each task update
    for (const item of items) {
        const { taskId, updates } = item;

        try {
            validateObjectId(taskId, "Task ID");

            // Find task and ensure it belongs to the active workspace
            const task = await Task.findOne({ _id: taskId, workspace: workspaceId });

            if (!task) {
                skippedTasks.push({ taskId, reason: "Task not found in this workspace" });
                continue;
            }

            // 4. Fine-grained Ownership Check
            const isTaskOwner = task.owner.toString() === req.user._id.toString();
            const isAuthorized = canEditAll || (canEditOwn && isTaskOwner);

            if (!isAuthorized) {
                skippedTasks.push({ taskId, reason: "Permission denied (You do not own this task)" });
                continue;
            }

            // 5. Apply updates while filtering restricted fields
            if (updates && typeof updates === "object") {
                Object.keys(updates).forEach((key) => {
                    if (!restrictedFields.includes(key)) {
                        task[key] = updates[key];
                    }
                });
            }

            // 6. Audit Trail & Save
            task.updatedBy = req.user._id;
            await task.save(); // Triggers Mongoose pre-save hooks (like completedAt)
            updatedTasks.push(task);

        } catch (error) {
            skippedTasks.push({ taskId, reason: error.message || "Validation failed" });
        }
    }

    // 7. Final Response
    const message = skippedTasks.length > 0
        ? "Bulk update completed with some omissions"
        : "All tasks updated successfully";

    return res.status(200).json(
        new ApiResponse(
            200,
            { updatedCount: updatedTasks.length, updatedTasks, skippedTasks },
            message
        )
    );
});


/**
 * Add labels to task
 * @route POST /api/v1/tasks/:taskId/labels
 * @access MEMBER+
 */
const addLabelsToTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { labels } = req.body; // array of labelIds

    validateObjectId(taskId, "Task ID");

    if (!Array.isArray(labels) || labels.length === 0) {
        throw new ApiError(400, "Labels array is required");
    }

    let task;
    for (const labelId of labels) {
        task = await taskService.attachLabelToTask({ taskId, labelId });
    }

    return res.status(200).json(new ApiResponse(200, { task }, "Labels attached"));

});

/**
 * Remove label from task
 * @route DELETE /api/v1/tasks/:taskId/labels/:labelId
 * @access MEMBER+
 */
const removeLabelFromTask = asyncHandler(async (req, res) => {
    const { taskId, labelId } = req.params;

    validateObjectId(taskId, "Task ID");
    validateObjectId(labelId, "Label ID");

    const task = await taskService.removeLabelFromTask({ taskId, labelId });

    return res.status(200).json(new ApiResponse(200, { task }, "Label removed from task"));

});

export {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    archiveTask,
    unarchiveTask,
    deleteTaskPermanently,
    assignUsersToTask,
    unassignUserFromTask,
    assignTaskToSelf,
    updateTaskStatus,
    reorderTasks,
    bulkUpdateTasks,
    addLabelsToTask,
    removeLabelFromTask,
    // testBody
};














// import mongoose from "mongoose";
// import { Task } from "../models/task.model.js";
// import { User } from "../models/user.model.js";
// import { ApiError } from "../utils/ApiError.js";
// import { ApiResponse } from "../utils/ApiResponse.js";
// import { asyncHandler } from "../utils/asyncHandler.js";
// import {
//     validateObjectId,
//     validateRequired
// } from "../utils/validator.js";


// const validateAndVerifyAssignees = async (assignees = []) => {
//     assignees.forEach(id =>
//         validateObjectId(id, "Assignee ID")
//     );

//     const usersCount = await User.countDocuments({
//         _id: { $in: assignees }
//     });

//     if (usersCount !== assignees.length) {
//         throw new ApiError(400, "One or more assignees are invalid");
//     }
// };

// const assignUserToTask = asyncHandler(async (req, res) => {
//     const { taskId, userId } = req.params;

//     validateObjectId(taskId, "Task ID");
//     validateObjectId(userId, "User ID");

//     await validateAndVerifyAssignees([userId]);

//     const task = await Task.findOneAndUpdate(
//         { _id: taskId, owner: req.user._id, isArchived: false },
//         { $addToSet: { assignees: userId } },
//         { new: true }
//     );

//     if (!task) {
//         throw new ApiError(404, "Task not found");
//     }

//     return res.status(200).json(
//         new ApiResponse(200, { task }, "User assigned successfully")
//     );
// });

// const unassignUserFromTask = asyncHandler(async (req, res) => {
//     const { taskId, userId } = req.params;

//     validateObjectId(taskId, "Task ID");
//     validateObjectId(userId, "User ID");

//     const task = await Task.findOneAndUpdate(
//         { _id: taskId, owner: req.user._id, isArchived: false },
//         { $pull: { assignees: userId } },
//         { new: true }
//     );

//     if (!task) {
//         throw new ApiError(404, "Task not found");
//     }

//     return res.status(200).json(
//         new ApiResponse(200, { task }, "User unassigned successfully")
//     );
// });

// const assignToSelf = asyncHandler(async (req, res) => {
//     const { taskId } = req.params;

//     validateObjectId(taskId, "Task ID");

//     const task = await Task.findOneAndUpdate(
//         { _id: taskId, owner: req.user._id, isArchived: false },
//         { $addToSet: { assignees: req.user._id } },
//         { new: true }
//     );

//     if (!task) {
//         throw new ApiError(404, "Task not found");
//     }

//     return res.status(200).json(
//         new ApiResponse(200, { task }, "Assigned to self")
//     );
// });


// /**
//  * Create a new task
//  * @route POST /api/v1/tasks
//  * @access Private
//  * @param {string} title - Task title
//  * @param {string} description - Task description
//  * @param {Array<string>} labels - Task labels
//  * @param {Array<string>} assignees - Task assignees
//  * @param {string} priority - Task priority
//  * @param {Date} dueDate - Task due date
//  */
// const createTask = asyncHandler(async (req, res) => {
//     let { title, description, labels, assignees, priority, dueDate } = req.body;

//     validateRequired(title, "Title");

//     // assign to self by default if no assignees provided
//     if (!assignees || assignees.length === 0) {
//         assignees = [req.user._id];
//     }

//     // Validate provided assignees
//     await validateAndVerifyAssignees(assignees);

//     const task = await Task.create({
//         title,
//         description,
//         labels,
//         assignees,
//         priority,
//         dueDate,
//         owner: req.user._id,
//     });

//     return res.status(201)
//         .json(
//             new ApiResponse(201, { task }, "Task created successfully")
//         );
// });

// /**
//  * Get all tasks for logged-in user
//  * @route GET /api/v1/tasks
//  * @access Private
//  * @query status, priority, isArchived
//  */
// const getTasks = asyncHandler(async (req, res) => {
//     const { status, priority, isArchived = "false" } = req.query;

//     const filter = {
//         owner: req.user._id,
//         isArchived: isArchived === "true",
//     };

//     if (status) filter.status = status;
//     if (priority) filter.priority = priority;

//     const tasks = await Task.find(filter)
//         .sort({ order: 1, createdAt: -1 })
//         .lean();                // 

//     return res.status(200).json(
//         new ApiResponse(200, { tasks }, "Tasks fetched successfully")
//     );
// });

// /**
//  * Get a single task by ID
//  * @route GET /api/v1/tasks/:taskId
//  * @access Private
//  * @param {string} taskId - Task ID
//  */
// const getTaskById = asyncHandler(async (req, res) => {
//     const { taskId } = req.params;

//     validateObjectId(taskId, "Task ID");

//     const task = await Task.findOne({
//         _id: taskId,
//         owner: req.user._id,
//         isArchived: false,
//     });

//     if (!task) {
//         throw new ApiError(404, "Task not found or archived");
//     }

//     return res.status(200).json(
//         new ApiResponse(200, { task }, "Task fetched successfully")
//     );
// });

// /**
//  * Update a task
//  * @route PATCH /api/v1/tasks/:taskId
//  * @access Private
//  * @param {string} taskId - Task ID
//  */
// const updateTask = asyncHandler(async (req, res) => {
//     const { taskId } = req.params;

//     validateObjectId(taskId, "Task ID");

//     const task = await Task.findOne({
//         _id: taskId,
//         owner: req.user._id,
//         isArchived: false,
//     });

//     if (!task) {
//         throw new ApiError(404, "Task not found or archived");
//     }

//     const allowedUpdates = [
//         "title",
//         "description",
//         "status",
//         "priority",
//         "dueDate",
//         "labels",
//         "assignees",
//         "order",
//     ];

//     const updates = Object.keys(req.body);

//     if (req.body.assignees) {
//         await validateAndVerifyAssignees(req.body.assignees);
//     }

//     updates.forEach((field) => {
//         if (allowedUpdates.includes(field)) {
//             task[field] = req.body[field];
//         }
//     });

//     const updatedTask = await task.save();

//     return res.status(200).json(
//         new ApiResponse(200, { task: updatedTask }, "Task updated successfully")
//     );
// });

// /**
//  * Archive a task (soft delete)
//  * @route DELETE /api/v1/tasks/:taskId
//  * @access Private
//  */
// const archiveTask = asyncHandler(async (req, res) => {
//     const { taskId } = req.params;

//     validateObjectId(taskId, "Task ID");

//     const archivedTask = await Task.findOneAndUpdate(
//         { _id: taskId, owner: req.user._id },
//         { isArchived: true },
//         { new: true }
//     );

//     if (!archivedTask) {
//         throw new ApiError(404, "Task not found");
//     }

//     return res.status(200).json(
//         new ApiResponse(200, { task: archivedTask }, "Task archived successfully")
//     );
// });

// /**
//  * Permanently delete a task
//  * @route DELETE /api/v1/tasks/:taskId/permanent
//  * @access Private
//  * @warning This action is irreversible
//  */
// const deleteTaskPermanently = asyncHandler(async (req, res) => {
//     const { taskId } = req.params;

//     validateObjectId(taskId, "Task ID");

//     const deletedTask = await Task.findOneAndDelete({
//         _id: taskId,
//         owner: req.user._id,
//     });

//     if (!deletedTask) {
//         throw new ApiError(404, "Task not found");
//     }

//     return res.status(200).json(
//         new ApiResponse(200, { task: deletedTask }, "Task deleted permanently")
//     );
// });

// export {
//     createTask,
//     getTasks,
//     getTaskById,
//     updateTask,
//     archiveTask,
//     deleteTaskPermanently,
//     assignUserToTask,
//     unassignUserFromTask,
//     assignToSelf
// };

