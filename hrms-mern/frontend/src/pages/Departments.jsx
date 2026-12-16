import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const Departments = () => {
    const { user } = useAuth();
    const isAdmin = user?.role === "Admin/HR";

    const [departments, setDepartments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedDept, setSelectedDept] = useState(null);
    const [deptEmployees, setDeptEmployees] = useState([]);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({ name: "", description: "", manager: "" });
    const [error, setError] = useState("");

    const fetchDepartments = async () => {
        try {
            const res = await api.get("/departments");
            setDepartments(res.data.departments || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load departments");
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
        fetchDepartments();
        fetchEmployees();
    }, []);

    const handleViewEmployees = async (dept) => {
        try {
            const res = await api.get(`/departments/${dept._id}/employees`);
            setSelectedDept(res.data.department);
            setDeptEmployees(res.data.employees || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load department employees");
        }
    };

    const openCreateModal = () => {
        setEditingId(null);
        setFormData({ name: "", description: "", manager: "" });
        setError("");
        setShowModal(true);
    };

    const openEditModal = (dept) => {
        setEditingId(dept._id);
        setFormData({
            name: dept.name,
            description: dept.description || "",
            manager: dept.manager?._id || ""
        });
        setError("");
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        try {
            if (editingId) {
                await api.put(`/departments/${editingId}`, formData);
            } else {
                await api.post("/departments", formData);
            }
            setShowModal(false);
            fetchDepartments();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save department");
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Department Management</h2>
                    <p className="text-sm text-slate-500">Create departments, assign managers, and view department teams</p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
                    >
                        + Create Department
                    </button>
                )}
            </div>

            {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {departments.map((dept) => (
                    <div key={dept._id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                        <div>
                            <div className="flex items-start justify-between">
                                <h3 className="text-lg font-semibold text-slate-900">{dept.name}</h3>
                                <span className="px-2.5 py-0.5 text-xs font-medium bg-blue-50 text-blue-700 rounded-full">
                                    {dept.employeeCount} Employees
                                </span>
                            </div>
                            <p className="text-sm text-slate-500 mt-1">
                                {dept.description || "No description"}
                            </p>
                            <p className="text-xs text-slate-600 mt-3">
                                Manager:{" "}
                                <span className="font-medium text-slate-800">
                                    {dept.manager ? `${dept.manager.name} (${dept.manager.employeeId})` : "Not Assigned"}
                                </span>
                            </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => handleViewEmployees(dept)}
                                className="text-xs font-medium text-blue-600 hover:underline"
                            >
                                View Employees
                            </button>

                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => openEditModal(dept)}
                                    className="text-xs font-medium text-amber-600 hover:underline"
                                >
                                    Edit / Assign Manager
                                </button>
                            )}
                        </div>
                    </div>
                ))}
                {departments.length === 0 && (
                    <p className="text-sm text-slate-500 col-span-full">No departments created yet.</p>
                )}
            </div>

            {/* Department-wise Employee List */}
            {selectedDept && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-lg font-bold text-slate-900">
                                Employees in {selectedDept.name}
                            </h3>
                            <p className="text-xs text-slate-500">
                                Manager: {selectedDept.manager ? selectedDept.manager.name : "Not Assigned"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSelectedDept(null)}
                            className="text-xs text-slate-500 hover:text-slate-800"
                        >
                            Close
                        </button>
                    </div>

                    {deptEmployees.length === 0 ? (
                        <p className="text-sm text-slate-500">No employees assigned to this department.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                    <tr>
                                        <th className="py-2.5 px-3">Emp ID</th>
                                        <th className="py-2.5 px-3">Name</th>
                                        <th className="py-2.5 px-3">Designation</th>
                                        <th className="py-2.5 px-3">Email</th>
                                        <th className="py-2.5 px-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {deptEmployees.map((emp) => (
                                        <tr key={emp._id}>
                                            <td className="py-2.5 px-3 font-medium">{emp.employeeId}</td>
                                            <td className="py-2.5 px-3">{emp.name}</td>
                                            <td className="py-2.5 px-3">{emp.designation}</td>
                                            <td className="py-2.5 px-3 text-slate-600">{emp.email}</td>
                                            <td className="py-2.5 px-3">{emp.status}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Create / Edit Department Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-40">
                    <div className="bg-white rounded-xl max-w-md w-full p-6">
                        <h3 className="text-lg font-bold text-slate-900">
                            {editingId ? "Update Department" : "Create Department"}
                        </h3>

                        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Department Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g. IT, HR, Finance"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                                <textarea
                                    rows="3"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Assign Manager</label>
                                <select
                                    value={formData.manager}
                                    onChange={(e) => setFormData({ ...formData, manager: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                >
                                    <option value="">None</option>
                                    {employees.map((emp) => (
                                        <option key={emp._id} value={emp._id}>
                                            {emp.name} ({emp.employeeId})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-sm text-slate-600 bg-slate-100 rounded-lg"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Departments;
