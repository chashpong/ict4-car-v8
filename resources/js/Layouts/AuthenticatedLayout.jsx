import { useState } from 'react';
import ApplicationLogo from '@/Components/ApplicationLogo';
import Dropdown from '@/Components/Dropdown';
import NavLink from '@/Components/NavLink';
import ResponsiveNavLink from '@/Components/ResponsiveNavLink';
import { Link } from '@inertiajs/react';

export default function Authenticated({ user, header, children }) {
    const [showingNavigationDropdown, setShowingNavigationDropdown] = useState(false);

    return (
        <div className="min-h-screen bg-[#f4f6f8] font-sarabun">
            
            {/* ── แถบนำทางด้านบน (สีกรมท่า สไตล์ราชการ) ── */}
            <nav className="bg-[#003366] border-b border-[#002244] shadow-lg sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center gap-6">
                            
                            {/* โลโก้และชื่อระบบ */}
                            <div className="shrink-0 flex items-center">
                                {/* 🌟 แก้ไขลิงก์ตรงนี้ให้ใช้ route('dashboard') แทน "/" 🌟 */}
                                <Link href={route('dashboard')} className="flex items-center gap-3 group">
                                    <div className="bg-white p-1.5 rounded-lg shadow-sm group-hover:scale-105 transition-transform">
                                        {/* โลโก้จะดึงจากที่คุุณแก้ไว้ใน ApplicationLogo */}
                                        <ApplicationLogo className="block h-8 w-auto" />
                                    </div>
                                    <div className="hidden md:flex flex-col text-white">
                                        <span className="text-lg font-bold leading-tight drop-shadow-sm">ระบบบริหารจัดการยานพาหนะ</span>
                                        <span className="text-[10px] text-blue-200 tracking-wider font-medium uppercase">Government Vehicle Management</span>
                                    </div>
                                </Link>
                            </div>

                            {/* เมนูด้านซ้าย (Desktop) */}
                            <div className="hidden space-x-2 sm:-my-px sm:ms-8 sm:flex">
                                <NavLink href={route('dashboard')} active={route().current('dashboard')}>
                                    <span className="text-white font-bold hover:text-blue-200 transition-colors text-base">
                                        กลับสู่หน้าหลัก
                                    </span>
                                </NavLink>
                            </div>
                        </div>

                        {/* เมนูด้านขวา (ข้อมูลผู้ใช้ & Dropdown) */}
                        <div className="hidden sm:flex sm:items-center sm:ms-6">
                            <div className="ms-3 relative">
                                <Dropdown>
                                    <Dropdown.Trigger>
                                        <span className="inline-flex rounded-md">
                                            <button
                                                type="button"
                                                className="inline-flex items-center px-4 py-2 border border-white/20 text-sm font-bold rounded-xl text-white bg-white/10 hover:bg-white/20 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50 transition ease-in-out duration-150 shadow-sm backdrop-blur-sm"
                                            >
                                                <span className="mr-2 h-2 w-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]"></span>
                                                {user.name}
                                                <svg className="ms-2 -me-0.5 h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                                </svg>
                                            </button>
                                        </span>
                                    </Dropdown.Trigger>

                                    <Dropdown.Content align="right" width="56">
                                        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 rounded-t-md">
                                            <p className="text-sm font-bold text-[#003366] truncate">{user.name}</p>
                                            <p className="text-xs font-medium text-slate-500 truncate">{user.email}</p>
                                        </div>
                                        <Dropdown.Link href={route('profile.edit')} className="font-bold text-slate-700 hover:text-[#003366] hover:bg-blue-50 py-2.5">
                                            ข้อมูลโปรไฟล์ส่วนตัว
                                        </Dropdown.Link>
                                        <Dropdown.Link href={route('logout')} method="post" as="button" className="font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 py-2.5">
                                            ออกจากระบบ
                                        </Dropdown.Link>
                                    </Dropdown.Content>
                                </Dropdown>
                            </div>
                        </div>

                        {/* ปุ่ม Hamburger (Mobile) */}
                        <div className="-me-2 flex items-center sm:hidden">
                            <button
                                onClick={() => setShowingNavigationDropdown((previousState) => !previousState)}
                                className="inline-flex items-center justify-center p-2 rounded-md text-blue-200 hover:text-white hover:bg-white/10 focus:outline-none focus:bg-white/10 focus:text-white transition duration-150 ease-in-out"
                            >
                                <svg className="h-6 w-6" stroke="currentColor" fill="none" viewBox="0 0 24 24">
                                    <path className={!showingNavigationDropdown ? 'inline-flex' : 'hidden'} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                                    <path className={showingNavigationDropdown ? 'inline-flex' : 'hidden'} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── เมนู Mobile (กางออก) ── */}
                <div className={(showingNavigationDropdown ? 'block' : 'hidden') + ' sm:hidden bg-white shadow-xl absolute w-full z-50 border-b border-slate-200'}>
                    <div className="pt-2 pb-3 space-y-1">
                        <ResponsiveNavLink href={route('dashboard')} active={route().current('dashboard')} className="font-bold text-[#003366]">
                            กลับสู่หน้าหลัก
                        </ResponsiveNavLink>
                    </div>

                    <div className="pt-4 pb-2 border-t border-slate-200 bg-slate-50">
                        <div className="px-4 mb-3">
                            <div className="font-bold text-base text-[#003366]">{user.name}</div>
                            <div className="font-medium text-sm text-slate-500">{user.email}</div>
                        </div>

                        <div className="space-y-1">
                            <ResponsiveNavLink href={route('profile.edit')} className="font-bold text-slate-700 hover:text-[#003366] hover:bg-blue-100">
                                ข้อมูลโปรไฟล์ส่วนตัว
                            </ResponsiveNavLink>
                            <ResponsiveNavLink method="post" href={route('logout')} as="button" className="font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-100">
                                ออกจากระบบ
                            </ResponsiveNavLink>
                        </div>
                    </div>
                </div>
            </nav>

            {/* ── ส่วนหัวของเนื้อหา (Page Header) ── */}
            {header && (
                <header className="bg-white shadow-sm border-b border-slate-200/60 relative z-40">
                    <div className="max-w-7xl mx-auto py-5 px-4 sm:px-6 lg:px-8">
                        {header}
                    </div>
                </header>
            )}

            {/* ── เนื้อหาหลัก ── */}
            <main className="relative z-10">{children}</main>
        </div>
    );
}