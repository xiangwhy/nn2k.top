import { defineConfig } from 'cf/config';

// v15 起 @astrojs/cloudflare 不再读 wrangler 配置，配置统一放这里。
// name / compatibilityDate 沿用 v14 自动生成的 wrangler.json 基线，
// 保证迁移前后 Worker 身份和运行时语义不变。
export default defineConfig({
  worker: {
    name: 'nn2k-top',
    compatibilityDate: '2026-11-17',
  },
});
