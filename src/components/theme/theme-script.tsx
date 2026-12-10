import type { ColorPalette, Theme } from "@/lib/appearance";

const BOOTSTRAP_SCRIPT = `(function(){try{var e=document.documentElement,t=localStorage.getItem("risknote-theme")||"dark",p=localStorage.getItem("risknote-palette")||"blue";if(!["light","dark","system"].includes(t))t="dark";if(!["blue","sage","amber"].includes(p))p="blue";var r=t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;e.classList.remove("light","dark");e.classList.add(r);e.dataset.palette=p;e.style.colorScheme=r}catch(_){}})()`;

export function ThemeBootstrapScript() {
  return <script dangerouslySetInnerHTML={{ __html: BOOTSTRAP_SCRIPT }} />;
}

export function ThemeScript({
  initialTheme,
  initialPalette,
}: {
  initialTheme: Theme;
  initialPalette: ColorPalette;
}) {
  const script = `(function(){try{var e=document.documentElement,t=${JSON.stringify(initialTheme)},p=${JSON.stringify(initialPalette)},r=t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;e.classList.remove("light","dark");e.classList.add(r);e.dataset.palette=p;e.style.colorScheme=r;localStorage.setItem("risknote-theme",t);localStorage.setItem("risknote-palette",p)}catch(_){}})()`;

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
