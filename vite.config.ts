import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// フロント開発サーバー。LAN内のスマホからもアクセスできるよう host:true。
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
});
