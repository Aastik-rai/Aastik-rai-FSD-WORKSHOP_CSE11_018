import express from "express";
import Leave from "../models/Leave.js";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

const LEAVE_QUOTAS = {
    Casual: 12,
    Sick: 10,
    Earned: 15
};

const calculateLeaveBalance = async (employeeId) => {
    const currentYear = new Date().getFullYear();
    const yearStart = new Date(`${currentYear}-01-01T00:00:00.000Z`);
    const yearEnd = new Date(`${currentYear}-12-31T23:59:59.999Z`);

    const approvedLeaves = await Leave.find({
        employee: employeeId,
        status: "Approved",
        startDate: { $gte: yearStart, $lte: yearEnd }
    });

    const used = { Casual: 0, Sick: 0, Earned: 0 };
    approvedLeaves.forEach((l) => {
        if (used[l.leaveType] !== undefined) {
            used[l.leaveType] += l.days;
        }
    });

    return {
        Casual: { total: LEAVE_QUOTAS.Casual, used: used.Casual, remaining: Math.max(0, LEAVE_QUOTAS.Casual - used.Casual) },
        Sick: { total: LEAVE_QUOTAS.Sick, used: used.Sick, remaining: Math.max(0, LEAVE_QUOTAS.Sick - used.Sick) },
        Earned: { total: LEAVE_QUOTAS.Earned, used: used.Earned, remaining: Math.max(0, LEAVE_QUOTAS.Earned - used.Earned) }
    };
};

// Get leave balance
router.get("/balance", verifyToken, async (req, res) => {
    try {
        const targetEmployee = req.user.role === "Admin/HR" && req.query.employeeId
            ? req.query.employeeId
            : req.user.employee;

        if (!targetEmployee) {
            return res.status(400).json({ message: "No employee profile found" });
        }

        const balance = await calculateLeaveBalance(targetEmployee);

        return res.status(200).json({
            message: "Leave balance fetched",
            balance
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Apply for leave
router.post("/", verifyToken, async (req, res) => {
    try {
        if (!req.user.employee) {
            return res.status(400).json({ message: "No employee profile linked to this account" });
        }

        const { leaveType, startDate, endDate, reason } = req.body;

        if (!leaveType || !startDate || !endDate || !reason) {
            return res.status(400).json({ message: "Leave type, start date, end date, and reason are required" });
        }

        if (!["Casual", "Sick", "Earned"].includes(leaveType)) {
            return res.status(400).json({ message: "Invalid leave type" });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        if (end < start) {
            return res.status(400).json({ message: "End date cannot be before start date" });
        }

        const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const balance = await calculateLeaveBalance(req.user.employee);

        if (days > balance[leaveType].remaining) {
            return res.status(400).json({
                message: `Insufficient ${leaveType} leave balance (${balance[leaveType].remaining} days remaining)`
            });
        }

        const leave = await Leave.create({
            employee: req.user.employee,
            leaveType,
            startDate: start,
            endDate: end,
            days,
            reason: reason.trim(),
            status: "Pending"
        });

        // Notify Admin/HR and department manager
        const emp = await Employee.findById(req.user.employee).populate("department");
        const adminUsers = await User.find({ role: "Admin/HR" }).select("_id");
        const recipientIds = new Set(adminUsers.map((u) => String(u._id)));

        if (emp && emp.department && emp.department.manager) {
            const managerEmp = await Employee.findById(emp.department.manager);
            if (managerEmp && managerEmp.user) {
                recipientIds.add(String(managerEmp.user));
            }
        }

        recipientIds.delete(String(req.user._id));
        const notifications = Array.from(recipientIds).map((recipient) => ({
            recipient,
            message: `${emp ? emp.name : req.user.name} applied for ${days} day(s) of ${leaveType} leave`
        }));
        if (notifications.length > 0) {
            await Notification.insertMany(notifications);
        }

        const populated = await Leave.findById(leave._id).populate("employee", "employeeId name designation");

        return res.status(201).json({
            message: "Leave request submitted successfully",
            leave: populated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// View leave history
router.get("/", verifyToken, async (req, res) => {
    try {
        const filter = {};

        if (req.user.role === "Employee") {
            filter.employee = req.user.employee;
        } else if (req.user.role === "Manager") {
            const managedDepts = await Department.find({ manager: req.user.employee }).select("_id");
            const deptIds = managedDepts.map((d) => d._id);
            const teamEmployees = await Employee.find({
                $or: [{ department: { $in: deptIds } }, { _id: req.user.employee }]
            }).select("_id");
            filter.employee = { $in: teamEmployees.map((e) => e._id) };
        }

        const leaves = await Leave.find(filter)
            .populate({
                path: "employee",
                select: "employeeId name designation department",
                populate: { path: "department", select: "name" }
            })
            .populate("reviewedBy", "name role")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Leaves fetched successfully",
            leaves
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Approve or reject leave request
router.put("/:id/status", verifyToken, authorizeRoles("Admin/HR", "Manager"), async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({ message: "Status must be Approved or Rejected" });
        }

        const leave = await Leave.findById(req.params.id).populate("employee");
        if (!leave) {
            return res.status(404).json({ message: "Leave request not found" });
        }

        if (req.user.role === "Manager") {
            if (String(leave.employee._id) === String(req.user.employee)) {
                return res.status(403).json({ message: "Managers cannot approve their own leave request" });
            }
            const managedDepts = await Department.find({ manager: req.user.employee }).select("_id");
            const deptIds = managedDepts.map((d) => String(d._id));
            if (!leave.employee.department || !deptIds.includes(String(leave.employee.department))) {
                return res.status(403).json({ message: "Forbidden: employee is not in your managed department" });
            }
        }

        leave.status = status;
        leave.reviewedBy = req.user._id;
        await leave.save();

        if (leave.employee && leave.employee.user) {
            await Notification.create({
                recipient: leave.employee.user,
                message: `Your ${leave.leaveType} leave request (${leave.days} day(s)) was ${status}`
            });
        }

        const updated = await Leave.findById(leave._id)
            .populate("employee", "employeeId name designation")
            .populate("reviewedBy", "name role");

        return res.status(200).json({
            message: `Leave request ${status.toLowerCase()}`,
            leave: updated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
