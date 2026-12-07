/**
 * 微信内 H5 剪贴板工具
 * 微信 iOS webview 对 navigator.clipboard 常有拦截（非安全上下文 / 非可信手势），
 * 因此必须保留 execCommand('copy') 降级路径，否则「复制」在真机上是死的。
 */
export async function copyText(text: string): Promise<boolean> {
  // 1. 现代 API
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 继续走降级
  }

  // 2. 微信 webview 降级：隐藏 textarea + execCommand
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length); // iOS 必需
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
