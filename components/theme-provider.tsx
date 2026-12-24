"use client";
import React from "react";
export function ThemeProvider({children}:{children:React.ReactNode}){React.useEffect(()=>{const saved=localStorage.getItem("mykhata-theme")??"system";document.documentElement.classList.toggle("dark",saved==="dark"||(saved==="system"&&matchMedia("(prefers-color-scheme: dark)").matches));},[]);return <>{children}</>;}
