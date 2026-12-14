import express from "express";
import Attendance from "../models/Attendance.js";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

// Check in
router.post("/checkin", verifyToken, async (req, res) => {
    try {
        if (!req.user.employee) {
            return res.status(400).json({ message: "No employee profile linked to this account" });
        }

        const today = getTodayDateString();
        const existing = await Attendance.findOne({
            employee: req.user.employee,
            date: today
        });

        if (existing) {
            return res.status(400).json({ message: "Already checked in today" });
        }

        const record = await Attendance.create({
            employee: req.user.employee,
            date: today,
            checkIn: new Date(),
            status: "Present"
        });

        return res.status(201).json({
            message: "Checked in successfully",
            attendance: record
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Check out
router.post("/checkout", verifyToken, async (req, res) => {
    try {
        if (!req.user.employee) {
            return res.status(400).json({ message: "No employee profile linked to this account" });
        }

        const today = getTodayDateString();
        const record = await Attendance.findOne({
            employee: req.user.employee,
            date: today
        });

        if (!record) {
            return res.status(400).json({ message: "Please check in first" });
        }

        if (record.checkOut) {
            return res.status(400).json({ message: "Already checked out today" });
        }

        const checkOutTime = new Date();
        const diffMs = checkOutTime.getTime() - new Date(record.checkIn).getTime();
        const hours = Number((diffMs / (1000 * 60 * 60)).toFixed(2));

        record.checkOut = checkOutTime;
        record.workingHours = hours;
        record.status = hours < 4 ? "Half-Day" : "Present";
        await record.save();

        return res.status(200).json({
            message: "Checked out successfully",
            attendance: record
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Display attendance history
router.get("/", verifyToken, async (req, res) => {
    try {
        const { employee, date, month, year } = req.query;
        const filter = {};

        if (req.user.role === "Employee") {
            filter.employee = req.user.employee;
        } else if (req.user.role === "Manager") {
            const managedDepts = await Department.find({ manager: req.user.employee }).select("_id");
            const deptIds = managedDepts.map((d) => d._id);
            const teamEmployees = await Employee.find({
                $or: [{ department: { $in: deptIds } }, { _id: req.user.employee }]
            }).select("_id");
            const teamIds = teamEmployees.map((e) => e._id);
            filter.employee = employee && teamIds.some((id) => String(id) === employee)
                ? employee
                : { $in: teamIds };
        } else if (employee) {
            filter.employee = employee;
        }

        if (date) {
            filter.date = date;
        } else if (month && year) {
            const paddedMonth = String(month).padStart(2, "0");
            filter.date = { $regex: `^${year}-${paddedMonth}` };
        }

        const records = await Attendance.find(filter)
            .populate("employee", "employeeId name designation")
            .sort({ date: -1, createdAt: -1 });

        return res.status(200).json({
            message: "Attendance records fetched",
            attendance: records
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// Generate monthly attendance report
router.get("/report", verifyToken, async (req, res) => {
    try {
        const now = new Date();
        const month = Number(req.query.month) || now.getMonth() + 1;
        const year = Number(req.query.year) || now.getFullYear();
        const paddedMonth = String(month).padStart(2, "0");
        const prefix = `^${year}-${paddedMonth}`;

        const empFilter = {};
        if (req.user.role === "Employee") {
            empFilter._id = req.user.employee;
        } else if (req.user.role === "Manager") {
            const managedDepts = await Department.find({ manager: req.user.employee }).select("_id");
            const deptIds = managedDepts.map((d) => d._id);
            empFilter.$or = [{ department: { $in: deptIds } }, { _id: req.user.employee }];
        }

        const employees = await Employee.find(empFilter).populate("department", "name");
        const empIds = employees.map((e) => e._id);

        const records = await Attendance.find({
            employee: { $in: empIds },
            date: { $regex: prefix }
        });

        const report = employees.map((emp) => {
            const empRecords = records.filter((r) => String(r.employee) === String(emp._id));
            const presentDays = empRecords.filter((r) => r.status === "Present").length;
            const halfDays = empRecords.filter((r) => r.status === "Half-Day").length;
            const absentDays = empRecords.filter((r) => r.status === "Absent").length;
            const totalHours = Number(
                empRecords.reduce((sum, r) => sum + (r.workingHours || 0), 0).toFixed(2)
            );

            return {
                employeeId: emp.employeeId,
                name: emp.name,
                department: emp.department ? emp.department.name : "Unassigned",
                presentDays,
                halfDays,
                absentDays,
                totalHours
            };
        });

        return res.status(200).json({
            message: "Monthly attendance report generated",
            month,
            year,
            report
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
