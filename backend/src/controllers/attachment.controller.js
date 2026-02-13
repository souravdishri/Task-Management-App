// src/controllers/taskAttachment.controller.js

import { TaskAttachment } from "../models/taskAttachment.model.js";
import { Task } from "../models/task.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateObjectId, validateArray } from "../utils/validators.js";
import { uploadOnCloudinary, deleteFromCloudinary, bulkDeleteFromCloudinary } from "../utils/cloudinary.js";
import { createNotification, bulkCreateNotifications } from "../services/notification.service.js";
import { createTaskActivity } from "../services/activity.service.js";

/**
 * Upload attachment to a task
 * @route POST /api/v1/tasks/:taskId/attachments
 * @access USER (assigned / owner)
 */
// const uploadTaskAttachment = asyncHandler(async (req, res) => {
//     const { taskId } = req.params;

//     validateObjectId(taskId, "Task ID");

//     // Expect either `req.file` (multer) or `link` in body
//     const { link, type } = req.body;

//     const task = await Task.findById(taskId);
//     if (!task || task.isArchived) throw new ApiError(404, "Task not found");
//     let fileMeta;

//     if (req.file) {
//         const uploadRes = await uploadOnCloudinary(req.file.path, "auto");
//         if (!uploadRes) throw new ApiError(500, "Failed to upload file to cloud storage");

//         fileMeta = {
//             url: uploadRes.secure_url || uploadRes.url,
//             public_id: uploadRes.public_id,
//             mimeType: uploadRes.resource_type || req.file.mimetype,
//             size: uploadRes.bytes || req.file.size,
//             originalName: req.file.originalname
//         };
//     }

//     const attachment = await TaskAttachment.create({
//         task: taskId,
//         workspace: task.workspace,
//         uploadedBy: req.user._id,
//         type: type || (req.file ? "file" : "link"),
//         file: fileMeta,
//         link: link || undefined
//     });

//     return res.status(201).json(new ApiResponse(201, { attachment }, "Attachment uploaded"));

// });

/**
 * Upload attachment (File or Link) to a task
 * @route POST /api/v1/attachments/task/:taskId
 */
const uploadTaskAttachment = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { link, type } = req.body; // type should be "file" or "link"

    validateObjectId(taskId, "Task ID");

    // 1. Security: Check if Task exists and isn't archived
    const task = await Task.findById(taskId);
    if (!task) throw new ApiError(404, "Task not found");
    if (task.isArchived) throw new ApiError(400, "Cannot add attachments to an archived task");

    let fileMeta = null;
    const finalType = type || (req.file ? "file" : "link");

    // 2. Handle File Upload (Images, PDFs, ZIPs, etc.)
    if (req.file && finalType === "file") {
        const uploadRes = await uploadOnCloudinary(req.file.path, "auto");

        if (!uploadRes) throw new ApiError(500, "Cloudinary upload failed");

        fileMeta = {
            url: uploadRes.secure_url,
            public_id: uploadRes.public_id,
            // 'image', 'video', or 'raw' (for PDF/ZIP)
            mimeType: uploadRes.resource_type,
            size: uploadRes.bytes,
            originalName: req.file.originalname
        };
    } else if (finalType === "file") {
        throw new ApiError(400, "Physical file is required for type 'file'");
    }

    // 3. Handle External Link
    if (finalType === "link" && !link) {
        throw new ApiError(400, "URL link is required for type 'link'");
    }

    // 4. Save to Database
    const attachment = await TaskAttachment.create({
        task: taskId,
        workspace: task.workspace, // Inherit from Task
        uploadedBy: req.user._id,
        type: finalType,
        file: finalType === "file" ? fileMeta : null,
        link: finalType === "link" ? link : null
    });

      // Clean name for logging
    const displayName = finalType === "file" ? fileMeta.originalName : link;

    // ==========================================
    // START: NOTIFICATION LOGIC
    // ==========================================
    // 1. Identify recipients (Owner + Assignees)
    const recipientSet = new Set([
        task.owner.toString(),
        ...task.assignees.map(id => id.toString())
    ]);

    // Safety check for link length
    const linkPreview = finalType === "link" && link 
        ? (link.length > 30 ? link.slice(0, 30) + "..." : link) 
        : "";

    const notificationItems = Array.from(recipientSet).map((userId) => ({
        recipient: userId,
        actor: req.user._id,
        workspace: task.workspace,
        type: "ATTACHMENT_ADDED",
        entity: { type: "Attachment", id: attachment._id },
        message: `${req.user.fullName} added ${finalType === "file" ? displayName : "a new link: " + linkPreview} to "${task.title}"`,
        // message: `${req.user.fullName} added ${attachmentName} to "${task.title}"`,
        metadata: { 
            taskId: task._id, 
            attachmentId: attachment._id,
            attachmentType: finalType 
        }
    }));

    await bulkCreateNotifications(notificationItems);
    // ==========================================
    // END: NOTIFICATION LOGIC
    // ==========================================

      // START: ACTIVITY LOGGING
    // ==========================================

    createTaskActivity({
        taskId: task._id,
        actor: req.user._id,
        type: "ATTACHMENT_ADDED",
        // message: `${req.user.fullName} attached ${finalType}: ${attachmentName}`,
        message: `${req.user.fullName} attached ${finalType}: ${displayName}`,
        
        meta: { 
            // Useful for the frontend to know what was added
            attachmentId: attachment._id 
        },
        changes: {
            after: {
                type: finalType,
                name: displayName,
                url: finalType === "file" ? fileMeta.url : link
            }
        }
    });
    // ==========================================
    // END: ACTIVITY LOGGING

    return res.status(201).json(
        new ApiResponse(201, { attachment }, "Attachment added successfully")
    );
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
    console.log("Fetched attachment:", attachment);
    if (!attachment || attachment.isDeleted) throw new ApiError(404, "Attachment not found");

    return res.status(200).json(new ApiResponse(200, { attachment }, "Attachment fetched"));

});

