import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const Attendance = () => {
    const { user } = useAuth();
    const now = new Date();

    const [records, setRecords] = useState([]);
    const [report, setReport] = useState([]);
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
        now.getDate()
    ).padStart(2, "0")}`;

    const fetchAttendance = async () => {
        try {
            const res = await api.get("/attendance", { params: { month, year } });
            setRecords(res.data.attendance || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load attendance");
        }
    };

    const fetchReport = async () => {
        try {
            const res = await api.get("/attendance/report", { params: { month, year } });
            setReport(res.data.report || []);
        } catch (err) {
            console.log("error:", err.message);
        }
    };

    useEffect(() => {
        fetchAttendance();
        fetchReport();
    }, [month, year]);

    const handleCheckIn = async () => {
        setMessage("");
        setError("");
        try {
            const res = await api.post("/attendance/checkin");
            setMessage(res.data.message);
            fetchAttendance();
            fetchReport();
        } catch (err) {
            setError(err.response?.data?.message || "Check-in failed");
        }
    };

    const handleCheckOut = async () => {
        setMessage("");
        setError("");
        try {
            const res = await api.post("/attendance/checkout");
            setMessage(res.data.message);
            fetchAttendance();
            fetchReport();
        } catch (err) {
            setError(err.response?.data?.message || "Check-out failed");
        }
    };

    const myTodayRecord = records.find(
        (r) => r.date === todayStr && String(r.employee?._id) === String(user?.employee?._id || user?.employee)
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Attendance Management</h2>
                    <p className="text-sm text-slate-500">Mark daily check-in/check-out and view monthly reports</p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handleCheckIn}
                        disabled={Boolean(myTodayRecord)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg disabled:opacity-50"
                    >
                        Check In
                    </button>
                    <button
                        type="button"
                        onClick={handleCheckOut}
                        disabled={!myTodayRecord || Boolean(myTodayRecord?.checkOut)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-50"
                    >
                        Check Out
                    </button>
                </div>
            </div>

            {message && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
                    {message}
                </div>
            )}
            {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Today's Status Card */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-6 text-sm">
                <div>
                    <p className="text-xs text-slate-500">Today&apos;s Date</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{todayStr}</p>
                </div>
                <div>
                    <p className="text-xs text-slate-500">Check-In Time</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                        {myTodayRecord?.checkIn ? new Date(myTodayRecord.checkIn).toLocaleTimeString() : "--"}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-slate-500">Check-Out Time</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                        {myTodayRecord?.checkOut ? new Date(myTodayRecord.checkOut).toLocaleTimeString() : "--"}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-slate-500">Working Hours</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                        {myTodayRecord?.workingHours ? `${myTodayRecord.workingHours} hrs` : "0 hrs"}
                    </p>
                </div>
            </div>

            {/* Month / Year Filter */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-slate-700">Filter Month & Year:</span>
                <select
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>
                            Month {m}
                        </option>
                    ))}
                </select>
                <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-24 px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                />
            </div>

            {/* Attendance History */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-slate-200">
                    <h3 className="text-base font-semibold text-slate-800">Attendance History</h3>
                </div>
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4">Employee</th>
                            <th className="py-3 px-4">Check In</th>
                            <th className="py-3 px-4">Check Out</th>
                            <th className="py-3 px-4">Working Hours</th>
                            <th className="py-3 px-4">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {records.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="py-6 text-center text-slate-500">
                                    No attendance records for selected month.
                                </td>
                            </tr>
                        ) : (
                            records.map((rec) => (
                                <tr key={rec._id}>
                                    <td className="py-3 px-4 font-medium">{rec.date}</td>
                                    <td className="py-3 px-4">
                                        {rec.employee?.name} ({rec.employee?.employeeId})
                                    </td>
                                    <td className="py-3 px-4">
                                        {rec.checkIn ? new Date(rec.checkIn).toLocaleTimeString() : "-"}
                                    </td>
                                    <td className="py-3 px-4">
                                        {rec.checkOut ? new Date(rec.checkOut).toLocaleTimeString() : "-"}
                                    </td>
                                    <td className="py-3 px-4">{rec.workingHours || 0} hrs</td>
                                    <td className="py-3 px-4">
                                        <span
                                            className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                                                rec.status === "Present"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : rec.status === "Half-Day"
                                                    ? "bg-amber-50 text-amber-700"
                                                    : "bg-red-50 text-red-700"
                                            }`}
                                        >
                                            {rec.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Monthly Attendance Report */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-slate-200">
                    <h3 className="text-base font-semibold text-slate-800">
                        Monthly Attendance Report ({month}/{year})
                    </h3>
                </div>
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                            <th className="py-3 px-4">Emp ID</th>
                            <th className="py-3 px-4">Name</th>
                            <th className="py-3 px-4">Department</th>
                            <th className="py-3 px-4">Present Days</th>
                            <th className="py-3 px-4">Half Days</th>
                            <th className="py-3 px-4">Absent Days</th>
                            <th className="py-3 px-4">Total Hours</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {report.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="py-6 text-center text-slate-500">
                                    No report data available.
                                </td>
                            </tr>
                        ) : (
                            report.map((row) => (
                                <tr key={row.employeeId}>
                                    <td className="py-3 px-4 font-medium">{row.employeeId}</td>
                                    <td className="py-3 px-4">{row.name}</td>
                                    <td className="py-3 px-4">{row.department}</td>
                                    <td className="py-3 px-4 text-emerald-700 font-medium">{row.presentDays}</td>
                                    <td className="py-3 px-4 text-amber-700">{row.halfDays}</td>
                                    <td className="py-3 px-4 text-red-700">{row.absentDays}</td>
                                    <td className="py-3 px-4 font-medium">{row.totalHours} hrs</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Attendance;
