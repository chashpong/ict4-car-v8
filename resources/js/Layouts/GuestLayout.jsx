import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';

export default function Guest({ children }) {
    return (
        <div className="min-h-screen flex flex-col sm:justify-center items-center pt-6 sm:pt-0 bg-[#f4f6f8] font-sarabun">
            <div className="flex flex-col items-center">
                <Link href="/">
                    <ApplicationLogo className="w-24 h-24 drop-shadow-md" />
                </Link>
                <h2 className="mt-4 text-2xl font-bold text-[#003366] text-center drop-shadow-sm">
                    ระบบบริหารจัดการยานพาหนะราชการ
                </h2>
            </div>

            <div className="w-full sm:max-w-md mt-6 px-8 py-8 bg-white shadow-lg overflow-hidden sm:rounded-2xl border border-slate-200">
                {children}
            </div>
        </div>
    );
}