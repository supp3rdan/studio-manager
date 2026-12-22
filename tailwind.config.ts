import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const token = (nome: string) => `rgb(var(--${nome}) / <alpha-value>)`;

const avisos = Object.fromEntries(
  [
    "emerald", "red", "orange", "amber", "blue", "purple", "pink",
    "teal", "sky", "lime", "violet", "rose", "cyan",
  ].map((cor) => [cor, { 400: token(`aviso-${cor}`) } as Record<number, string>])
);
avisos.emerald[300] = token("aviso-emerald-300");
avisos.amber[300] = token("aviso-amber-300");
avisos.amber[200] = token("aviso-amber-200");

const config: Config = {
  darkMode: ["class"],
  content: [
    "./lib/**/*.{ts,tsx}",
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Cor de destaque do tema (dourado no Clássico); valores em app/temas.css
        gold: {
          DEFAULT: token("ouro"),
          light: token("ouro-claro"),
          contraste: token("ouro-contraste"),
        },
        acento: token("acento"),
        realce: token("realce"),
        surface: token("superficie"),
        "surface-2": token("superficie-2"),
      },
      // Só para texto: em fundo claro as cores precisam ser mais escuras
      textColor: {
        gold: { DEFAULT: token("ouro-texto"), contraste: token("ouro-contraste") },
        ...avisos,
      },
      borderRadius: {
        sm: "var(--raio-sm)",
        md: "var(--raio-md)",
        lg: "var(--raio-lg)",
        xl: "var(--raio-xl)",
        "2xl": "var(--raio-2xl)",
        "3xl": "var(--raio-3xl)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        shimmer: {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        shimmer: "shimmer 2s ease-in-out infinite",
      },
      fontFamily: {
        sans: ["var(--fonte-texto)", "system-ui", "sans-serif"],
        mono: ["var(--fonte-mono)"],
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    // argila:, esmalte:, serum: e novo: (qualquer tema que não seja o Clássico)
    plugin(({ addVariant }) => {
      for (const tema of ["argila", "esmalte", "serum"]) {
        addVariant(tema, `html[data-tema="${tema}"] &`);
      }
      addVariant("novo", 'html:not([data-tema="classico"]) &');
    }),
  ],
};

export default config;
