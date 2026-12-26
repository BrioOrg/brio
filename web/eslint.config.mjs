import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier'

export default [
  { ignores: ['.next/**', 'next-env.d.ts'] },
  ...coreWebVitals,
  ...typescript,
  // Rules written for the React Compiler, which this app does not use. They came with Next 16's
  // config and flag code that works today: adopting them is its own change.
  {
    rules: {
      'react-hooks/globals': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  // Must be last: disables all ESLint formatting rules that conflict with Prettier.
  // Prettier runs via the PostToolUse hook — do NOT add eslint-plugin-prettier.
  prettier,
]
