import withNuxt from './.nuxt/eslint.config.mjs'
export default withNuxt({rules:{'vue/max-attributes-per-line':'off','vue/singleline-html-element-content-newline':'off','vue/html-self-closing':'off','vue/html-indent':'off','@typescript-eslint/no-explicit-any':'error'}})
