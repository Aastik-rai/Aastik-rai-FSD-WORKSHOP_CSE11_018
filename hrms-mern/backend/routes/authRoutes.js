import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Employee from "../models/Employee.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Register user (as permitted)
router.post("/register", async (req, res) => {
    try {
        const { name, email, password, role, phone, designation } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required" });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists with this email" });
        }

        // First user can choose any valid role; later public registrations default to Employee unless an Admin/HR creates them
        const adminExists = await User.exists({ role: "Admin/HR" });
        let assignedRole = "Employee";
        const validRoles = ["Admin/HR", "Manager", "Employee"];

        if (!adminExists && role && validRoles.includes(role)) {
            assignedRole = role;
        } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
            try {
                const token = req.headers.authorization.split(" ")[1];
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const caller = await User.findById(decoded.id);
                if (caller && caller.role === "Admin/HR" && role && validRoles.includes(role)) {
                    assignedRole = role;
                }
            } catch (tokenErr) {
                assignedRole = "Employee";
            }
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            role: assignedRole,
            status: "Active"
        });

        // Link existing employee with same email or create an employee profile
        let employee = await Employee.findOne({ email: email.toLowerCase() });
        if (employee) {
            employee.user = user._id;
            await employee.save();
        } else {
            const empCount = await Employee.countDocuments();
            const generatedId = `EMP${101 + empCount}`;
            employee = await Employee.create({
                employeeId: generatedId,
                name,
                email: email.toLowerCase(),
                phone: phone || "0000000000",
                designation: designation || assignedRole,
                salary: 30000,
                status: "Active",
                user: user._id
            });
        }

        user.employee = employee._id;
        await user.save();

        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(201).json({
            message: "User registered successfully",
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                status: user.status,
                employee: employee._id
            }
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// User login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email: email.toLowerCase() }).populate("employee");
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (user.status !== "Active") {
            return res.status(403).json({ message: "Account is inactive" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                status: user.status,
                employee: user.employee
            }
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Get logged-in user profile
router.get("/me", verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("-password")
            .populate({
                path: "employee",
                populate: { path: "department", select: "name description" }
            });

        return res.status(200).json({
            message: "User profile fetched",
            user
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
