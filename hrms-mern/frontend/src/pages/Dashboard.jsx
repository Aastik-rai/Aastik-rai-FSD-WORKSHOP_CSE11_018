import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStats = async () => {
            try {
                const res = await api.get("/dashboard/stats");
                setStats(res.data.stats);
            } catch (err) {
                console.log("error:", err.message);
            } finally {
                setLoading(false);
            }
        };
        loadStats();
    }, []);

    if (loading) {
        return <p className="text-sm text-slate-500">Loading dashboard...</p>;
    }

    if (!stats) {
        return <p className="text-sm text-red-600">Failed to load dashboard data.</p>;
    }

    const maxDeptCount = Math.max(1, ...stats.departmentWiseCount.map((d) => d.count));
    const maxTrendCount = Math.max(1, ...stats.attendanceTrend.map((t) => t.present));
    const totalLeaveCount = Math.max(
        1,
        stats.leaveStats.pending + stats.leaveStats.approved + stats.leaveStats.rejected
    );

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900">Dashboard & Reports</h2>
                <p className="text-sm text-slate-500">Overview of employees, attendance, leaves, and payroll</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-medium text-slate-500 uppercase">Total Employees</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">{stats.totalEmployees}</p>
                    <p className="text-xs text-emerald-600 mt-1">{stats.activeEmployees} Active</p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-medium text-slate-500 uppercase">Attendance Today</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">
                        {stats.presentToday + stats.halfDayToday}
                        <span className="text-sm font-normal text-slate-500"> / {stats.activeEmployees}</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        Present: {stats.presentToday} | Absent: {stats.absentToday}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-medium text-slate-500 uppercase">Pending Leave Requests</p>
                    <p className="text-3xl font-bold text-amber-600 mt-2">{stats.pendingLeaves}</p>
                    <p className="text-xs text-slate-500 mt-1">
                        Approved: {stats.leaveStats.approved} | Rejected: {stats.leaveStats.rejected}
                    </p>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-medium text-slate-500 uppercase">
                        Monthly Payroll ({stats.monthlyPayrollSummary.month}/{stats.monthlyPayrollSummary.year})
                    </p>
                    <p className="text-3xl font-bold text-blue-600 mt-2">
                        ₹{stats.monthlyPayrollSummary.totalNetPay.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {stats.monthlyPayrollSummary.recordCount} slip(s) generated
                    </p>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Department-wise Employee Count Chart */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-base font-semibold text-slate-800 mb-4">Department-wise Employee Count</h3>
                    {stats.departmentWiseCount.length === 0 ? (
                        <p className="text-sm text-slate-500">No employees assigned yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {stats.departmentWiseCount.map((item) => (
                                <div key={item.department}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="font-medium text-slate-700">{item.department}</span>
                                        <span className="text-slate-600">{item.count}</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-3">
                                        <div
                                            className="bg-blue-600 h-3 rounded-full"
                                            style={{ width: `${(item.count / maxDeptCount) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* 7-Day Attendance Statistics Chart */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-base font-semibold text-slate-800 mb-4">Attendance Trend (Last 7 Days)</h3>
                    <div className="flex items-end justify-between gap-2 h-44 pt-4">
                        {stats.attendanceTrend.map((day) => {
                            const heightPercent = Math.round((day.present / maxTrendCount) * 100);
                            return (
                                <div key={day.date} className="flex-1 flex flex-col items-center h-full justify-end">
                                    <span className="text-xs font-medium text-slate-600 mb-1">{day.present}</span>
                                    <div className="w-full max-w-[36px] bg-slate-100 rounded-t-md h-32 flex items-end">
                                        <div
                                            className="w-full bg-emerald-500 rounded-t-md transition-all"
                                            style={{ height: `${heightPercent}%` }}
                                        />
                                    </div>
                                    <span className="text-[11px] text-slate-500 mt-2">{day.date.slice(5)}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Monthly Payroll Summary & Leave Statistics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-base font-semibold text-slate-800 mb-4">Monthly Payroll Breakdown</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-slate-500 text-xs">Basic Salary Total</p>
                            <p className="text-lg font-semibold text-slate-800 mt-1">
                                ₹{stats.monthlyPayrollSummary.totalBasic.toLocaleString()}
                            </p>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-slate-500 text-xs">Allowances Total</p>
                            <p className="text-lg font-semibold text-emerald-600 mt-1">
                                +₹{stats.monthlyPayrollSummary.totalAllowances.toLocaleString()}
                            </p>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-slate-500 text-xs">Deductions Total</p>
                            <p className="text-lg font-semibold text-red-600 mt-1">
                                -₹{stats.monthlyPayrollSummary.totalDeductions.toLocaleString()}
                            </p>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-lg">
                            <p className="text-blue-700 text-xs">Net Pay Total</p>
                            <p className="text-lg font-bold text-blue-800 mt-1">
                                ₹{stats.monthlyPayrollSummary.totalNetPay.toLocaleString()}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-base font-semibold text-slate-800 mb-4">
                        {user?.role === "Employee" ? "My Status & Leave Summary" : "Leave Request Statistics"}
                    </h3>
                    <div className="space-y-3">
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-700">Approved</span>
                                <span className="font-medium text-emerald-600">{stats.leaveStats.approved}</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2.5">
                                <div
                                    className="bg-emerald-500 h-2.5 rounded-full"
                                    style={{ width: `${(stats.leaveStats.approved / totalLeaveCount) * 100}%` }}
                                />
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-700">Pending</span>
                                <span className="font-medium text-amber-600">{stats.leaveStats.pending}</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2.5">
                                <div
                                    className="bg-amber-500 h-2.5 rounded-full"
                                    style={{ width: `${(stats.leaveStats.pending / totalLeaveCount) * 100}%` }}
                                />
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-700">Rejected</span>
                                <span className="font-medium text-red-600">{stats.leaveStats.rejected}</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2.5">
                                <div
                                    className="bg-red-500 h-2.5 rounded-full"
                                    style={{ width: `${(stats.leaveStats.rejected / totalLeaveCount) * 100}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {stats.myStats && (
                        <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap gap-4">
                            <span>
                                My Attendance Today:{" "}
                                <strong>{stats.myStats.myTodayAttendance ? stats.myStats.myTodayAttendance.status : "Not Checked In"}</strong>
                            </span>
                            <span>
                                My Pending Leaves: <strong>{stats.myStats.myPendingLeaves}</strong>
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
