import type { Metadata } from "next";
import { Be_Vietnam_Pro, Outfit } from "next/font/google";
import "./globals.css";
import SiteChrome from "./components/SiteChrome";
import { ToastProvider } from "./components/Toast";

const outfit=Outfit({subsets:["latin","latin-ext"],variable:"--font-outfit"});
// Outfit không có subset tiếng Việt trên Google Fonts (chỉ latin/latin-ext),
// nên dấu tiếng Việt trước đây rơi về font hệ thống và hiển thị lệch.
// Nạp Be Vietnam Pro chỉ subset vietnamese làm fallback: ký tự Việt sẽ vẽ
// bằng Be Vietnam Pro, còn chữ Latin vẫn dùng Outfit như cũ.
const beVietnamPro=Be_Vietnam_Pro({subsets:["vietnamese"],weight:["400","500","700","800","900"],variable:"--font-vn"});

export const metadata:Metadata={
  title:"GumballZ Hub | Cửa hàng sản phẩm số",
  description:"Mua công cụ số, key bản quyền và Coiz tại GumballZ Hub.",
  icons:{icon:"/logo.png"},
};

// Runs before paint: default dark (as Chocode appears), honour saved choice ("light" | "dark" | "system"), no flash.
const themeScript=`(function(){try{var t=localStorage.getItem("gz-theme");var d=t==="light"?false:t==="dark"?true:window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);var l=localStorage.getItem("gz-lang");if(l==="en"||l==="vi")document.documentElement.lang=l}catch(e){document.documentElement.classList.add("dark")}})();`;

export default function RootLayout({children}:{children:React.ReactNode}){
  // Không đặt className="dark" ở đây: script inline trong <head> đã thêm/bỏ
  // class "dark" theo localStorage trước khi paint; nếu React cũng render
  // className="dark" thì lúc hydration React sẽ ghi đè lại thành dark và
  // chế độ sáng đã lưu sẽ mất tác dụng.
  return <html lang="vi" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeScript}}/></head><body className={`${outfit.variable} ${beVietnamPro.variable} min-h-screen antialiased`}><ToastProvider><SiteChrome>{children}</SiteChrome></ToastProvider></body></html>;
}
