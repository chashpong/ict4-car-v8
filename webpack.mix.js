const mix = require('laravel-mix');
const path = require('path');

/*
 |--------------------------------------------------------------------------
 | Mix Asset Management
 |--------------------------------------------------------------------------
 */

mix.js('resources/js/app.jsx', 'public/js')
    .react()
    .babelConfig({
        presets: [
            ['@babel/preset-typescript', { isTSX: true, allExtensions: true }]
        ]
    })
    .alias({
        '@': path.join(__dirname, 'resources/js'),
    })
    .webpackConfig({
        resolve: {
            extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'], 
        },
    })
    .postCss('resources/css/app.css', 'public/css', [
        require('tailwindcss'),
        require('autoprefixer'),
    ]);