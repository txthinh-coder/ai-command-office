import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { aiOfficeApiPlugin } from './server/aiMiddleware';

export default defineConfig({
  plugins: [react(), aiOfficeApiPlugin()],
  optimizeDeps: {
    include: ['three', '@react-three/fiber', '@react-three/drei', '@xyflow/react'],
  },
});
