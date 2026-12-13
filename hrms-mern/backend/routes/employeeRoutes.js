import express from "express";
import bcrypt from "bcryptjs";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import User from "../models/User.js";
import { verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get employees with search, filter, and role-based scoping
router.get("/", verifyToken, async (req, res) => {
    try {
        const { search, department, status } = req.query;
        const filter = {};

        if (req.user.role === "Employee") {
            filter._id = req.user.employee;
        } else if (req.user.role === "Manager") {
            const managedDepts = await Department.find({ manager: req.user.employee }).select("_id");
            const deptIds = managedDepts.map((d) => d._id);
            filter.$or = [
                { department: { $in: deptIds } },
                { _id: req.user.employee }
            ];
        }

        if (department) {
            filter.department = department;
        }

        if (status) {
            filter.status = status;
        }

        if (search) {
            const regex = new RegExp(search, "i");
            const searchCondition = [
                { name: regex },
                { employeeId: regex },
                { email: regex },
                { designation: regex }
            ];
            if (filter.$or) {
                filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
                delete filter.$or;
            } else {
                filter.$or = searchCondition;
            }
        }

        const employees = await Employee.find(filter)
            .populate("department", "name description")
            .populate("user", "role status")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Employees fetched successfully",
            employees
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// View single employee profile
router.get("/:id", verifyToken, async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id)
            .populate("department", "name description manager")
            .populate("user", "role status");

        if (!employee) {
            return res.status(404).json({ message: "Employee not found" });
        }

        if (req.user.role === "Employee" && String(employee._id) !== String(req.user.employee)) {
            return res.status(403).json({ message: "Forbidden: cannot view another employee profile" });
        }

        return res.status(200).json({
            message: "Employee profile fetched",
            employee
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Add employee (Admin/HR only)
router.post("/", verifyToken, authorizeRoles("Admin/HR"), async (req, res) => {
    try {
        const {
            employeeId,
            name,
            email,
            phone,
            department,
            designation,
            joiningDate,
            salary,
            status,
            password,
            role
        } = req.body;

        if (!employeeId || !name || !email || !phone || !designation || salary === undefined) {
            return res.status(400).json({ message: "All required employee fields must be provided" });
        }

        if (Number(salary) < 0) {
            return res.status(400).json({ message: "Salary cannot be negative" });
        }

        const existingEmp = await Employee.findOne({
            $or: [{ employeeId }, { email: email.toLowerCase() }]
        });
        if (existingEmp) {
            return res.status(400).json({ message: "Employee ID or email already exists" });
        }

        const employee = await Employee.create({
            employeeId,
            name,
            email: email.toLowerCase(),
            phone,
            department: department || null,
            designation,
            joiningDate: joiningDate || new Date(),
            salary: Number(salary),
            status: status || "Active"
        });

        // Create login account if password is supplied, or link existing user by email
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            existingUser.employee = employee._id;
            await existingUser.save();
            employee.user = existingUser._id;
            await employee.save();
        } else if (password && password.length >= 6) {
            const hashedPassword = await bcrypt.hash(password, 10);
            const validRoles = ["Admin/HR", "Manager", "Employee"];
            const userRole = validRoles.includes(role) ? role : "Employee";

            const newUser = await User.create({
                name,
                email: email.toLowerCase(),
                password: hashedPassword,
                role: userRole,
                status: status || "Active",
                employee: employee._id
            });
            employee.user = newUser._id;
            await employee.save();
        }

        const populated = await Employee.findById(employee._id).populate("department", "name");

        return res.status(201).json({
            message: "Employee added successfully",
            employee: populated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Update employee (Admin/HR only)
router.put("/:id", verifyToken, authorizeRoles("Admin/HR"), async (req, res) => {
    try {
        const {
            employeeId,
            name,
            email,
            phone,
            department,
            designation,
            joiningDate,
            salary,
            status,
            role
        } = req.body;

        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: "Employee not found" });
        }

        if (salary !== undefined && Number(salary) < 0) {
            return res.status(400).json({ message: "Salary cannot be negative" });
        }

        if (employeeId) employee.employeeId = employeeId;
        if (name) employee.name = name;
        if (email) employee.email = email.toLowerCase();
        if (phone) employee.phone = phone;
        if (department !== undefined) employee.department = department || null;
        if (designation) employee.designation = designation;
        if (joiningDate) employee.joiningDate = joiningDate;
        if (salary !== undefined) employee.salary = Number(salary);
        if (status) employee.status = status;

        await employee.save();

        // Sync linked user status/role/name if user exists
        if (employee.user) {
            const userUpdates = {};
            if (name) userUpdates.name = name;
            if (status) userUpdates.status = status;
            if (role && ["Admin/HR", "Manager", "Employee"].includes(role)) {
                userUpdates.role = role;
            }
            if (Object.keys(userUpdates).length > 0) {
                await User.findByIdAndUpdate(employee.user, userUpdates);
            }
        }

        const updated = await Employee.findById(employee._id)
            .populate("department", "name description")
            .populate("user", "role status");

        return res.status(200).json({
            message: "Employee updated successfully",
            employee: updated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Delete employee (Admin/HR only)
router.delete("/:id", verifyToken, authorizeRoles("Admin/HR"), async (req, res) => {
    try {
        const employee = await Employee.findByIdAndDelete(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: "Employee not found" });
        }

        return res.status(200).json({
            message: "Employee deleted successfully"
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
