import { isValidObjectId } from "mongoose";
import { ApiError } from "./ApiError.js";

/**
 * Validates MongoDB ObjectId format
 * @param {string} id - The ID to validate
 * @param {string} name - The field name for error message (default: "ID")
 * @throws {ApiError} If ID is invalid
 * 
 * @example
 * validateObjectId(req.params.id, "User ID");
 */
export const validateObjectId = (id, name = "ID") => {
    if (!isValidObjectId(id)) {
        throw new ApiError(400, `Invalid ${name}`);
    }
};

/**
 * Validates required field is not empty
 * @param {*} value - The value to check
 * @param {string} fieldName - The field name for error message
 * @throws {ApiError} If value is empty
 * 
 * @example
 * validateRequired(req.body.email, "Email");
 */
export const validateRequired = (value, fieldName) => {
    if (!value || (typeof value === "string" && value.trim() === "")) {
        throw new ApiError(400, `${fieldName} is required`);
    }
};

/**
 * Validates email format
 * @param {string} email - The email to validate
 * @throws {ApiError} If email format is invalid
 * 
 * @example
 * validateEmail(req.body.email);
 */
export const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        throw new ApiError(400, "Invalid email format");
    }
};
