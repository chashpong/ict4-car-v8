import { useEffect } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { UserPlus, Mail, Lock, User, ArrowLeft, Loader2, AlertCircle } from "lucide-react";

export default function Register() {
    // ใช้ระบบฟอร์มของ Laravel Breeze
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        return () => {
            reset('password', 'password_confirmation');
        };
    }, []);

    const submit = (e) => {
        e.preventDefault();
        post(route('register'));
    };

    return (
        <div className="min-h-screen relative flex flex-col font-sarabun overflow-hidden bg-slate-900">
            <Head title="สมัครสมาชิก" />

            {/* Background */}
            <img 
                src="/images/image.png" 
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
                            src="/images/Thailand.png" 
                            alt="Logo" 
                            className="w-full h-full object-contain drop-shadow-xl" 
                        />
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight drop-shadow-md">
                            ระบบบริหารจัดการ<br />ยานพาหนะราชการ
                        </h1>
                        <h2 className="text-base md:text-2xl text-slate-200 font-medium drop-shadow-sm">
                            Government Vehicle Management System
                        </h2>
                    </div>

                    <p className="hidden md:block text-sm text-slate-300 leading-relaxed max-w-lg font-light drop-shadow-sm">
                        ระบบบริหารจัดการยานพาหนะราชการ การอนุมัติจัดตารางยานพาหนะรายสัปดาห์
                        บันทึกค่าใช้จ่ายและควบคุมการเบิกจ่ายงบประมาณของส่วนราชการ
                    </p>

                    <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                        {["การจองรถ", "การอนุมัติ", "บันทึกเดินทาง", "ซ่อมบำรุง", "รายงาน"].map((feature) => (
                            <span key={feature} className="border border-white/30 text-white bg-white/10 px-3 py-1 rounded-full text-xs font-medium backdrop-blur-sm">
                                {feature}
                            </span>
                        ))}
                    </div>

                    <p className="hidden md:block text-slate-500 text-xs font-medium tracking-wider">เวอร์ชัน 1.0.0</p>
                </div>

                {/* ── Right: Form ── */}
                <div className="w-full md:w-auto md:min-w-[400px] md:max-w-md">
                    <div className="w-full bg-white/10 backdrop-blur-xl border border-white/20 p-7 md:p-10 rounded-3xl shadow-2xl transition-all duration-500">

                        <div className="animate-in fade-in zoom-in-95 duration-500">
                            <div className="mb-6 text-center md:text-left">
                                <h2 className="text-2xl md:text-3xl font-extrabold text-white flex items-center justify-center md:justify-start gap-2 tracking-tight">
                                    <UserPlus className="size-6" /> สมัครสมาชิก
                                </h2>
                                <p className="mt-1.5 text-sm text-slate-300 font-medium">กรุณากรอกข้อมูลเพื่อขอเข้าใช้งานระบบ</p>
                            </div>

                            <form onSubmit={submit} className="space-y-4">
                                
                                {/* Name */}
                                <div className="space-y-1.5">
                                    <label htmlFor="name" className="font-bold text-white text-sm block">ชื่อ-นามสกุล</label>
                                    <div className="relative group">
                                        <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-white transition-colors" />
                                        <input
                                            id="name"
                                            type="text"
                                            className="w-full pl-9 bg-white/10 border border-white/20 text-white placeholder:text-slate-400 rounded-xl h-11 focus:bg-white/20 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all"
                                            placeholder="กรุณากรอกชื่อ-นามสกุล"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            required
                                            disabled={processing}
                                            autoComplete="name"
                                            autoFocus
                                        />
                                    </div>
                                    {errors.name && <p className="text-rose-400 text-xs font-semibold flex items-center gap-1 mt-1"><AlertCircle className="size-3"/>{errors.name}</p>}
                                </div>

                                {/* Email */}
                                <div className="space-y-1.5">
                                    <label htmlFor="email" className="font-bold text-white text-sm block">อีเมล</label>
                                    <div className="relative group">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-white transition-colors" />
                                        <input
                                            id="email"
                                            type="email"
                                            className="w-full pl-9 bg-white/10 border border-white/20 text-white placeholder:text-slate-400 rounded-xl h-11 focus:bg-white/20 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all"
                                            placeholder="your-email@example.com"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            required
                                            disabled={processing}
                                            autoComplete="username"
                                        />
                                    </div>
                                    {errors.email && <p className="text-rose-400 text-xs font-semibold flex items-center gap-1 mt-1"><AlertCircle className="size-3"/>{errors.email}</p>}
                                </div>

                                {/* Password & Confirm Password */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label htmlFor="password" className="font-bold text-white text-sm block">รหัสผ่าน</label>
                                        <div className="relative group">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-white transition-colors" />
                                            <input
                                                id="password"
                                                type="password"
                                                className="w-full pl-9 bg-white/10 border border-white/20 text-white placeholder:text-slate-400 rounded-xl h-11 focus:bg-white/20 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all"
                                                placeholder="••••••"
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                required
                                                disabled={processing}
                                                autoComplete="new-password"
                                            />
                                        </div>
                                        {errors.password && <p className="text-rose-400 text-xs font-semibold flex items-center gap-1 mt-1"><AlertCircle className="size-3"/>{errors.password}</p>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <label htmlFor="password_confirmation" className="font-bold text-white text-sm block">ยืนยันรหัสผ่าน</label>
                                        <div className="relative group">
                                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-white transition-colors" />
                                            <input
                                                id="password_confirmation"
                                                type="password"
                                                className="w-full pl-9 bg-white/10 border border-white/20 text-white placeholder:text-slate-400 rounded-xl h-11 focus:bg-white/20 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all"
                                                placeholder="••••••"
                                                value={data.password_confirmation}
                                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                                required
                                                disabled={processing}
                                                autoComplete="new-password"
                                            />
                                        </div>
                                        {errors.password_confirmation && <p className="text-rose-400 text-xs font-semibold flex items-center gap-1 mt-1"><AlertCircle className="size-3"/>{errors.password_confirmation}</p>}
                                    </div>
                                </div>

                                <div className="pt-3 space-y-3">
                                    <button 
                                        type="submit" 
                                        disabled={processing}
                                        className="w-full flex items-center justify-center bg-blue-600 hover:bg-blue-500 text-white shadow-lg h-11 text-sm font-bold rounded-xl transition-all hover:scale-[1.01] disabled:opacity-70 disabled:hover:scale-100"
                                    >
                                        {processing ? <Loader2 className="animate-spin mr-2 size-4" /> : <UserPlus className="mr-2 size-4" />}
                                        ลงทะเบียน
                                    </button>

                                    <div className="text-center pt-2 border-t border-white/10">
                                        <Link
                                            href={route('login')}
                                            className="text-sm font-bold text-sky-300 hover:text-sky-200 transition-colors flex items-center justify-center gap-1.5 w-full mt-3"
                                        >
                                            <ArrowLeft className="size-4" /> มีบัญชีอยู่แล้ว? เข้าสู่ระบบ
                                        </Link>
                                    </div>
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