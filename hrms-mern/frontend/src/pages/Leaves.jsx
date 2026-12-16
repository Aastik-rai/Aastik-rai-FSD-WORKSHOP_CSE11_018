import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const Leaves = () => {
    const { user } = useAuth();
    const canReview = user?.role === "Admin/HR" || user?.role === "Manager";

    const [leaves, setLeaves] = useState([]);
    const [balance, setBalance] = useState(null);
    const [formData, setFormData] = useState({
        leaveType: "Casual",
        startDate: "",
        endDate: "",
        reason: ""
    });
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const fetchLeaves = async () => {
        try {
            const [leavesRes, balanceRes] = await Promise.all([
                api.get("/leaves"),
                api.get("/leaves/balance")
            ]);
            setLeaves(leavesRes.data.leaves || []);
            setBalance(balanceRes.data.balance || null);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load leave records");
        }
    };

    useEffect(() => {
        fetchLeaves();
    }, []);

    const handleApply = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");
        try {
            const res = await api.post("/leaves", formData);
            setMessage(res.data.message);
            setFormData({ leaveType: "Casual", startDate: "", endDate: "", reason: "" });
            fetchLeaves();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit leave request");
        }
    };

    const handleStatusUpdate = async (id, status) => {
        setMessage("");
        setError("");
        try {
            const res = await api.put(`/leaves/${id}/status`, { status });
            setMessage(res.data.message);
            fetchLeaves();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update leave status");
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900">Leave Management</h2>
                <p className="text-sm text-slate-500">Apply for leave, track balance, and review requests</p>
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

            {/* Leave Balance Cards */}
            {balance && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {["Casual", "Sick", "Earned"].map((type) => (
                        <div key={type} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                            <p className="text-xs font-medium text-slate-500 uppercase">{type} Leave</p>
                            <p className="text-2xl font-bold text-slate-900 mt-1">
                                {balance[type].remaining} <span className="text-sm font-normal text-slate-500">remaining</span>
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                                Used: {balance[type].used} / Total: {balance[type].total}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {/* Apply Leave Form */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="text-base font-semibold text-slate-800 mb-4">Apply for Leave</h3>
                <form onSubmit={handleApply} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Leave Type</label>
                        <select
                            value={formData.leaveType}
                            onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        >
                            <option value="Casual">Casual</option>
                            <option value="Sick">Sick</option>
                            <option value="Earned">Earned</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                        <input
                            type="date"
                            required
                            value={formData.startDate}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
                        <input
                            type="date"
                            required
                            value={formData.endDate}
                            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
                        <input
                            type="text"
                            required
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                            placeholder="Brief reason"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                    </div>

                    <div className="md:col-span-4 flex justify-end">
                        <button
                            type="submit"
                            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
                        >
                            Submit Request
                        </button>
                    </div>
                </form>
            </div>

            {/* Leave History & Approval Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-slate-200">
                    <h3 className="text-base font-semibold text-slate-800">Leave Requests & History</h3>
                </div>
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                            <th className="py-3 px-4">Employee</th>
                            <th className="py-3 px-4">Type</th>
                            <th className="py-3 px-4">Dates</th>
                            <th className="py-3 px-4">Days</th>
                            <th className="py-3 px-4">Reason</th>
                            <th className="py-3 px-4">Status</th>
                            {canReview && <th className="py-3 px-4 text-right">Action</th>}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {leaves.length === 0 ? (
                            <tr>
                                <td colSpan={canReview ? 7 : 6} className="py-6 text-center text-slate-500">
                                    No leave requests found.
                                </td>
                            </tr>
                        ) : (
                            leaves.map((leave) => {
                                const isOwnLeave =
                                    String(leave.employee?._id) === String(user?.employee?._id || user?.employee);
                                return (
                                    <tr key={leave._id}>
                                        <td className="py-3 px-4 font-medium">
                                            {leave.employee?.name} ({leave.employee?.employeeId})
                                        </td>
                                        <td className="py-3 px-4">{leave.leaveType}</td>
                                        <td className="py-3 px-4">
                                            {new Date(leave.startDate).toLocaleDateString()} -{" "}
                                            {new Date(leave.endDate).toLocaleDateString()}
                                        </td>
                                        <td className="py-3 px-4">{leave.days}</td>
                                        <td className="py-3 px-4 text-slate-600">{leave.reason}</td>
                                        <td className="py-3 px-4">
                                            <span
                                                className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                                                    leave.status === "Approved"
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : leave.status === "Rejected"
                                                        ? "bg-red-50 text-red-700"
                                                        : "bg-amber-50 text-amber-700"
                                                }`}
                                            >
                                                {leave.status}
                                            </span>
                                        </td>
                                        {canReview && (
                                            <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                                {leave.status === "Pending" &&
                                                !(user.role === "Manager" && isOwnLeave) ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStatusUpdate(leave._id, "Approved")}
                                                            className="px-2.5 py-1 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-700"
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStatusUpdate(leave._id, "Rejected")}
                                                            className="px-2.5 py-1 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700"
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                ) : (
                                                    <span className="text-xs text-slate-400">
                                                        {leave.reviewedBy ? `By ${leave.reviewedBy.name}` : "-"}
                                                    </span>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Leaves;
