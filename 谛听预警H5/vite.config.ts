import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // 部署约定：固定 hash 路由（#/...），Nginx 只需静态托管，无需 try_files / history 回退。
    // 相对 base 让 dist 可整体拷到任意子目录，入口资源会被重写成 ./assets/...；
    // 运行时静态资源一律走 src/utils/asset.ts 的 publicAsset()，禁止写根绝对路径。
    base: './',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              // 验收截图目录里会写入无头浏览器缓存，不能让这些文件触发 HMR 整页刷新
              ignored: ['**/.preview/**'],
            },
    },
  };
});
