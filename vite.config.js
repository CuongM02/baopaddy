import { defineConfig } from 'vite';
// base tương đối để đăng ở thư mục con (GitHub Pages, itch.io) vẫn chạy
export default defineConfig({ base: './', build: { outDir: 'dist/web', chunkSizeWarningLimit: 1500 } });
