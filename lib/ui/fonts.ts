import "@fontsource-variable/inter";
import styles from "./inter.module.css";
import { Atkinson_Hyperlegible, IBM_Plex_Mono } from "next/font/google";

// Instâncias compartilhadas; a seleção de font-family pertence ao escopo visual.
export const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-atkinson",
});

// O CSS da versão fixada contém os intervalos Unicode e as fontes locais.
if (!styles.inter) throw new Error("Classe da fonte Inter ausente no módulo CSS.");
export const inter = { variable: styles.inter };

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono",
});
