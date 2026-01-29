// src/db/index.js

import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

// Enable strict query mode to avoid deprecated behavior
mongoose.set("strictQuery", true);

// Configuration for retry logic
const MAX_RETRIES = 2;         // Maximum number of connection attempts
const RETRY_DELAY_MS = 5000;   // Delay between retries in milliseconds


// (Connects to MongoDB using Mongoose with retry and graceful shutdown support)

const connectDB = async () => {
    let retries = MAX_RETRIES;

    while (retries) {
        try {
            // Attempt to connect to MongoDB
            const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`);
            // If connection is successful, set up event listeners

            // To know the connection host (dev, test, production)
            console.log(`✅ MongoDB connected! Host: ${connectionInstance.connection.host}`);

            // Graceful shutdown: Close DB connection when app is terminated
            process.on("SIGINT", async () => {
                await mongoose.connection.close();
                console.log("🛑 MongoDB connection closed due to app termination (SIGINT)");
                process.exit(0);
            });

            process.on("SIGTERM", async () => {
                await mongoose.connection.close();
                console.log("🛑 MongoDB connection closed due to SIGTERM");
                process.exit(0);
            });

            break; // Exit retry loop on successful connection

        } catch (error) {
            retries -= 1;

            // Log connection failure and remaining retries
            console.error(`❌ MongoDB connection failed. Retries left: ${retries}`);
            console.error(error);

            // If no retries left, throw error to be handled by caller
            if (retries === 0) {
                throw new Error("MongoDB connection failed after multiple attempts.");
            }

            // Wait before retrying
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        }
    }
};

// Export the connection function for use in index.js
export default connectDB;

