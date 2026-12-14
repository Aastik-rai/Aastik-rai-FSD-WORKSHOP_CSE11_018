import express from "express";
import Notification from "../models/Notification.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get current user's notifications
router.get("/", verifyToken, async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user._id })
            .sort({ createdAt: -1 })
            .limit(20);

        return res.status(200).json({
            message: "Notifications fetched",
            notifications
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Mark notification as read
router.put("/:id/read", verifyToken, async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user._id },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({ message: "Notification not found" });
        }

        return res.status(200).json({
            message: "Notification marked as read",
            notification
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
