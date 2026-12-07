import { Head, useForm, Link } from '@inertiajs/react';
import { Mail, Loader2, ArrowLeft, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ForgotPasswordRequest({ flash }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submitRequest = (e) => {
        e.preventDefault();
        post(route('password.otp.send'));
    };

    return (
        <div className="min-h-screen relative flex flex-col font-sarabun overflow-hidden bg-slate-900 justify-center items-center p-4">
            <Head title="ลืมรหัสผ่าน" />
            
            {/* พื้นหลัง */}
            <img src="/images/image.png" alt="Background" className="absolute inset-0 w-full h-full object-cover z-0 opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#1e3a5f]/90 via-[#1e3a5f]/80 to-slate-900/95 z-0" />

            <div className="relative z-10 w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl shadow-2xl">
                
                {/* ถ้าส่งคำขอสำเร็จ จะซ่อนฟอร์มและขึ้นข้อความนี้แทน */}
                {flash?.success ? (
                    <div className="animate-in fade-in zoom-in-95 duration-500 text-center py-6">
                        <div className="inline-flex items-center justify-center p-4 bg-emerald-500/20 rounded-full mb-5 border border-emerald-500/30">
                            <CheckCircle2 className="size-12 text-emerald-400" />
                        </div>
                        <h2 className="text-2xl font-extrabold text-white tracking-tight mb-3">ส่งคำขอสำเร็จ!</h2>
                        <p className="text-sm font-medium text-emerald-100 leading-relaxed bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20">
                            {flash.success}
                        </p>
                        
                        <Link href={route('login')} className="mt-8 flex justify-center bg-white/10 hover:bg-white/20 text-white h-12 items-center font-bold rounded-xl transition-all border border-white/20">
                            กลับไปหน้าเข้าสู่ระบบ
                        </Link>
                    </div>
                ) : (
                    /* ฟอร์มกรอกอีเมลส่งคำขอ */
                    <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                        <div className="text-center mb-6">
                            <div className="inline-flex items-center justify-center p-3 bg-rose-500/20 rounded-full mb-4">
                                <KeyRound className="size-8 text-rose-400" />
                            </div>
                            <h2 className="text-2xl font-extrabold text-white tracking-tight">แจ้งลืมรหัสผ่าน</h2>
                            <p className="mt-2 text-sm font-medium text-slate-300 leading-relaxed">
                                กรุณากรอกอีเมลของคุณ<br/>ระบบจะส่งแจ้งเตือนไปยังผู้ดูแลระบบให้ดำเนินการให้
                            </p>
                        </div>

                        <form onSubmit={submitRequest} className="space-y-4">
                            <div>
                                <label className="font-bold text-white text-sm block mb-1">อีเมลของคุณ</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-slate-400" />
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="w-full bg-white/10 text-white rounded-xl pl-10 pr-4 py-3 border border-white/20 focus:ring-2 focus:ring-blue-400 outline-none"
                                        placeholder="your-email@example.com"
                                        required autoFocus
                                    />
                                </div>
                                {errors.email && (
                                    <p className="text-sm font-bold text-rose-400 mt-2 flex items-center gap-1">
                                        <AlertCircle className="size-3.5" /> {errors.email}
                                    </p>
                                )}
                            </div>

                            <button type="submit" disabled={processing} className="w-full flex justify-center bg-rose-600 hover:bg-rose-500 text-white h-12 items-center font-bold rounded-xl mt-6 transition-all shadow-lg shadow-rose-900/20">
                                {processing ? <Loader2 className="size-5 animate-spin mr-2" /> : null}
                                {processing ? 'กำลังส่งคำขอ...' : 'ส่งคำขอให้ผู้ดูแลระบบ'}
                            </button>
                        </form>

                        <div className="mt-8 text-center border-t border-white/10 pt-5">
                            <Link href={route('login')} className="inline-flex items-center text-sm font-bold text-slate-400 hover:text-white transition-colors">
                                <ArrowLeft className="size-4 mr-1.5" /> ยกเลิกและกลับไปหน้าเข้าสู่ระบบ
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}