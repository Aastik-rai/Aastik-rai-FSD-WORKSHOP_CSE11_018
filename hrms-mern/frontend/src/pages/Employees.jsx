import { useState, useEffect } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const initialForm = {
    employeeId: "",
    name: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
    joiningDate: "",
    salary: "",
    status: "Active",
    password: "",
    role: "Employee"
};

const Employees = () => {
    const { user } = useAuth();
    const isAdmin = user?.role === "Admin/HR";

    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [search, setSearch] = useState("");
    const [deptFilter, setDeptFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState(initialForm);
    const [profileEmp, setProfileEmp] = useState(null);

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            const params = {};
            if (search) params.search = search;
            if (deptFilter) params.department = deptFilter;
            if (statusFilter) params.status = statusFilter;

            const res = await api.get("/employees", { params });
            setEmployees(res.data.employees || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to fetch employees");
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        try {
            const res = await api.get("/departments");
            setDepartments(res.data.departments || []);
        } catch (err) {
            console.log("error:", err.message);
        }
    };

    useEffect(() => {
        fetchDepartments();
    }, []);

    useEffect(() => {
        fetchEmployees();
    }, [search, deptFilter, statusFilter]);

    const openAddModal = () => {
        setEditingId(null);
        setFormData({
            ...initialForm,
            joiningDate: new Date().toISOString().split("T")[0]
        });
        setError("");
        setShowModal(true);
    };

    const openEditModal = (emp) => {
        setEditingId(emp._id);
        setFormData({
            employeeId: emp.employeeId,
            name: emp.name,
            email: emp.email,
            phone: emp.phone,
            department: emp.department?._id || "",
            designation: emp.designation,
            joiningDate: emp.joiningDate ? emp.joiningDate.split("T")[0] : "",
            salary: emp.salary,
            status: emp.status,
            password: "",
            role: emp.user?.role || "Employee"
        });
        setError("");
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        try {
            if (editingId) {
                await api.put(`/employees/${editingId}`, formData);
            } else {
                await api.post("/employees", formData);
            }
            setShowModal(false);
            fetchEmployees();
        } catch (err) {
            setError(err.response?.data?.message || "Operation failed");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this employee?")) return;
        try {
            await api.delete(`/employees/${id}`);
            fetchEmployees();
        } catch (err) {
            setError(err.response?.data?.message || "Delete failed");
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">
                        {user?.role === "Employee" ? "My Employee Profile" : "Employee Management"}
                    </h2>
                    <p className="text-sm text-slate-500">View, search, and manage employee records</p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        onClick={openAddModal}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
                    >
                        + Add Employee
                    </button>
                )}
            </div>

            {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Search and Filter Bar */}
            {user?.role !== "Employee" && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name, ID, email, designation..."
                        className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    <select
                        value={deptFilter}
                        onChange={(e) => setDeptFilter(e.target.value)}
                        className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">All Departments</option>
                        {departments.map((d) => (
                            <option key={d._id} value={d._id}>
                                {d.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                    </select>
                </div>
            )}

            {/* Employees Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                            <th className="py-3 px-4 font-semibold">Emp ID</th>
                            <th className="py-3 px-4 font-semibold">Name</th>
                            <th className="py-3 px-4 font-semibold">Department</th>
                            <th className="py-3 px-4 font-semibold">Designation</th>
                            <th className="py-3 px-4 font-semibold">Salary</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr>
                                <td colSpan="7" className="py-6 text-center text-slate-500">
                                    Loading employees...
                                </td>
                            </tr>
                        ) : employees.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="py-6 text-center text-slate-500">
                                    No employee records found.
                                </td>
                            </tr>
                        ) : (
                            employees.map((emp) => (
                                <tr key={emp._id} className="hover:bg-slate-50">
                                    <td className="py-3 px-4 font-medium text-slate-800">{emp.employeeId}</td>
                                    <td className="py-3 px-4">
                                        <div className="font-medium text-slate-900">{emp.name}</div>
                                        <div className="text-xs text-slate-500">{emp.email}</div>
                                    </td>
                                    <td className="py-3 px-4 text-slate-700">
                                        {emp.department?.name || "Unassigned"}
                                    </td>
                                    <td className="py-3 px-4 text-slate-700">{emp.designation}</td>
                                    <td className="py-3 px-4 text-slate-700">₹{emp.salary?.toLocaleString()}</td>
                                    <td className="py-3 px-4">
                                        <span
                                            className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                                                emp.status === "Active"
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-slate-100 text-slate-600"
                                            }`}
                                        >
                                            {emp.status}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => setProfileEmp(emp)}
                                            className="px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded"
                                        >
                                            Profile
                                        </button>
                                        {isAdmin && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(emp)}
                                                    className="px-2.5 py-1 text-xs font-medium text-amber-600 hover:bg-amber-50 rounded"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(emp._id)}
                                                    className="px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded"
                                                >
                                                    Delete
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add / Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-40">
                    <div className="bg-white rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
                        <h3 className="text-lg font-bold text-slate-900">
                            {editingId ? "Update Employee" : "Add New Employee"}
                        </h3>

                        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Employee ID</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.employeeId}
                                        onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                                        placeholder="EMP101"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Rahul Sharma"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                                    <select
                                        value={formData.department}
                                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    >
                                        <option value="">Unassigned</option>
                                        {departments.map((d) => (
                                            <option key={d._id} value={d._id}>
                                                {d.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.designation}
                                        onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                                        placeholder="Software Developer"
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Joining Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.joiningDate}
                                        onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Salary</label>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        value={formData.salary}
                                        onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                                    <select
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                    >
                                        <option value="Employee">Employee</option>
                                        <option value="Manager">Manager</option>
                                        <option value="Admin/HR">Admin/HR</option>
                                    </select>
                                </div>
                                {!editingId && (
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 mb-1">
                                            Login Password (optional)
                                        </label>
                                        <input
                                            type="password"
                                            minLength={6}
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            placeholder="Min 6 chars"
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                        />
                                    </div>
                                )}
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
                                    {editingId ? "Save Changes" : "Add Employee"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Profile Modal */}
            {profileEmp && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-40">
                    <div className="bg-white rounded-xl max-w-md w-full p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">{profileEmp.name}</h3>
                                <p className="text-sm text-slate-500">
                                    {profileEmp.employeeId} • {profileEmp.designation}
                                </p>
                            </div>
                            <span
                                className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                                    profileEmp.status === "Active"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-slate-100 text-slate-600"
                                }`}
                            >
                                {profileEmp.status}
                            </span>
                        </div>

                        <div className="mt-5 space-y-2.5 text-sm border-t border-slate-100 pt-4">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Email</span>
                                <span className="font-medium text-slate-800">{profileEmp.email}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Phone</span>
                                <span className="font-medium text-slate-800">{profileEmp.phone}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Department</span>
                                <span className="font-medium text-slate-800">
                                    {profileEmp.department?.name || "Unassigned"}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Joining Date</span>
                                <span className="font-medium text-slate-800">
                                    {profileEmp.joiningDate
                                        ? new Date(profileEmp.joiningDate).toLocaleDateString()
                                        : "-"}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Salary</span>
                                <span className="font-medium text-slate-800">
                                    ₹{profileEmp.salary?.toLocaleString()}
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setProfileEmp(null)}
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

export default Employees;
