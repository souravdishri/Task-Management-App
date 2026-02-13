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
const addReactionToComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    const { type } = req.body;

    validateObjectId(commentId, "Comment ID");
    validateRequired(type, "Reaction type");

    const comment = await TaskComment.findById(commentId);

    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    const already = comment.reactions.find(r => r.user?.toString() === req.user._id.toString() && r.type === type);

    if (already) {
        throw new ApiError(409, "Reaction already added");
    }

    comment.reactions.push({ user: req.user._id, type });

    await comment.save();

    return res.status(200).json(
        new ApiResponse(200, { comment }, "Reaction added")
    );

});

/**
 * Remove reaction from a comment
 * @route DELETE /api/v1/comments/:commentId/reactions
 * @access MEMBER+
 */
const removeReactionFromComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    const { type } = req.body;

    validateObjectId(commentId, "Comment ID");
    validateRequired(type, "Reaction type");

    const comment = await TaskComment.findById(commentId);

    if (!comment) {
        throw new ApiError(404, "Comment not found");
    }

    const beforeCount = comment.reactions.length;

    comment.reactions = comment.reactions.filter(r => !(r.user?.toString() === req.user._id.toString() && r.type === type));

    if (comment.reactions.length === beforeCount) {
        throw new ApiError(404, "Reaction not found");
    }

    await comment.save();

    return res.status(200).json(
        new ApiResponse(200, { comment }, "Reaction removed")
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
    addReactionToComment,
    removeReactionFromComment
};