/**
 * Delete an attachment from a task
 * @route DELETE /api/v1/tasks/:taskId/attachments/:attachmentId
 * @access USER (owner / uploader)
 */
// const deleteTaskAttachment = asyncHandler(async (req, res) => {
//     const { attachmentId } = req.params;

//     validateObjectId(attachmentId, "Attachment ID");

//     const attachment = await TaskAttachment.findById(attachmentId);
//     if (!attachment || attachment.isDeleted) throw new ApiError(404, "Attachment not found");

//     // soft delete
//     // If stored in cloudinary, remove it
//     if (attachment.file && attachment.file.public_id) {
//         await deleteFromCloudinary(attachment.file.public_id, "auto");
//     }

//     attachment.isDeleted = true;
//     await attachment.save();

//     return res.status(200).json(new ApiResponse(200, {}, "Attachment deleted"));

// });



/**
 * Delete an attachment (File or Link)
 * @route DELETE /api/v1/attachments/info/:attachmentId
 */
const deleteTaskAttachment = asyncHandler(async (req, res) => {
    const { attachmentId } = req.params;

    validateObjectId(attachmentId, "Attachment ID");

    // 1. Find the attachment first
    const attachment = await TaskAttachment.findById(attachmentId);

    if (!attachment || attachment.isDeleted) {
        throw new ApiError(404, "Attachment not found or already deleted");
    }

    // 2. SECURITY: Check if user is the uploader or an Admin/Owner
    const isUploader = attachment.uploadedBy.toString() === req.user._id.toString();
    const canDeleteAll = req.userWorkspacePermissions?.includes("TASK_EDIT");

    if (!isUploader && !canDeleteAll) {
        throw new ApiError(403, "You do not have permission to delete this attachment");
    }

    // 3. CLOUDINARY CLEANUP: Only if it's a physical file
    if (attachment.type === "file" && attachment.file?.public_id) {
        /**
         * We use attachment.file.mimeType because we saved 'image' or 'raw' 
         * from Cloudinary's response during upload. 
         * This prevents the "Invalid resource type" 400 error.
         */
        const cloudRes = await deleteFromCloudinary(
            attachment.file.public_id,
            attachment.file.mimeType // 'image', 'video', or 'raw'
        );

        console.log("Cloudinary delete response:", cloudRes);
        
        if (!cloudRes) {
            console.error("Failed to delete file from Cloudinary:", attachment.file.public_id);
            // We continue anyway to mark the DB record as deleted
        }
    }

    // 4. SOFT DELETE: Mark as deleted in MongoDB
    attachment.isDeleted = true;
    attachment.deletedAt = new Date();
    attachment.updatedBy = req.user._id;

    await attachment.save();

    return res.status(200).json(
        new ApiResponse(200, null, "Attachment deleted successfully")
    );
});

