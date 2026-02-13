// src/controllers/task.controller.js

import { Task } from "../models/task.model.js";
import { Workspace } from "../models/workspace.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    validateObjectId,
    validateRequired
} from "../utils/validators.js";
import * as taskService from "../services/task.service.js";
import { User } from "../models/user.model.js";

/**
 * Create a new task
 * @route POST /api/v1/tasks
 * @access MEMBER+
 */
const createTask = asyncHandler(async (req, res) => {
    const { title, description, labels = [], assignees = [], priority, dueDate, workspace } = req.body;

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

    task.status = status;
    await task.save();

    return res.status(200).json(new ApiResponse(200, { task }, "Task status updated"));

});

/**
 * Reorder tasks (drag & drop)
 * @route PATCH /api/v1/tasks/reorder
 * @access MEMBER+
 */
const reorderTasks = asyncHandler(async (req, res) => {
    const { orders } = req.body; // [{ taskId, order }]

    if (!Array.isArray(orders) || orders.length === 0) throw new ApiError(400, "orders array required");

    for (const o of orders) {
        if (!o.taskId) continue;
        validateObjectId(o.taskId, "Task ID");
        await Task.findByIdAndUpdate(o.taskId, { order: o.order });
    }

    return res.status(200).json(new ApiResponse(200, {}, "Tasks reordered"));

});

/**
 * Bulk update tasks
 * @route PATCH /api/v1/tasks/bulk-update
 * @access ADMIN / OWNER
 */
const bulkUpdateTasks = asyncHandler(async (req, res) => {
    const { items } = req.body; // [{ taskId, updates }]

    if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, "items array required");

    const results = [];
    for (const it of items) {
        validateObjectId(it.taskId, "Task ID");
        const task = await Task.findById(it.taskId);
        if (!task) continue;
        Object.keys(it.updates || {}).forEach(k => { task[k] = it.updates[k]; });
        await task.save();
        results.push(task);
    }

    return res.status(200).json(new ApiResponse(200, { tasks: results }, "Bulk update completed"));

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
    deleteTaskPermanently,
    assignUsersToTask,
    unassignUserFromTask,
    assignTaskToSelf,
    updateTaskStatus,
    reorderTasks,
    bulkUpdateTasks,
    addLabelsToTask,
    removeLabelFromTask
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

