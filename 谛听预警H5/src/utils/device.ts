/**
 * 运行环境判断（微信 H5 原型用）
 *
 * 为什么需要：真机微信里点击输入框，微信/系统会自己调起键盘；此时再叠一层
 * 自绘键盘就是「双键盘」，既挡内容又不符合真实行为。因此自绘键盘只在
 * 桌面端演示环境作为示意层出现，真机交给系统键盘。
 */
export function isMobileWeChat() {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger|Android|iPhone|iPad|iPod|Mobile/i.test(
    navigator.userAgent
  );
}

/** 是否显示示意键盘：桌面演示环境显示，移动端不显示 */
export function shouldShowDemoKeyboard() {
  return !isMobileWeChat();
}
