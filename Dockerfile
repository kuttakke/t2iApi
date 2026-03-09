# ========================================
# T2I-API Docker 镜像
# 
# 特性：
# - 多阶段构建，最小化最终镜像
# - 预装中英文字体（Noto CJK + Liberation）
# - Playwright Chromium 浏览器
# ========================================

# -------- 阶段 1: 基础镜像 --------
FROM node:20-slim AS base

# 设置工作目录
WORKDIR /app

# 启用 Corepack 管理 pnpm
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3001
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# -------- 阶段 2: 依赖安装 --------
FROM base AS deps

# 复制依赖文件
COPY package.json pnpm-lock.yaml ./

# 安装生产依赖（不安装 devDependencies）
RUN pnpm install --frozen-lockfile --prod

# -------- 阶段 3: 字体和浏览器安装 --------
FROM base AS playwright

# 安装系统依赖、字体和 Playwright
RUN apt-get update && apt-get install -y --no-install-recommends \
    # Playwright 依赖
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    # 中文字体
    fonts-noto-cjk \
    # 英文字体（Arial/Times 的开源替代品）
    fonts-liberation \
    # 备用字体
    fonts-dejavu \
    # Emoji 支持
    fonts-noto-color-emoji \
    # 工具
    ca-certificates \
    && rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/*

# 复制项目文件安装 Playwright
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
RUN pnpm install --frozen-lockfile --prod

# 安装 Chromium 浏览器
RUN npx playwright install chromium

# -------- 阶段 4: 最终镜像 --------
FROM node:20-slim AS production

WORKDIR /app

# 安装运行时必需的字体和依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    # Playwright 最小运行时依赖
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    # 中文字体
    fonts-noto-cjk \
    # 英文字体
    fonts-liberation \
    fonts-dejavu \
    # Emoji
    fonts-noto-color-emoji \
    # 证书
    ca-certificates \
    && rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/* \
    # 清理字体缓存以减小体积
    && fc-cache -fv \
    && rm -rf /usr/share/fonts/truetype/dejavu/DejaVuSerif* \
    && rm -rf /usr/share/fonts/truetype/dejavu/DejaVuSansCondensed* \
    && rm -rf /usr/share/fonts/opentype/noto/NotoSansCJK-Thin* \
    && rm -rf /usr/share/fonts/opentype/noto/NotoSansCJK-Light* \
    && rm -rf /usr/share/fonts/opentype/noto/NotoSansCJK-Black*

# 从 playwright 阶段复制浏览器
COPY --from=playwright /ms-playwright /ms-playwright

# 从 deps 阶段复制 node_modules
COPY --from=deps /app/node_modules ./node_modules

# 复制编译后的代码
COPY dist ./dist
COPY templates ./templates

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3001
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV TEMPLATES_DIR=./templates

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3001/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# 暴露端口
EXPOSE 3001

# 启动命令
CMD ["node", "dist/index.js"]
