import { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const Layout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [showNotifs, setShowNotifs] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const fetchNotifications = async () => {
        try {
            const res = await api.get("/notifications");
            setNotifications(res.data.notifications || []);
        } catch (err) {
            console.log("error:", err.message);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const handleMarkRead = async (id) => {
        try {
            await api.put(`/notifications/${id}/read`);
            setNotifications((prev) =>
                prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
            );
        } catch (err) {
            console.log("error:", err.message);
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    const navItems = [
        { to: "/dashboard", label: "Dashboard" },
        { to: "/employees", label: user?.role === "Employee" ? "My Profile" : "Employees" },
        { to: "/departments", label: "Departments" },
        { to: "/attendance", label: "Attendance" },
        { to: "/leaves", label: "Leave Management" },
        { to: "/payroll", label: "Payroll" }
    ];

    return (
        <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
            {/* Sidebar */}
            <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0">
                <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-white">HRMS Portal</h1>
                        <p className="text-xs text-slate-400 mt-0.5">Human Resource System</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setMenuOpen(!menuOpen)}
                        className="md:hidden px-2.5 py-1.5 rounded bg-slate-800 text-sm"
                    >
                        Menu
                    </button>
                </div>

                <nav className={`${menuOpen ? "block" : "hidden"} md:block flex-1 p-4 space-y-1`}>
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setMenuOpen(false)}
                            className={({ isActive }) =>
                                `block px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                                    isActive
                                        ? "bg-blue-600 text-white"
                                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                                }`
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="hidden md:block p-4 border-t border-slate-800 text-xs text-slate-400">
                    Signed in as <span className="text-white font-medium">{user?.role}</span>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-slate-700">
                            Welcome, {user?.name}
                        </span>
                        <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            {user?.role}
                        </span>
                    </div>

                    <div className="flex items-center gap-4 relative">
                        <button
                            type="button"
                            onClick={() => setShowNotifs(!showNotifs)}
                            className="relative px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-lg"
                        >
                            Notifications
                            {unreadCount > 0 && (
                                <span className="ml-1.5 px-1.5 py-0.5 text-xs bg-red-600 text-white rounded-full">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        {showNotifs && (
                            <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-30 p-3">
                                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                                    <span className="text-sm font-semibold text-slate-800">Notifications</span>
                                    <button
                                        type="button"
                                        onClick={() => setShowNotifs(false)}
                                        className="text-xs text-slate-500 hover:text-slate-700"
                                    >
                                        Close
                                    </button>
                                </div>
                                {notifications.length === 0 ? (
                                    <p className="text-xs text-slate-500 py-3 text-center">No notifications</p>
                                ) : (
                                    <div className="max-h-64 overflow-y-auto space-y-2">
                                        {notifications.map((n) => (
                                            <div
                                                key={n._id}
                                                onClick={() => !n.isRead && handleMarkRead(n._id)}
                                                className={`p-2.5 rounded-lg text-xs cursor-pointer border ${
                                                    n.isRead
                                                        ? "bg-slate-50 border-slate-100 text-slate-500"
                                                        : "bg-blue-50 border-blue-200 text-slate-800"
                                                }`}
                                            >
                                                <p>{n.message}</p>
                                                <p className="text-[11px] text-slate-400 mt-1">
                                                    {new Date(n.createdAt).toLocaleString()}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="px-3.5 py-1.5 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-lg"
                        >
                            Logout
                        </button>
                    </div>
                </header>

                <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
