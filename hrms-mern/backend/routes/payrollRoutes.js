import express from "express";
import Payroll from "../models/Payroll.js";
import Employee from "../models/Employee.js";
import Notification from "../models/Notification.js";
import { verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// View payroll records
router.get("/", verifyToken, async (req, res) => {
    try {
        const { month, year, employee } = req.query;
        const filter = {};

        if (req.user.role === "Admin/HR") {
            if (employee) filter.employee = employee;
        } else {
            filter.employee = req.user.employee;
        }

        if (month) filter.month = Number(month);
        if (year) filter.year = Number(year);

        const payrolls = await Payroll.find(filter)
            .populate({
                path: "employee",
                select: "employeeId name email designation department",
                populate: { path: "department", select: "name" }
            })
            .sort({ year: -1, month: -1, createdAt: -1 });

        return res.status(200).json({
            message: "Payroll records fetched",
            payrolls
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Get single salary slip
router.get("/:id", verifyToken, async (req, res) => {
    try {
        const payroll = await Payroll.findById(req.params.id).populate({
            path: "employee",
            select: "employeeId name email designation joiningDate department",
            populate: { path: "department", select: "name" }
        });

        if (!payroll) {
            return res.status(404).json({ message: "Payroll record not found" });
        }

        if (req.user.role !== "Admin/HR" && String(payroll.employee._id) !== String(req.user.employee)) {
            return res.status(403).json({ message: "Forbidden: cannot access this salary slip" });
        }

        return res.status(200).json({
            message: "Salary slip fetched",
            payroll
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Define salary & generate monthly payroll (Admin/HR only)
router.post("/", verifyToken, authorizeRoles("Admin/HR"), async (req, res) => {
    try {
        const { employee, month, year, basicSalary, allowances, deductions, status } = req.body;

        if (!employee || !month || !year) {
            return res.status(400).json({ message: "Employee, month, and year are required" });
        }

        const emp = await Employee.findById(employee);
        if (!emp) {
            return res.status(404).json({ message: "Employee not found" });
        }

        const existing = await Payroll.findOne({
            employee,
            month: Number(month),
            year: Number(year)
        });
        if (existing) {
            return res.status(400).json({ message: "Payroll already generated for this employee and month" });
        }

        const basic = basicSalary !== undefined ? Number(basicSalary) : emp.salary;
        const allow = Number(allowances || 0);
        const deduct = Number(deductions || 0);

        if (basic < 0 || allow < 0 || deduct < 0) {
            return res.status(400).json({ message: "Salary, allowances, and deductions cannot be negative" });
        }

        const netPay = Math.max(0, basic + allow - deduct);

        const payroll = await Payroll.create({
            employee,
            month: Number(month),
            year: Number(year),
            basicSalary: basic,
            allowances: allow,
            deductions: deduct,
            netPay,
            status: status === "Paid" ? "Paid" : "Generated",
            paidAt: status === "Paid" ? new Date() : null
        });

        if (emp.user) {
            await Notification.create({
                recipient: emp.user,
                message: `Salary slip generated for ${month}/${year} (Net Pay: ${netPay})`
            });
        }

        const populated = await Payroll.findById(payroll._id).populate({
            path: "employee",
            select: "employeeId name email designation department",
            populate: { path: "department", select: "name" }
        });

        return res.status(201).json({
            message: "Payroll generated successfully",
            payroll: populated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Update payroll record or mark as Paid (Admin/HR only)
router.put("/:id", verifyToken, authorizeRoles("Admin/HR"), async (req, res) => {
    try {
        const { basicSalary, allowances, deductions, status } = req.body;

        const payroll = await Payroll.findById(req.params.id);
        if (!payroll) {
            return res.status(404).json({ message: "Payroll record not found" });
        }

        if (basicSalary !== undefined) payroll.basicSalary = Number(basicSalary);
        if (allowances !== undefined) payroll.allowances = Number(allowances);
        if (deductions !== undefined) payroll.deductions = Number(deductions);

        payroll.netPay = Math.max(0, payroll.basicSalary + payroll.allowances - payroll.deductions);

        if (status && ["Generated", "Paid"].includes(status)) {
            payroll.status = status;
            if (status === "Paid" && !payroll.paidAt) {
                payroll.paidAt = new Date();
            }
        }

        await payroll.save();

        const populated = await Payroll.findById(payroll._id).populate({
            path: "employee",
            select: "employeeId name email designation department",
            populate: { path: "department", select: "name" }
        });

        return res.status(200).json({
            message: "Payroll updated successfully",
            payroll: populated
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
