import { useState, useEffect } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Eye, EyeOff, LogIn, Loader2, AlertCircle } from 'lucide-react';

export default function Login({ status }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        return () => {
            reset('password');
        };
    }, []);

    const submit = (e) => {
        e.preventDefault();
        post(route('login'));
    };

    return (
        <div className="min-h-screen relative flex flex-col font-sarabun overflow-hidden bg-slate-900">
            <Head title="เข้าสู่ระบบ" />

            {/* Background */}
            <img
                src="/ict4car_booking/public/images/image.png"
                alt="Background"
                className="absolute inset-0 w-full h-full object-cover z-0"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#1e3a5f]/90 via-[#1e3a5f]/80 to-slate-900/95 z-0 md:bg-gradient-to-r" />

            {/* ── Main content ── */}
            <div className="relative z-10 flex-1 flex flex-col md:flex-row items-center justify-center w-full max-w-7xl mx-auto px-5 py-10 md:px-8 md:py-0 gap-8 md:gap-12">

                {/* ── Left: Branding ── */}
                <div className="flex flex-col items-center md:items-start text-white text-center md:text-left w-full md:flex-1 md:pr-8 gap-5">

                    {/* Logo */}
                    <div className="relative size-24 md:size-36 shrink-0">
                        <img
                            src="/ict4car_booking/public/images/Thailand.png"
                            alt="Logo"
                            className="w-full h-full object-contain drop-shadow-xl"
                        />
                    </div>

                    {/* Title */}
                    <div className="space-y-2">
                        <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight drop-shadow-md">
                            ระบบบริหารจัดการ<br />ยานพาหนะราชการ
                        </h1>
                        <h2 className="text-base md:text-2xl text-slate-200 font-medium drop-shadow-sm">
                            Government Vehicle Management System
                        </h2>
                    </div>

                    {/* Description — hidden on mobile to save space */}
                    <p className="hidden md:block text-sm text-slate-300 leading-relaxed max-w-lg font-light drop-shadow-sm">
                        ระบบบริหารจัดการยานพาหนะราชการ การอนุมัติจัดตารางยานพาหนะรายสัปดาห์
                        บันทึกค่าใช้จ่ายและควบคุมการเบิกจ่ายงบประมาณของส่วนราชการ
                    </p>

                    {/* Feature badges */}
                    <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                        {["การจองรถ", "การอนุมัติ", "บันทึกเดินทาง", "ซ่อมบำรุง", "รายงาน"].map((feature) => (
                            <span
                                key={feature}
                                className="border border-white/30 text-white bg-white/10 px-3 py-1 rounded-full text-xs font-medium backdrop-blur-sm"
                            >
                                {feature}
                            </span>
                        ))}
                    </div>

                    <p className="hidden md:block text-slate-500 text-xs font-medium tracking-wider">เวอร์ชัน 1.0.0</p>
                </div>

                {/* ── Right: Login form ── */}
                <div className="w-full md:w-auto md:min-w-[400px] md:max-w-md">
                    <div className="w-full bg-white/10 backdrop-blur-xl border border-white/20 p-7 md:p-10 rounded-3xl shadow-2xl">

                        <div className="flex w-full flex-col font-sarabun text-white animate-in fade-in zoom-in-95 duration-500">
                            <div className="text-center md:text-left mb-6">
                                <h2 className="text-3xl font-extrabold tracking-tight">เข้าสู่ระบบ</h2>
                                <p className="mt-2 text-sm font-medium text-slate-300">กรุณากรอกข้อมูลเพื่อเข้าใช้งานระบบ</p>
                            </div>

                            <form onSubmit={submit} className="space-y-5">

                                {/* Status & Errors */}
                                {status && (
                                    <div className="rounded-xl border border-emerald-400 bg-emerald-500/20 px-4 py-3 text-sm font-bold text-emerald-100 backdrop-blur-sm">
                                        {status}
                                    </div>
                                )}
                                {(errors.email || errors.password) && (
                                    <div className="rounded-xl border border-rose-400 bg-rose-500/20 px-4 py-3 text-sm font-bold text-rose-100 backdrop-blur-sm flex items-center gap-2">
                                        <AlertCircle className="size-4 shrink-0" />
                                        อีเมลหรือรหัสผ่านไม่ถูกต้อง
                                    </div>
                                )}

                                {/* Email Field */}
                                <div className="space-y-2">
                                    <label htmlFor="email" className="font-bold text-white text-base block">อีเมล</label>
                                    <input
                                        id="email"
                                        type="email"
                                        placeholder="your-email@example.com"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="w-full bg-white/10 focus:bg-white/20 transition-all h-12 rounded-xl text-white placeholder:text-slate-400 border border-white/20 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 px-4 outline-none"
                                        disabled={processing}
                                        required
                                        autoFocus
                                        autoComplete="username"
                                    />
                                </div>

                                {/* Password Field */}
                                <div className="space-y-2">
                                    <label htmlFor="password" className="font-bold text-white text-base block">รหัสผ่าน</label>
                                    <div className="relative">
                                        <input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="กรอกรหัสผ่านของคุณ"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            className="w-full pr-10 bg-white/10 focus:bg-white/20 transition-all h-12 rounded-xl text-white placeholder:text-slate-400 border border-white/20 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 px-4 outline-none"
                                            disabled={processing}
                                            required
                                            autoComplete="current-password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                                            disabled={processing}
                                        >
                                            {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                                        </button>
                                    </div>

                                    {/* ✅ ลิงก์ลืมรหัสผ่าน */}
                                    <div className="flex justify-end pt-1">
                                        <Link
                                            href={route('password.otp.request')}
                                            className="text-sm font-medium text-slate-300 hover:text-blue-400 transition-colors"
                                        >

                                        </Link>
                                    </div>
                                </div>

                                {/* Submit Button */}
                                <div className="space-y-5 pt-2">
                                    <button
                                        type="submit"
                                        className="w-full flex items-center justify-center bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 h-12 text-base font-bold rounded-xl transition-all hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
                                        disabled={processing}
                                    >
                                        {processing ? (
                                            <Loader2 className="mr-2 size-5 animate-spin" />
                                        ) : (
                                            <LogIn className="mr-2 size-5" />
                                        )}
                                        {processing ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
                                    </button>
                                </div>
                            </form>

                        </div>
                    </div>
                </div>

            </div>

            {/* ── Footer ── */}
            <div className="relative z-10 w-full py-3 bg-slate-900/70 backdrop-blur-md text-center border-t border-white/10 px-4">
                <p className="text-slate-400 text-[10px] md:text-xs font-medium leading-relaxed">
                    © 2026 ศูนย์เทคโนโลยีสารสนเทศและการสื่อสารเขต 4 (นครราชสีมา) สงวนลิขสิทธิ์
                    <span className="hidden md:inline"> | ถนนกำแหงสงคราม ตำบลในเมือง อำเภอเมืองนครราชสีมา จังหวัดนครราชสีมา 30000</span>
                </p>
            </div>
        </div>
    );
}