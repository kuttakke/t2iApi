# ========================================
# T2I-API Docker 镜像
#
# 特性：
# - 多阶段构建
# - Playwright Chromium + 系统依赖
# - CJK + Emoji 字体
# - pnpm + Corepack
# ========================================

# -------- 基础镜像 --------
FROM node:20-slim AS base

WORKDIR /app

# 启用 pnpm
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate

ENV NODE_ENV=production
ENV PORT=3001
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# -------- 依赖安装 --------
FROM base AS deps

COPY package.json pnpm-lock.yaml ./

# 安装生产依赖
RUN pnpm install --frozen-lockfile --prod

# -------- Playwright + 浏览器 + 字体（最终镜像） --------
FROM base AS playwright

# 复制 package 文件
COPY package.json pnpm-lock.yaml ./

RUN pnpm install --frozen-lockfile --prod

# 自动安装 Chromium 和所有系统依赖
RUN npx playwright install chromium --with-deps

# 安装字体（截图场景必须）
RUN apt-get update && apt-get install -y --no-install-recommends \
    fonts-noto-cjk \
    fonts-noto-color-emoji \
    fonts-liberation \
    fonts-dejavu \
    && rm -rf /var/lib/apt/lists/*

# 从 deps 阶段复制 node_modules（确保完整性）
COPY --from=deps /app/node_modules ./node_modules

# 复制应用代码
COPY dist ./dist
COPY templates ./templates

ENV NODE_ENV=production
ENV PORT=3001
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV TEMPLATES_DIR=./templates/dist

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3001/health', r => process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

EXPOSE 3001

CMD ["node", "dist/index.js"]
