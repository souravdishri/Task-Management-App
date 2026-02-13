import { TaskActivity } from "../models/taskActivity.model.js";
import { validateObjectId } from "../utils/validators.js";

export const createTaskActivity = async ({ taskId, actor, type, message, changes, meta, isSystem = false }) => {
    validateObjectId(taskId, "Task ID");

    const activity = await TaskActivity.create({
        task: taskId,
        actor,
        type,
        message,
        changes,
        meta,
        isSystem
    });

    return activity;
};

export default { createTaskActivity };
