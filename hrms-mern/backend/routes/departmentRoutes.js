import express from "express";
import Department from "../models/Department.js";
import Employee from "../models/Employee.js";
import { verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get all departments with manager details and employee count
router.get("/", verifyToken, async (req, res) => {
    try {
        const departments = await Department.find()
            .populate("manager", "employeeId name email designation")
            .sort({ name: 1 });

        const counts = await Employee.aggregate([
            { $match: { department: { $ne: null } } },
            { $group: { _id: "$department", count: { $sum: 1 } } }
        ]);

        const countMap = {};
        counts.forEach((c) => {
            countMap[String(c._id)] = c.count;
        });

        const result = departments.map((dept) => ({
            ...dept.toObject(),
            employeeCount: countMap[String(dept._id)] || 0
        }));

        return res.status(200).json({
            message: "Departments fetched successfully",
            departments: result
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// View employees department-wise
router.get("/:id/employees", verifyToken, async (req, res) => {
    try {
        const department = await Department.findById(req.params.id)
            .populate("manager", "employeeId name email designation");

        if (!department) {
            return res.status(404).json({ message: "Department not found" });
        }

        const employees = await Employee.find({ department: req.params.id })
            .select("employeeId name email phone designation status joiningDate");

        return res.status(200).json({
            message: "Department employees fetched",
            department,
            employees
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Create department (Admin/HR only)
router.post("/", verifyToken, authorizeRoles("Admin/HR"), async (req, res) => {
    try {
        const { name, description, manager } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: "Department name is required" });
        }

        const existing = await Department.findOne({ name: name.trim() });
        if (existing) {
            return res.status(400).json({ message: "Department already exists" });
        }

        const department = await Department.create({
            name: name.trim(),
            description: description || "",
            manager: manager || null
        });

        const populated = await Department.findById(department._id)
            .populate("manager", "employeeId name email designation");

        return res.status(201).json({
            message: "Department created successfully",
            department: populated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Update department & assign manager (Admin/HR only)
router.put("/:id", verifyToken, authorizeRoles("Admin/HR"), async (req, res) => {
    try {
        const { name, description, manager } = req.body;

        const department = await Department.findById(req.params.id);
        if (!department) {
            return res.status(404).json({ message: "Department not found" });
        }

        if (name) department.name = name.trim();
        if (description !== undefined) department.description = description;
        if (manager !== undefined) department.manager = manager || null;

        await department.save();

        const populated = await Department.findById(department._id)
            .populate("manager", "employeeId name email designation");

        return res.status(200).json({
            message: "Department updated successfully",
            department: populated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
