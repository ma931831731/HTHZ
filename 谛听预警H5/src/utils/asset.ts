/**
 * public/ 目录静态资源的统一取址。
 *
 * 部署约定：路由用 hash（#/...），Vite base 为 './'，构建产物整体拷到 Nginx
 * 任意静态子目录即可运行，不需要 try_files / history 回退。
 * 因此运行时不能写死以斜杠开头的根绝对路径（如 /mock/ 下的图片），
 * 否则子目录部署会 404。
 *
 * import.meta.env.BASE_URL：dev 为 '/'，build（base: './'）为 './'。
 * hash 变化不会改变相对 URL 的基准目录，所以两种形态下都能正确解析。
 */
const BASE = import.meta.env.BASE_URL;

export function publicAsset(pathFromPublicRoot: string): string {
  return `${BASE}${pathFromPublicRoot.replace(/^\/+/, '')}`;
}
