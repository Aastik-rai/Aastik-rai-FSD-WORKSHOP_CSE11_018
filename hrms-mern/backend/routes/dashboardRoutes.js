import express from "express";
import Employee from "../models/Employee.js";
import Department from "../models/Department.js";
import Attendance from "../models/Attendance.js";
import Leave from "../models/Leave.js";
import Payroll from "../models/Payroll.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

const formatDate = (dateObj) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

// Dashboard analytics and summary
router.get("/stats", verifyToken, async (req, res) => {
    try {
        const now = new Date();
        const today = formatDate(now);
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        const totalEmployees = await Employee.countDocuments();
        const activeEmployees = await Employee.countDocuments({ status: "Active" });

        const departments = await Department.find().select("name");
        const deptCountsRaw = await Employee.aggregate([
            { $group: { _id: "$department", count: { $sum: 1 } } }
        ]);

        const deptMap = {};
        departments.forEach((d) => {
            deptMap[String(d._id)] = d.name;
        });

        const departmentWiseCount = deptCountsRaw.map((item) => ({
            department: item._id ? (deptMap[String(item._id)] || "Unknown") : "Unassigned",
            count: item.count
        }));

        const todayAttendance = await Attendance.find({ date: today });
        const presentToday = todayAttendance.filter((a) => a.status === "Present").length;
        const halfDayToday = todayAttendance.filter((a) => a.status === "Half-Day").length;
        const absentToday = Math.max(0, activeEmployees - (presentToday + halfDayToday));

        const pendingLeaves = await Leave.countDocuments({ status: "Pending" });
        const approvedLeaves = await Leave.countDocuments({ status: "Approved" });
        const rejectedLeaves = await Leave.countDocuments({ status: "Rejected" });

        const monthlyPayrolls = await Payroll.find({ month: currentMonth, year: currentYear });
        const monthlyPayrollSummary = {
            month: currentMonth,
            year: currentYear,
            recordCount: monthlyPayrolls.length,
            totalBasic: monthlyPayrolls.reduce((s, p) => s + p.basicSalary, 0),
            totalAllowances: monthlyPayrolls.reduce((s, p) => s + p.allowances, 0),
            totalDeductions: monthlyPayrolls.reduce((s, p) => s + p.deductions, 0),
            totalNetPay: monthlyPayrolls.reduce((s, p) => s + p.netPay, 0)
        };

        // Last 7 days attendance trend
        const last7Dates = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            last7Dates.push(formatDate(d));
        }
        const recentAttendance = await Attendance.find({ date: { $in: last7Dates } });
        const attendanceTrend = last7Dates.map((d) => {
            const dayRecords = recentAttendance.filter((r) => r.date === d);
            return {
                date: d,
                present: dayRecords.filter((r) => r.status === "Present" || r.status === "Half-Day").length
            };
        });

        let myStats = null;
        if (req.user.employee) {
            const myTodayAttendance = await Attendance.findOne({
                employee: req.user.employee,
                date: today
            });
            const myPendingLeaves = await Leave.countDocuments({
                employee: req.user.employee,
                status: "Pending"
            });
            const myLatestPayroll = await Payroll.findOne({ employee: req.user.employee })
                .sort({ year: -1, month: -1 });
            myStats = {
                myTodayAttendance,
                myPendingLeaves,
                myLatestPayroll
            };
        }

        return res.status(200).json({
            message: "Dashboard stats fetched",
            stats: {
                totalEmployees,
                activeEmployees,
                departmentWiseCount,
                presentToday,
                halfDayToday,
                absentToday,
                pendingLeaves,
                leaveStats: {
                    pending: pendingLeaves,
                    approved: approvedLeaves,
                    rejected: rejectedLeaves
                },
                monthlyPayrollSummary,
                attendanceTrend,
                myStats
            }
        });
    } catch (err) {
        console.log("error:", err.message);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
