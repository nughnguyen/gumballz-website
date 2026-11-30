import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import SiteChrome from "./components/SiteChrome";
import PageTitle from "./components/PageTitle";
import { Footer } from "./components/Footer";
import ClickEffects from "./components/ClickEffects";
import { ToastProvider } from "./components/Toast";

// Font chính của Chocode là Space Grotesk (var(--font-space-grotesk),
// fallback ui-sans-serif,system-ui): có subset tiếng Việt + weight 300–700,
// một font vẽ cả Latin lẫn dấu Việt nên hết lệch dấu.
const spaceGrotesk=Space_Grotesk({subsets:["vietnamese","latin"],weight:["300","400","500","600","700"],variable:"--font-space-grotesk"});
// Font mono thứ hai của Chocode là JetBrains Mono (var(--font-jetbrains-mono),
// fallback ui-monospace,SFMono-Regular,monospace): dùng cho mã key, mã giao dịch,
// user id, khối code — các chỗ đang dùng class font-mono.
const jetBrainsMono=JetBrains_Mono({subsets:["vietnamese","latin"],weight:["400","500","700"],variable:"--font-jetbrains-mono"});

export const metadata:Metadata={
  // Mặc định cho trang chủ + lần tải đầu; các trang khác do PageTitle cập
  // nhật theo route (xem app/components/PageTitle.tsx).
  title:"GumballZ Hub",
  description:"Mua công cụ số, key bản quyền và Coiz tại GumballZ Hub.",
  icons:{icon:"/logo.png"},
};

// Runs before paint: default dark (as Chocode appears), honour saved choice ("light" | "dark" | "system"), no flash.
const themeScript=`(function(){try{var t=localStorage.getItem("gz-theme");var d=t==="light"?false:t==="system"?window.matchMedia("(prefers-color-scheme: dark)").matches:true;document.documentElement.classList.toggle("dark",d);var l=localStorage.getItem("gz-lang");if(l==="en"||l==="vi")document.documentElement.lang=l}catch(e){document.documentElement.classList.add("dark")}})();`;

export default function RootLayout({children}:{children:React.ReactNode}){
  // Không đặt className="dark" ở đây: script inline trong <head> đã thêm/bỏ
  // class "dark" theo localStorage trước khi paint; nếu React cũng render
  // className="dark" thì lúc hydration React sẽ ghi đè lại thành dark và
  // chế độ sáng đã lưu sẽ mất tác dụng.
  return <html lang="vi" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeScript}}/></head><body className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} min-h-screen antialiased`}><ToastProvider><PageTitle /><SiteChrome footer={<Footer />}>{children}</SiteChrome><ClickEffects /></ToastProvider></body></html>;
}
