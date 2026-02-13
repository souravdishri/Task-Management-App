// src/controllers/workspace.controller.js

import { Workspace } from "../models/workspace.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    validateObjectId,
    validateRequired
} from "../utils/validators.js";

/**
 * Create a new workspace
 * @route POST /api/v1/workspaces
 * @access Private
 */
const createWorkspace = asyncHandler(async (req, res) => {
    const { name, description, visibility } = req.body;
    validateRequired(name, "Workspace name");

    const workspace = await Workspace.create({
        name,
        description,
        visibility: visibility || "private",
        owner: req.user._id,
        createdBy: req.user._id,
        members: [{ user: req.user._id, role: "OWNER" }]
    });

    // add to user's workspaces list
    await User.findByIdAndUpdate(req.user._id, { $push: { workspaces: { workspace: workspace._id, role: "OWNER" } } });

    return res.status(201).json(new ApiResponse(201, { workspace }, "Workspace created"));

});

/**
 * Get all workspaces for current user
 * @route GET /api/v1/workspaces
 * @access Private
 */
const getMyWorkspaces = asyncHandler(async (req, res) => {
    const workspaces = await Workspace.find({ "members.user": req.user._id, isArchived: false }).sort({ createdAt: -1 });
    return res.status(200).json(new ApiResponse(200, { workspaces }, "Workspaces fetched"));

});

/**
 * Get workspace by ID
 * @route GET /api/v1/workspaces/:workspaceId
 * @access Private (Member+)
 */
const getWorkspaceById = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    validateObjectId(workspaceId, "Workspace ID");

    const workspace = await Workspace.findById(workspaceId).populate("members.user", "fullName email username avatar").populate("owner", "fullName email username");
    if (!workspace || workspace.isArchived) throw new ApiError(404, "Workspace not found");

    const isMember = workspace.members.some((m) => m.user && m.user._id.toString() === req.user._id.toString());
    if (!isMember && workspace.visibility === "private") throw new ApiError(403, "Access denied");

    return res.status(200).json(new ApiResponse(200, { workspace }, "Workspace fetched"));

});

/**
 * Update workspace details
 * @route PATCH /api/v1/workspaces/:workspaceId
 * @access OWNER / ADMIN
 */
const updateWorkspace = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    const { name, description, visibility } = req.body;

    validateObjectId(workspaceId, "Workspace ID");

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace || workspace.isArchived) throw new ApiError(404, "Workspace not found");

    // check permission: owner or admin
    const member = workspace.members.find((m) => m.user.toString() === req.user._id.toString());
    if (!member || (member.role !== "OWNER" && member.role !== "ADMIN")) {
        throw new ApiError(403, "Insufficient permissions");
    }

    if (name) workspace.name = name;
    if (description) workspace.description = description;
    if (visibility) workspace.visibility = visibility;

    await workspace.save();

    return res.status(200).json(new ApiResponse(200, { workspace }, "Workspace updated"));

});

/**(we can include unachive as well in future and modify accordingly)
 * Archive workspace (soft delete) 
 * @route DELETE /api/v1/workspaces/:workspaceId
 * @access OWNER
 */
const archiveWorkspace = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    validateObjectId(workspaceId, "Workspace ID");

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw new ApiError(404, "Workspace not found");

    if (workspace.owner.toString() !== req.user._id.toString()) throw new ApiError(403, "Only owner can archive workspace");

    workspace.isArchived = true;
    await workspace.save();

    return res.status(200).json(new ApiResponse(200, {}, "Workspace archived"));

});

/** (future: include email as well for invitation)
 * Invite member to workspace
 * @route POST /api/v1/workspaces/:workspaceId/invite
 * @access OWNER / ADMIN
 */
const inviteMember = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    const { userId, role = "MEMBER" } = req.body;

    validateObjectId(workspaceId, "Workspace ID");
    validateObjectId(userId, "User ID");
    validateRequired(role, "Role");

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace || workspace.isArchived) throw new ApiError(404, "Workspace not found");

    const member = workspace.members.find((m) => m.user.toString() === req.user._id.toString());
    if (!member || (member.role !== "OWNER" && member.role !== "ADMIN")) throw new ApiError(403, "Insufficient permissions");

    // avoid duplicate
    const existing = workspace.members.find((m) => m.user.toString() === userId.toString());
    if (existing) throw new ApiError(409, "User already a member");

    workspace.members.push({ user: userId, role });
    await workspace.save();

    // add to user's workspaces
    await User.findByIdAndUpdate(userId, { $push: { workspaces: { workspace: workspace._id, role } } });

    return res.status(200).json(new ApiResponse(200, { workspace }, "Member invited"));

});

/**
 * Remove member from workspace
 * @route DELETE /api/v1/workspaces/:workspaceId/members/:userId
 * @access OWNER / ADMIN
 */
