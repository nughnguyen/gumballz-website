import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import SiteChrome from "./components/SiteChrome";
import { ToastProvider } from "./components/Toast";

const outfit=Outfit({subsets:["latin","latin-ext"],variable:"--font-outfit"});

export const metadata:Metadata={
  title:"GumballZ Hub | Cửa hàng sản phẩm số",
  description:"Mua công cụ số, key bản quyền và Coiz tại GumballZ Hub.",
  icons:{icon:"/logo.png"},
};

// Runs before paint: default dark (as Chocode appears), honour saved choice, no flash.
const themeScript=`(function(){try{var t=localStorage.getItem("gz-theme");if(t==="light"){document.documentElement.classList.remove("dark")}else{document.documentElement.classList.add("dark")}}catch(e){document.documentElement.classList.add("dark")}})();`;

export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="vi" className="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeScript}}/></head><body className={`${outfit.variable} min-h-screen antialiased`}><ToastProvider><SiteChrome>{children}</SiteChrome></ToastProvider></body></html>;
}
