import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const Payroll = () => {
    const { user } = useAuth();
    const isAdmin = user?.role === "Admin/HR";
    const now = new Date();

    const [payrolls, setPayrolls] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedSlip, setSelectedSlip] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        employee: "",
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        basicSalary: "",
        allowances: 0,
        deductions: 0
    });

    const fetchPayrolls = async () => {
        try {
            const res = await api.get("/payroll");
            setPayrolls(res.data.payrolls || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load payroll records");
        }
    };

    const fetchEmployees = async () => {
        if (!isAdmin) return;
        try {
            const res = await api.get("/employees");
            setEmployees(res.data.employees || []);
        } catch (err) {
            console.log("error:", err.message);
        }
    };

    useEffect(() => {
        fetchPayrolls();
        fetchEmployees();
    }, []);

    const handleEmployeeChange = (empId) => {
        const emp = employees.find((e) => e._id === empId);
        setFormData({
            ...formData,
            employee: empId,
            basicSalary: emp ? emp.salary : ""
        });
    };

    const handleGenerate = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");
        try {
            const res = await api.post("/payroll", formData);
            setMessage(res.data.message);
            setFormData({
                employee: "",
                month: now.getMonth() + 1,
                year: now.getFullYear(),
                basicSalary: "",
                allowances: 0,
                deductions: 0
            });
            fetchPayrolls();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to generate payroll");
        }
    };

    const handleMarkPaid = async (id) => {
        setMessage("");
        setError("");
        try {
            const res = await api.put(`/payroll/${id}`, { status: "Paid" });
            setMessage(res.data.message);
            fetchPayrolls();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update payroll");
        }
    };

    const previewNetPay = Math.max(
        0,
        Number(formData.basicSalary || 0) + Number(formData.allowances || 0) - Number(formData.deductions || 0)
    );

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900">Payroll Management</h2>
                <p className="text-sm text-slate-500">Define salary components, generate salary slips, and view payroll history</p>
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

            {/* Admin Salary Definition & Slip Generation Form */}
            {isAdmin && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-base font-semibold text-slate-800 mb-4">Generate Monthly Salary Slip</h3>
                    <form onSubmit={handleGenerate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Employee</label>
                            <select
                                required
                                value={formData.employee}
                                onChange={(e) => handleEmployeeChange(e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            >
                                <option value="">Select Employee</option>
                                {employees.map((emp) => (
                                    <option key={emp._id} value={emp._id}>
                                        {emp.name} ({emp.employeeId})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Month</label>
                                <select
                                    value={formData.month}
                                    onChange={(e) => setFormData({ ...formData, month: Number(e.target.value) })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                >
                                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                                        <option key={m} value={m}>
                                            {m}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                                <input
                                    type="number"
                                    required
                                    value={formData.year}
                                    onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Basic Salary</label>
                            <input
                                type="number"
                                required
                                min="0"
                                value={formData.basicSalary}
                                onChange={(e) => setFormData({ ...formData, basicSalary: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Allowances</label>
                            <input
                                type="number"
                                min="0"
                                value={formData.allowances}
                                onChange={(e) => setFormData({ ...formData, allowances: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Deductions</label>
                            <input
                                type="number"
                                min="0"
                                value={formData.deductions}
                                onChange={(e) => setFormData({ ...formData, deductions: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                            />
                        </div>

                        <div className="flex items-end justify-between gap-3">
                            <div>
                                <p className="text-xs text-slate-500">Calculated Net Pay</p>
                                <p className="text-lg font-bold text-blue-700">₹{previewNetPay.toLocaleString()}</p>
                            </div>
                            <button
                                type="submit"
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
                            >
                                Generate Slip
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Payroll History Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                <div className="px-5 py-3.5 border-b border-slate-200">
                    <h3 className="text-base font-semibold text-slate-800">Payroll History</h3>
                </div>
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                            <th className="py-3 px-4">Employee</th>
                            <th className="py-3 px-4">Pay Period</th>
                            <th className="py-3 px-4">Basic Salary</th>
                            <th className="py-3 px-4">Allowances</th>
                            <th className="py-3 px-4">Deductions</th>
                            <th className="py-3 px-4">Net Pay</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {payrolls.length === 0 ? (
                            <tr>
                                <td colSpan="8" className="py-6 text-center text-slate-500">
                                    No payroll records found.
                                </td>
                            </tr>
                        ) : (
                            payrolls.map((p) => (
                                <tr key={p._id}>
                                    <td className="py-3 px-4 font-medium">
                                        {p.employee?.name} ({p.employee?.employeeId})
                                    </td>
                                    <td className="py-3 px-4">
                                        {p.month}/{p.year}
                                    </td>
                                    <td className="py-3 px-4">₹{p.basicSalary?.toLocaleString()}</td>
                                    <td className="py-3 px-4 text-emerald-700">+₹{p.allowances?.toLocaleString()}</td>
                                    <td className="py-3 px-4 text-red-700">-₹{p.deductions?.toLocaleString()}</td>
                                    <td className="py-3 px-4 font-bold text-slate-900">
                                        ₹{p.netPay?.toLocaleString()}
                                    </td>
                                    <td className="py-3 px-4">
                                        <span
                                            className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                                                p.status === "Paid"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-amber-50 text-amber-700"
                                            }`}
                                        >
                                            {p.status}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedSlip(p)}
                                            className="px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded"
                                        >
                                            Salary Slip
                                        </button>
                                        {isAdmin && p.status !== "Paid" && (
                                            <button
                                                type="button"
                                                onClick={() => handleMarkPaid(p._id)}
                                                className="px-2.5 py-1 text-xs font-medium text-emerald-600 hover:bg-emerald-50 rounded"
                                            >
                                                Mark Paid
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Salary Slip Modal */}
            {selectedSlip && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-40">
                    <div className="bg-white rounded-xl max-w-md w-full p-6 border border-slate-200">
                        <div className="border-b border-slate-200 pb-4">
                            <h3 className="text-lg font-bold text-slate-900">Monthly Salary Slip</h3>
                            <p className="text-xs text-slate-500">
                                Pay Period: {selectedSlip.month}/{selectedSlip.year}
                            </p>
                        </div>

                        <div className="mt-4 space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Employee Name</span>
                                <span className="font-medium">{selectedSlip.employee?.name}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Employee ID</span>
                                <span className="font-medium">{selectedSlip.employee?.employeeId}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Designation</span>
                                <span className="font-medium">{selectedSlip.employee?.designation}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Department</span>
                                <span className="font-medium">
                                    {selectedSlip.employee?.department?.name || "Unassigned"}
                                </span>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-200 space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-600">Basic Salary</span>
                                <span>₹{selectedSlip.basicSalary?.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-emerald-700">
                                <span>Allowances</span>
                                <span>+₹{selectedSlip.allowances?.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-red-700">
                                <span>Deductions</span>
                                <span>-₹{selectedSlip.deductions?.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-bold text-slate-900">
                                <span>Net Pay</span>
                                <span>₹{selectedSlip.netPay?.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg"
                            >
                                Print Slip
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedSlip(null)}
                                className="px-4 py-2 text-sm bg-slate-800 text-white rounded-lg"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Payroll;
