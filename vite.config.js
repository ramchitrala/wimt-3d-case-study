import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const page = (name) => fileURLToPath(new URL(`./${name}.html`, import.meta.url))

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: page('index'),
        prototype: page('prototype'),
        film: page('film'),
      },
    },
  },
  // The film's JSX uses the global React (window.React), so JSX compiles to React.createElement
  // instead of the automatic runtime.
  esbuild: { jsx: 'transform', jsxFactory: 'React.createElement', jsxFragment: 'React.Fragment' },
  test: { environment: 'node' },
})