/**
 * Replace attachment (upload new version)
 * @route PATCH /api/v1/attachments/:attachmentId
 * @access USER (owner / uploader)
 */
// const replaceTaskAttachment = asyncHandler(async (req, res) => {
//     const { attachmentId } = req.params;

//     validateObjectId(attachmentId, "Attachment ID");

//     const { file, link, type } = req.body;

//     if (!file && !link) throw new ApiError(400, "Either file or link must be provided");

//     const attachment = await TaskAttachment.findById(attachmentId);
//     if (!attachment || attachment.isDeleted) throw new ApiError(404, "Attachment not found");

//     // replace metadata (if new file uploaded, remove old cloudinary asset)
//     if (req.file) {
//         // upload new
//         const uploadRes = await uploadOnCloudinary(req.file.path, "auto");
//         if (!uploadRes) throw new ApiError(500, "Failed to upload file to cloud storage");

//         // delete old
//         if (attachment.file && attachment.file.public_id) {
//             await deleteFromCloudinary(attachment.file.public_id, "auto");
//         }

//         attachment.type = type || "file";
//         attachment.file = {
//             url: uploadRes.secure_url || uploadRes.url,
//             public_id: uploadRes.public_id,
//             mimeType: uploadRes.resource_type || req.file.mimetype,
//             size: uploadRes.bytes || req.file.size,
//             originalName: req.file.originalname
//         };
//         attachment.link = undefined;
//     } else {
//         // replace link or metadata
//         attachment.type = type || attachment.type;
//         attachment.link = link || attachment.link;
//     }

//     await attachment.save();

//     return res.status(200).json(new ApiResponse(200, { attachment }, "Attachment replaced"));

// });

/**
 * Replace an existing attachment with a new file or link
 * @route PATCH /api/v1/attachments/info/:attachmentId/replace
 */
const replaceTaskAttachment = asyncHandler(async (req, res) => {
    const { attachmentId } = req.params;
    const { link, type } = req.body;

    validateObjectId(attachmentId, "Attachment ID");

    // 1. Find the old attachment
    const attachment = await TaskAttachment.findById(attachmentId);
    if (!attachment || attachment.isDeleted) {
        throw new ApiError(404, "Attachment not found");
    }

    // 2. Security: Only uploader or Admin can replace
    const isUploader = attachment.uploadedBy.toString() === req.user._id.toString();
    if (!isUploader && !req.userWorkspacePermissions?.includes("TASK_EDIT")) {
        throw new ApiError(403, "Permission denied");
    }

    // 3. CLEANUP: If the OLD attachment was a file, delete it from Cloudinary
    if (attachment.type === "file" && attachment.file?.public_id) {
        await deleteFromCloudinary(attachment.file.public_id, attachment.file.mimeType);
    }

    // 4. PROCESS NEW DATA
    let fileMeta = null;
    const finalType = type || (req.file ? "file" : "link");

    if (req.file && finalType === "file") {
        const uploadRes = await uploadOnCloudinary(req.file.path, "auto");
        fileMeta = {
            url: uploadRes.secure_url,
            public_id: uploadRes.public_id,
            mimeType: uploadRes.resource_type,
            size: uploadRes.bytes,
            originalName: req.file.originalname
        };
    }

    // 5. UPDATE the existing document
    attachment.type = finalType;
    attachment.file = finalType === "file" ? fileMeta : null;
    attachment.link = finalType === "link" ? link : null;
    attachment.updatedBy = req.user._id;

    await attachment.save();

    return res.status(200).json(
        new ApiResponse(200, { attachment }, "Attachment replaced successfully")
    );
});


/**
 * Bulk delete attachments of a task
 * @route DELETE /api/v1/tasks/:taskId/attachments
 * @access OWNER / ADMIN
 */
// const bulkDeleteTaskAttachments = asyncHandler(async (req, res) => {
//     const { taskId } = req.params;

//     validateObjectId(taskId, "Task ID");

