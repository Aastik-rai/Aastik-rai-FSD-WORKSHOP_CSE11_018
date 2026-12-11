import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema(
    {
        employeeId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        phone: {
            type: String,
            required: true,
            trim: true
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null
        },
        designation: {
            type: String,
            required: true,
            trim: true
        },
        joiningDate: {
            type: Date,
            required: true,
            default: Date.now
        },
        salary: {
            type: Number,
            required: true,
            min: 0
        },
        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    { timestamps: true }
);

const Employee = mongoose.model("Employee", employeeSchema);
export default Employee;
