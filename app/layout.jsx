import '../style.css';

export const metadata = { title: '忍印 · 小队对决', description: '自由组队的 2 至 8 人 忍者卡牌游戏' };

export default function Layout({ children }) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