//     const result = await TaskAttachment.updateMany(
//         { task: taskId, isDeleted: false }, 
//         { isDeleted: true }
//     );

//     const modified = result.modifiedCount ?? result.nModified ?? 0;

//     return res.status(200).json(new ApiResponse(200, { modifiedCount: modified }, "Attachments deleted"));

// });


/**
 * Bulk delete attachments for a specific task
 * @route DELETE /api/v1/attachments/task/:taskId/bulk-delete?workspaceId=xxx
 * @param {string} taskId - ID of the task whose attachments are to be deleted
 * @param {string[]} attachmentIds - Array of attachment IDs to delete (in request body)
 * @query {string} workspaceId - ID of the workspace (for additional security check)
 * @access USER (Owner / Admin can delete all, Members can delete their own)
 * Strategy: Fetch & Check with Explicit RBAC logic
 */
const bulkDeleteTaskAttachments = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { attachmentIds } = req.body;
    const { workspaceId } = req.query; 
    const permissions = req.userWorkspacePermissions; // Provided by authorize middleware

    // 1. Initial Validations
    validateObjectId(taskId, "Task ID");
    validateObjectId(workspaceId, "Workspace ID");
    validateArray(attachmentIds, "Attachment IDs");

    // 2. Fetch all requested attachments (within Task & Workspace scope)
    const attachments = await TaskAttachment.find({
        _id: { $in: attachmentIds },
        task: taskId,
        workspace: workspaceId,
        isDeleted: false
    });

    if (!attachments.length) {
        throw new ApiError(404, "No active attachments found to delete");
    }

    // 3. Define Explicit Role Permissions
    const canEditAll = permissions.includes("TASK_EDIT");     // OWNER / ADMIN
    const canEditOwn = permissions.includes("TASK_EDIT_OWN"); // MEMBER

    const authorizedIds = [];
    const deniedIds = [];
    const imagesToDelete = [];
    const rawsToDelete = [];

    // 4. "Fetch & Check" Loop - Determining who can delete what
    attachments.forEach((att) => {
        const isOwner = att.uploadedBy.toString() === req.user._id.toString();

        // LOGIC: (Admin/Owner Power) OR (Member Power AND Ownership)
        const isAuthorized = canEditAll || (canEditOwn && isOwner);

        if (isAuthorized) {
            authorizedIds.push(att._id);

            // Group Cloudinary Public IDs for cleanup
            if (att.type === "file" && att.file?.public_id) {
                // Cloudinary needs the exact bucket (image vs raw)
                if (att.file.mimeType === "image") {
                    imagesToDelete.push(att.file.public_id);
                } else {
                    rawsToDelete.push(att.file.public_id);
                }
            }
        } else {
            deniedIds.push(att._id); // Tracking unauthorized attempts
        }
    });

    // 5. Execution Phase (Cloudinary + MongoDB)
    if (authorizedIds.length > 0) {
        await Promise.all([
            // Batch delete from Cloudinary to keep storage clean
            imagesToDelete.length > 0 ? bulkDeleteFromCloudinary(imagesToDelete, "image") : null,
            rawsToDelete.length > 0 ? bulkDeleteFromCloudinary(rawsToDelete, "raw") : null,

            // Batch update MongoDB (Soft Delete)
            TaskAttachment.updateMany(
                { _id: { $in: authorizedIds } },
                { 
                    $set: { 
                        isDeleted: true, 
                        deletedAt: new Date(), 
                        updatedBy: req.user._id 
                    } 
                }
            )
        ]);
    }

    // 6. Build the Intelligence-based Response
    const allDeleted = deniedIds.length === 0;
    const message = allDeleted 
        ? `Successfully deleted ${authorizedIds.length} attachments.`
        : `Deleted ${authorizedIds.length} items. ${deniedIds.length} were skipped (Permission Denied).`;

    return res.status(200).json(
        new ApiResponse(
            200, 
            { 
                deletedCount: authorizedIds.length, 
                deniedCount: deniedIds.length,
                deniedIds: deniedIds.length > 0 ? deniedIds : undefined 
            }, 
            message
        )
    );
});


export {
    uploadTaskAttachment,
    getTaskAttachments,
    getAttachmentById,
    deleteTaskAttachment,
    replaceTaskAttachment,
    bulkDeleteTaskAttachments
};

