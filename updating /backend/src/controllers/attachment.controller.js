// src/controllers/taskAttachment.controller.js

import { TaskAttachment } from "../models/taskAttachment.model.js";
import { Task } from "../models/task.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateObjectId } from "../utils/validators.js";
import { uploadOnCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";

/**
 * Upload attachment to a task
 * @route POST /api/v1/tasks/:taskId/attachments
 * @access USER (assigned / owner)
 */
const uploadTaskAttachment = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    // Expect either `req.file` (multer) or `link` in body
    const { link, type } = req.body;

    const task = await Task.findById(taskId);
    if (!task || task.isArchived) throw new ApiError(404, "Task not found");
    let fileMeta;

    if (req.file) {
        const uploadRes = await uploadOnCloudinary(req.file.path, "auto");
        if (!uploadRes) throw new ApiError(500, "Failed to upload file to cloud storage");

        fileMeta = {
            url: uploadRes.secure_url || uploadRes.url,
            public_id: uploadRes.public_id,
            mimeType: uploadRes.resource_type || req.file.mimetype,
            size: uploadRes.bytes || req.file.size,
            originalName: req.file.originalname
        };
    }

    const attachment = await TaskAttachment.create({
        task: taskId,
        workspace: task.workspace,
        uploadedBy: req.user._id,
        type: type || (req.file ? "file" : "link"),
        file: fileMeta,
        link: link || undefined
    });

    return res.status(201).json(new ApiResponse(201, { attachment }, "Attachment uploaded"));

});

/**
 * Get all attachments of a task
 * @route GET /api/v1/tasks/:taskId/attachments
 * @access USER (assigned / viewer)
 */
const getTaskAttachments = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const attachments = await TaskAttachment.find({ task: taskId, isDeleted: false }).sort({ createdAt: -1 });

    return res.status(200).json(new ApiResponse(200, { attachments }, "Attachments fetched"));

});

/**
 * Get single attachment metadata
 * @route GET /api/v1/attachments/:attachmentId
 * @access USER
 */
const getAttachmentById = asyncHandler(async (req, res) => {
    const { attachmentId } = req.params;

    validateObjectId(attachmentId, "Attachment ID");

    const attachment = await TaskAttachment.findById(attachmentId);
    if (!attachment || attachment.isDeleted) throw new ApiError(404, "Attachment not found");

    return res.status(200).json(new ApiResponse(200, { attachment }, "Attachment fetched"));

});

/**
 * Delete an attachment from a task
 * @route DELETE /api/v1/attachments/:attachmentId
 * @access USER (owner / uploader)
 */
const deleteTaskAttachment = asyncHandler(async (req, res) => {
    const { attachmentId } = req.params;

    validateObjectId(attachmentId, "Attachment ID");

    const attachment = await TaskAttachment.findById(attachmentId);
    if (!attachment || attachment.isDeleted) throw new ApiError(404, "Attachment not found");

    // soft delete
    // If stored in cloudinary, remove it
    if (attachment.file && attachment.file.public_id) {
        await deleteFromCloudinary(attachment.file.public_id, "auto");
    }

    attachment.isDeleted = true;
    await attachment.save();

    return res.status(200).json(new ApiResponse(200, {}, "Attachment deleted"));

});

/**
 * Replace attachment (upload new version)
 * @route PATCH /api/v1/attachments/:attachmentId
 * @access USER (owner / uploader)
 */
const replaceTaskAttachment = asyncHandler(async (req, res) => {
    const { attachmentId } = req.params;

    validateObjectId(attachmentId, "Attachment ID");

    const { file, link, type } = req.body;

    if (!file && !link) throw new ApiError(400, "Either file or link must be provided");

    const attachment = await TaskAttachment.findById(attachmentId);
    if (!attachment || attachment.isDeleted) throw new ApiError(404, "Attachment not found");

    // replace metadata (if new file uploaded, remove old cloudinary asset)
    if (req.file) {
        // upload new
        const uploadRes = await uploadOnCloudinary(req.file.path, "auto");
        if (!uploadRes) throw new ApiError(500, "Failed to upload file to cloud storage");

        // delete old
        if (attachment.file && attachment.file.public_id) {
            await deleteFromCloudinary(attachment.file.public_id, "auto");
        }

        attachment.type = type || "file";
        attachment.file = {
            url: uploadRes.secure_url || uploadRes.url,
            public_id: uploadRes.public_id,
            mimeType: uploadRes.resource_type || req.file.mimetype,
            size: uploadRes.bytes || req.file.size,
            originalName: req.file.originalname
        };
        attachment.link = undefined;
    } else {
        // replace link or metadata
        attachment.type = type || attachment.type;
        attachment.link = link || attachment.link;
    }

    await attachment.save();

    return res.status(200).json(new ApiResponse(200, { attachment }, "Attachment replaced"));

});

/**
 * Bulk delete attachments of a task
 * @route DELETE /api/v1/tasks/:taskId/attachments
 * @access OWNER / ADMIN
 */
const bulkDeleteTaskAttachments = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    validateObjectId(taskId, "Task ID");

    const result = await TaskAttachment.updateMany({ task: taskId, isDeleted: false }, { isDeleted: true });

    const modified = result.modifiedCount ?? result.nModified ?? 0;

    return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Attachments deleted"));

});

export {
    uploadTaskAttachment,
    getTaskAttachments,
    getAttachmentById,
    deleteTaskAttachment,
    replaceTaskAttachment,
    bulkDeleteTaskAttachments
};

