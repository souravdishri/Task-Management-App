// src/app.js

import express from "express";
import cors from "cors";
// (not using as of now)
// import helmet from "helmet";
// import morgan from "morgan";

//Perform CRUD operation in user's browser
import cookieParser from "cookie-parser";
// 🛠️ Custom Middleware
import notFoundHandler from "./middlewares/notFoundHandler.js";
import errorHandler from "./middlewares/errorHandler.js";

import { ApiResponse } from "./utils/ApiResponse.js";
import { ApiError } from "./utils/ApiError.js";
const app = express();


// 🔐 Security Headers
// Helmet sets various HTTP headers to protect against common vulnerabilities
// app.use(helmet());


// 📋 Logging (Development Only)
// Morgan logs HTTP requests in a readable format
// if (process.env.NODE_ENV === "development") {
//     app.use(morgan("dev"));
// }


// To use middleware/configuration
// Enable CORS with credentials and dynamic origin
app.use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true
}));

// Parse incoming JSON requests (limit to 16kb)
app.use(express.json({ limit: "16kb" }));

// Parse URL-encoded form data (limit to 16kb)
app.use(express.urlencoded({ extended: true, limit: "16kb" }));

// Serve static files from the "public" directory
app.use(express.static("public"));

// Parse cookies from incoming requests
app.use(cookieParser());


// 🛣️ Routes import
// we can only give any name according to own, when it is export default
import healthcheckRouter from "./routes/healthcheck.routes.js";
import userRouter from "./routes/user.routes.js";
import taskRouter from "./routes/task.routes.js";
import authRouter from "./routes/auth.routes.js";
import labelRouter from "./routes/label.routes.js";
import attachmentRouter from "./routes/attachment.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import workspaceRouter from "./routes/workspace.routes.js";
import activityRouter from "./routes/activity.routes.js";
import commentRouter from "./routes/comment.routes.js";


// routes declaration
app.use("/api/v1/healthcheck", healthcheckRouter)
app.use("/api/v1/users", userRouter)
app.use("/api/v1/tasks", taskRouter)
app.use("/api/v1/auth", authRouter)
app.use("/api/v1/labels", labelRouter)
app.use("/api/v1/attachments", attachmentRouter)
app.use("/api/v1/notifications", notificationRouter)
app.use("/api/v1/workspaces", workspaceRouter)
app.use("/api/v1/activities", activityRouter)
app.use("/api/v1/comments", commentRouter)

// http://localhost:8000/api/v1/users/register



// app.get("/test-error", (req, res, next) => {
//     next(new ApiError(400, "Test error", [
//         { field: "test", message: "This is a test" }
//     ]));
// });

// app.get("/test-success", (req, res) => {
//     res.json(new ApiResponse(200, { test: "data" }, "Test success"));
// });

// ❌ Catch-All 404 Handler
// Handles any undefined routes and sends a structured 404 response
app.use(notFoundHandler);

// 🧯 Global Error Handler
// Error-handling middleware (should be last)
app.use(errorHandler);


export { app };