const removeMember = asyncHandler(async (req, res) => {
    const { workspaceId, userId } = req.params;
    validateObjectId(workspaceId, "Workspace ID");
    validateObjectId(userId, "User ID");

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw new ApiError(404, "Workspace not found");

    const member = workspace.members.find((m) => m.user.toString() === req.user._id.toString());
    if (!member || (member.role !== "OWNER" && member.role !== "ADMIN")) throw new ApiError(403, "Insufficient permissions");

    if (workspace.owner.toString() === userId.toString()) throw new ApiError(400, "Cannot remove owner");

    workspace.members = workspace.members.filter((m) => m.user.toString() !== userId.toString());
    await workspace.save();

    // remove from user's workspaces
    await User.findByIdAndUpdate(userId, { $pull: { workspaces: { workspace: workspace._id } } });

    return res.status(200).json(new ApiResponse(200, {}, "Member removed"));

});

/**
 * Change member role
 * @route PATCH /api/v1/workspaces/:workspaceId/members/:userId
 * @access OWNER
 */
const changeMemberRole = asyncHandler(async (req, res) => {
    const { workspaceId, userId } = req.params;
    const { role } = req.body;
    validateObjectId(workspaceId, "Workspace ID");
    validateObjectId(userId, "User ID");
    validateRequired(role, "Role");

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw new ApiError(404, "Workspace not found");

    if (workspace.owner.toString() !== req.user._id.toString()) throw new ApiError(403, "Only owner can change roles");

    const member = workspace.members.find((m) => m.user.toString() === userId.toString());
    if (!member) throw new ApiError(404, "Member not found");

    member.role = role;
    await workspace.save();

    // update user's workspaces entry
    await User.updateOne({ _id: userId, "workspaces.workspace": workspace._id }, { $set: { "workspaces.$.role": role } });

    return res.status(200).json(new ApiResponse(200, { workspace }, "Member role updated"));

});

/**
 * Leave workspace
 * @route POST /api/v1/workspaces/:workspaceId/leave
 * @access MEMBER+
 */
const leaveWorkspace = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    validateObjectId(workspaceId, "Workspace ID");

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw new ApiError(404, "Workspace not found");

    if (workspace.owner.toString() === req.user._id.toString()) {
        throw new ApiError(400, "Owner cannot leave workspace. Transfer ownership first.");
    }

    workspace.members = workspace.members.filter((m) => m.user.toString() !== req.user._id.toString());
    await workspace.save();

    await User.findByIdAndUpdate(req.user._id, { $pull: { workspaces: { workspace: workspace._id } } });

    return res.status(200).json(new ApiResponse(200, {}, "Left workspace"));

});

/**
 * Transfer workspace ownership
 * @route PATCH /api/v1/workspaces/:workspaceId/transfer-ownership
 * @access OWNER
 */
const transferOwnership = asyncHandler(async (req, res) => {
    const { workspaceId } = req.params;
    const { newOwnerId } = req.body;
    validateObjectId(workspaceId, "Workspace ID");
    validateObjectId(newOwnerId, "New Owner ID");

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw new ApiError(404, "Workspace not found");

    if (workspace.owner.toString() !== req.user._id.toString()) throw new ApiError(403, "Only owner can transfer ownership");

    const prevOwnerId = workspace.owner.toString();
    if (prevOwnerId === newOwnerId) throw new ApiError(400, "Already the owner");

    // ensure new owner is a member, if not add
    let newMember = workspace.members.find((m) => m.user.toString() === newOwnerId.toString());
    if (!newMember) {
        workspace.members.push({ user: newOwnerId, role: "OWNER" });
    }

    // update roles for members
    workspace.members = workspace.members.map((m) => {
        if (m.user.toString() === newOwnerId.toString()) return { user: m.user, role: "OWNER", joinedAt: m.joinedAt };
        if (m.user.toString() === prevOwnerId) return { user: m.user, role: "ADMIN", joinedAt: m.joinedAt };
        return m;
    });

    workspace.owner = newOwnerId;
    await workspace.save();

    // update users' workspace entries
    await User.updateOne({ _id: newOwnerId, "workspaces.workspace": workspace._id }, { $set: { "workspaces.$.role": "OWNER" } });
    await User.updateOne({ _id: prevOwnerId, "workspaces.workspace": workspace._id }, { $set: { "workspaces.$.role": "ADMIN" } });

    // if any update didn't find array items, ensure entries exist
    await User.findByIdAndUpdate(newOwnerId, { $addToSet: { workspaces: { workspace: workspace._id, role: "OWNER" } } });
    await User.findByIdAndUpdate(prevOwnerId, { $addToSet: { workspaces: { workspace: workspace._id, role: "ADMIN" } } });

    return res.status(200).json(new ApiResponse(200, { workspace }, "Ownership transferred"));

});

export {
    createWorkspace,
    getMyWorkspaces,
    getWorkspaceById,
    updateWorkspace,
    archiveWorkspace,
    inviteMember,
    removeMember,
    changeMemberRole,
    leaveWorkspace,
    transferOwnership
};

