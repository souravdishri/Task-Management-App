// src/index.js

import connectDB from "./db/index.js";
import { app } from "./app.js";

// If the `.env` file did not specify a port, the application would default to `8000`.
const PORT = process.env.PORT || 8000;

// Starts the Express server after successful DB connection
const startServer = async () => {
    try {
        await connectDB();

        // If connection is successful, set up event listeners
        const server = app.listen(PORT, () => {
            console.log(`🚀 Server is running on port ${PORT}`);
        });

        // Handle unexpected errors from Express
        app.on("error", (error) => {
            console.error("❌ Express app error:", error);
            process.exit(1);
        });

        // Graceful shutdown on termination signals
        const shutdown = () => {
            console.log("👋 Shutting down gracefully...");
            server.close(() => {
                console.log("✅ Server closed");
                process.exit(0);
            });
        };

        process.on("SIGINT", shutdown);
        process.on("SIGTERM", shutdown);
    } catch (err) {
        console.error("❌ Failed to start server:", err);
        process.exit(1);
    }
};

startServer();
