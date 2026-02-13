import { Task } from "../models/task.model.js";
import { validateObjectId } from "../utils/validators.js";
import { ApiError } from "../utils/ApiError.js";

export const attachLabelToTask = async ({ taskId, labelId }) => {
    validateObjectId(taskId, "Task ID");
    validateObjectId(labelId, "Label ID");

    const task = await Task.findById(taskId);
    if (!task || task.isArchived) throw new ApiError(404, "Task not found");

    // addToSet semantics
    const already = task.labels.find(l => l.toString() === labelId.toString());
    if (already) return task;

    task.labels.push(labelId);
    await task.save();
    return task;
};

export const removeLabelFromTask = async ({ taskId, labelId }) => {
    validateObjectId(taskId, "Task ID");
    validateObjectId(labelId, "Label ID");

    const task = await Task.findById(taskId);
    if (!task || task.isArchived) throw new ApiError(404, "Task not found");

    task.labels = task.labels.filter(l => l.toString() !== labelId.toString());
    await task.save();
    return task;
};

export default { attachLabelToTask, removeLabelFromTask };
