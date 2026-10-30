"use client";
import { useEffect, useState } from "react";
import { loadActiveSlot, saveHealth } from "./storage";

export function SaveWarning() {
  const [status, setStatus] = useState("");
  useEffect(() => {
    const check = () => setStatus(saveHealth(loadActiveSlot()));
    check(); const timer = setInterval(check, 5000);
    window.addEventListener("storage", check); window.addEventListener("focus", check);
    return () => { clearInterval(timer); window.removeEventListener("storage", check); window.removeEventListener("focus", check); };
  }, []);
  if (!["damaged", "recovered", "unavailable", "write-failed"].includes(status)) return null;
  return <aside role="alert" style={{ position:"fixed",bottom:12,left:12,right:12,zIndex:10000,padding:"14px 18px",borderRadius:14,background:"#fff1ce",color:"#563c16",border:"2px solid #bd833c",font:"600 16px/1.5 system-ui" }}>
    {status === "recovered" ? "正在使用上一份備份。請家長先到 Parent Dashboard → 存檔與備份下載備份。" : status === "damaged" ? "存檔需要復原，原檔已保留。請家長到 Parent Dashboard → 存檔與備份。" : "瀏覽器無法儲存。請勿關閉遊戲，先請家長檢查儲存空間。"}
  </aside>;
}
