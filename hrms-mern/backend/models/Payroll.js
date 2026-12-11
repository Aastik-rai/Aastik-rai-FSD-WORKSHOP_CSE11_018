import mongoose from "mongoose";

const payrollSchema = new mongoose.Schema(
    {
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },
        month: {
            type: Number,
            required: true,
            min: 1,
            max: 12
        },
        year: {
            type: Number,
            required: true
        },
        basicSalary: {
            type: Number,
            required: true,
            min: 0
        },
        allowances: {
            type: Number,
            default: 0,
            min: 0
        },
        deductions: {
            type: Number,
            default: 0,
            min: 0
        },
        netPay: {
            type: Number,
            required: true,
            min: 0
        },
        status: {
            type: String,
            enum: ["Generated", "Paid"],
            default: "Generated"
        },
        paidAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

const Payroll = mongoose.model("Payroll", payrollSchema);
export default Payroll;
