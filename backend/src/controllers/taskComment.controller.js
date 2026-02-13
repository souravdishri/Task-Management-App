// src/controllers/taskComment.controller.js

import { Task } from "../models/task.model.js";
import { TaskComment } from "../models/taskComment.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    validateObjectId,
    validateRequired
} from "../utils/validators.js";
import { createNotification, bulkCreateNotifications } from "../services/notification.service.js";
import { createTaskActivity } from "../services/activity.service.js";

/**
 * Add a comment to a task
 * @route POST /api/v1/tasks/:taskId/comments
 * @access MEMBER+
 */

const addComment = asyncHandler(async (req, res) => {

    const { taskId } = req.params;
    const { content, mentions = [] } = req.body;

    validateObjectId(taskId, "Task ID");
    validateRequired(content, "Content");

    const task = await Task.findById(taskId);
    if (!task || task.isArchived) throw new ApiError(404, "Task not found");

    const comment = await TaskComment.create({
        task: taskId,
        author: req.user._id,
        content,
        mentions
    });

    // increment comments count
    task.commentsCount = (task.commentsCount || 0) + 1;
    await task.save();

     // ==========================================
    // START: NOTIFICATION LOGIC
    // ==========================================
    // 1. Identify everyone who should know about this comment
    // We use a Set to ensure no one gets two notifications if they are an assignee AND mentioned.
    const recipientSet = new Set([
        task.owner.toString(),
        ...task.assignees.map(id => id.toString()),
        ...mentions.map(id => id.toString())
    ]);

    // 2. Prepare the bulk notifications
    const notificationItems = Array.from(recipientSet).map((userId) => {
        // If the user is in the 'mentions' array, it's a MENTION type
        const isMention = mentions.includes(userId);
        
        return {
            recipient: userId,
            actor: req.user._id,
            workspace: task.workspace,
            type: isMention ? "MENTION" : "COMMENT_ADDED",
            entity: { type: "Comment", id: comment._id },
            message: isMention 
                ? `${req.user.fullName} mentioned you in a comment: "${content.substring(0, 50)}..."`
                : `${req.user.fullName} commented on "${task.title}"`,
            metadata: { 
                taskId: task._id, 
                commentId: comment._id,
                preview: content.substring(0, 100) // Show a small snippet of the text
            }
        };
    });

    // Fire the bulk update
    await bulkCreateNotifications(notificationItems);
    // ==========================================
    // END: NOTIFICATION LOGIC
    // ==========================================


      // START: ACTIVITY LOGGING
    // ==========================================
    // Record that a comment was added to the task timeline
    createTaskActivity({
        taskId: task._id,
        actor: req.user._id,
        type: "COMMENT_ADDED",
        message: `${req.user.fullName} added a comment: "${content.substring(0, 40)}..."`,
        // Store the comment ID in meta so the UI can link directly to it
        meta: { 
            comment: comment._id 
        },
        changes: {
            after: content.substring(0, 100) // Store a snippet of the text
        }
    });
    // ==========================================
    // END: ACTIVITY LOGGING

    return res.status(201).json(new ApiResponse(201, { comment }, "Comment added"));

});

/**
 * Get all comments for a task
 * @route GET /api/v1/tasks/:taskId/comments
 * @access MEMBER+
 */
const getTaskComments = asyncHandler(async (req, res) => {

    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const comments = await TaskComment.find({ task: taskId, isDeleted: false }).sort({ createdAt: -1 });

    return res.status(200).json(new ApiResponse(200, { comments }, "Comments fetched"));

});

/**
 * Get a single comment by ID
 * @route GET /api/v1/comments/:commentId
 * @access MEMBER+
 */
const getCommentById = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    validateObjectId(commentId, "Comment ID");

    const comment = await TaskComment.findById(commentId);
    if (!comment || comment.isDeleted) throw new ApiError(404, "Comment not found");

    return res.status(200).json(new ApiResponse(200, { comment }, "Comment fetched"));

});

/**
 * Update a comment
 * @route PATCH /api/v1/comments/:commentId
 * @access COMMENT_OWNER | ADMIN
 */
const updateComment = asyncHandler(async (req, res) => {

    const { commentId } = req.params;
    const { content } = req.body;

    validateObjectId(commentId, "Comment ID");
    validateRequired(content, "Content");

    const comment = await TaskComment.findById(commentId);
    if (!comment || comment.isDeleted) throw new ApiError(404, "Comment not found");

    if (comment.author.toString() !== req.user._id.toString()) throw new ApiError(403, "Only author can edit comment");

    comment.content = content;
    comment.isEdited = true;
    await comment.save();

    return res.status(200).json(new ApiResponse(200, { comment }, "Comment updated"));

});

/**
 * Delete a comment
 * @route DELETE /api/v1/comments/:commentId
 * @access COMMENT_OWNER | ADMIN
 */
const deleteComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;

    validateObjectId(commentId, "Comment ID");

    const comment = await TaskComment.findById(commentId);
    if (!comment || comment.isDeleted) throw new ApiError(404, "Comment not found");

    if (comment.author.toString() !== req.user._id.toString()) throw new ApiError(403, "Only author can delete comment");

    comment.isDeleted = true;
    await comment.save();

    // decrement task comment count
    try {
        const task = await Task.findById(comment.task);
        if (task) {
            task.commentsCount = Math.max(0, (task.commentsCount || 1) - 1);
            await task.save();
        }
    } catch (e) {
        // ignore
    }

    return res.status(200).json(new ApiResponse(200, {}, "Comment deleted"));

});

/**
 * Pin a comment on a task
 * @route PATCH /api/v1/comments/:commentId/pin
 * @access ADMIN / OWNER
 */
const pinComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    validateObjectId(commentId, "Comment ID");

    const comment = await TaskComment.findById(commentId);

    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    comment.pinned = true;
    comment.pinnedBy = req.user._id;
    comment.pinnedAt = new Date();

    await comment.save();

    return res.status(200).json(
        new ApiResponse(200, { comment }, "Comment pinned successfully")
    );

});

/**
 * Unpin a comment
 * @route PATCH /api/v1/comments/:commentId/unpin
 * @access ADMIN / OWNER
 */
const unpinComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    validateObjectId(commentId, "Comment ID");

    const comment = await TaskComment.findById(commentId);

    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    comment.pinned = false;
    comment.pinnedBy = undefined;
    comment.pinnedAt = undefined;

    await comment.save();

    return res.status(200).json(
        new ApiResponse(200, { comment }, "Comment unpinned successfully")
    );

});

/**
 * Add reaction to a comment (👍 ❤️ 👀 etc.)
 * @route POST /api/v1/comments/:commentId/reactions
 * @access MEMBER+
 */
// const addReactionToComment = asyncHandler(async (req, res) => {
//     const { commentId } = req.params;
//     const { type } = req.body;

//     validateObjectId(commentId, "Comment ID");
//     validateRequired(type, "Reaction type");

//     const comment = await TaskComment.findById(commentId);

//     if (!comment) {
//         throw new ApiError(404, "Comment not found");
//     }

//     const already = comment.reactions.find(r => r.user?.toString() === req.user._id.toString() && r.type === type);

//     if (already) {
//         throw new ApiError(409, "Reaction already added");
//     }

//     comment.reactions.push({ user: req.user._id, type });

//     await comment.save();

//     return res.status(200).json(
//         new ApiResponse(200, { comment }, "Reaction added")
//     );

// });

/**
 * Remove reaction from a comment
 * @route DELETE /api/v1/comments/:commentId/reactions
 * @access MEMBER+
 */
// const removeReactionFromComment = asyncHandler(async (req, res) => {
//     const { commentId } = req.params;
//     const { type } = req.body;

//     validateObjectId(commentId, "Comment ID");
//     validateRequired(type, "Reaction type");

//     const comment = await TaskComment.findById(commentId);

//     if (!comment) {
//         throw new ApiError(404, "Comment not found");
//     }

//     const beforeCount = comment.reactions.length;

//     comment.reactions = comment.reactions.filter(r => !(r.user?.toString() === req.user._id.toString() && r.type === type));

//     if (comment.reactions.length === beforeCount) {
//         throw new ApiError(404, "Reaction not found");
//     }

//     await comment.save();

//     return res.status(200).json(
//         new ApiResponse(200, { comment }, "Reaction removed")
//     );

// });


const toggleCommentReaction = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    const { type } = req.body; // e.g., "👍"

    validateObjectId(commentId, "Comment ID");
    validateRequired(type, "Reaction type");

    // 1. Try to REMOVE the specific reaction (User + Type)
    // This handles the "Un-click" logic
    let comment = await TaskComment.findOneAndUpdate(
        { 
            _id: commentId, 
            "reactions.user": req.user._id, 
            "reactions.type": type 
        },
        { $pull: { reactions: { user: req.user._id, type: type } } },
        { new: true, runValidators: false }
    );

    let status = "removed";

    // 2. If nothing was removed, it means the user hasn't added THIS emoji yet
    if (!comment) {
        comment = await TaskComment.findOneAndUpdate(
            { _id: commentId },
            // We use $push because the User + Type combo is already unique
            { $push: { reactions: { user: req.user._id, type: type } } },
            { new: true, runValidators: false }
        );
        status = "added";
    }

    if (!comment) throw new ApiError(404, "Comment not found");

    return res.status(200).json(
        new ApiResponse(200, { comment }, `Reaction ${status}`)
    );
});


export {
    addComment,
    getTaskComments,
    getCommentById,
    updateComment,
    deleteComment,
    pinComment,
    unpinComment,
    // addReactionToComment,
    // removeReactionFromComment,
    toggleCommentReaction
};

