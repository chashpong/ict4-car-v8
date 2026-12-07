import './bootstrap';
import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';

// เปลี่ยนวิธีเรียกชื่อแอปให้รองรับ Webpack หรือดึงจาก Title แทน
const appName = process.env.MIX_APP_NAME || window.document.getElementsByTagName('title')[0]?.innerText || 'Laravel';

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    // เปลี่ยนจาก resolvePageComponent ของ Vite มาใช้ require ของ Webpack
    resolve: (name) => require(`./Pages/${name}.jsx`),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(<App {...props} />);
    },
    progress: {
        color: '#4B5563',
    },
});